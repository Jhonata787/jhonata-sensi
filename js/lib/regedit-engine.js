/* REGEDIT — motor: contexto do aparelho, compatibilidade, geração de comandos (aplicar / desfazer),
 * backup dos valores originais e os quatro formatos de cópia.
 *
 * Backup: antes de mudar uma chave, o comando guarda o valor original em
 *   /data/local/tmp/jhsensi_backup.txt   (uma vez só por chave)
 * Linhas do arquivo:   S <ns> <chave> <valor>   |   G <pacote> <modo>   |   A <pacote> <OP> <modo>   |   D reset
 * DESATIVAR restaura da própria linha de backup. Sem linha de backup, NÃO altera nada e avisa
 * (assim um segundo DESATIVAR, ou um DESATIVAR de algo que o app nunca aplicou, não sobrescreve ajuste seu).
 * RESET TOTAL restaura tudo que está no arquivo e apaga o arquivo. Nada além do que o app gravou.
 *
 * Todos os comandos gerados usam só aspas simples por dentro, sem "$" e sem crase, para colar igual
 * no Prompt do Windows, PowerShell, macOS/Linux e em terminais do celular.
 */
(function () {
  'use strict';
  var J = window.JS, R = J.reg, E = J.engine;
  var F = '/data/local/tmp/jhsensi_backup.txt', RS = '/data/local/tmp/jhsensi_restore.sh', TM = '/data/local/tmp/jhsensi_tmp.txt';
  R.BACKUP = F;
  R.MIN_ANDROID = 8;

  /* ----------------------------------------------------------- contexto */
  R.ctx = function (st) {
    st = st || {};
    var isIos = /apple|iphone/i.test((st.brand || '') + ' ' + (st.name || ''));
    var hz = +st.hz || 60;
    return {
      name: st.name || 'Aparelho', brand: st.brand || '', ios: isIos, android: +st.android || 0,
      tier: E.effectiveTier(st), baseTier: st.tier || 3, hz: hz, maxHz: +st.maxHz || hz, hzOpts: E.hzOptions(hz),
      ram: st.ram || 0, inch: st.inch || 0, resLabel: st.resLabel || '', cpu: st.cpu || '', cpuFamily: st.cpuFamily || '', gpu: st.gpu || '',
      modelKnown: !!st.id && st.source !== 'generic', source: st.source || ''
    };
  };
  /* o que ainda falta saber (alimenta o aviso da tela de identificação) */
  R.missing = function (st) {
    var m = [];
    if (!st || !st.id || st.source === 'generic') m.push('modelo');
    if (!st || !st.android) m.push('versão do Android');
    return m;
  };
  R.mode = function (ctx) { return ctx.ios ? 'ios' : (ctx.android ? 'full' : 'restricted'); };

  /* ------------------------------------------------------ compatibilidade */
  R.support = function (item, ctx) {
    if (ctx.ios) return { ok: false, reason: 'iPhone não usa Android: este comando não se aplica.' };
    var min = Math.max(item.min || 8, R.MIN_ANDROID);
    if (ctx.android) {
      if (ctx.android < min) return { ok: false, reason: 'Exige Android ' + min + ' ou superior. O seu é o Android ' + ctx.android + '.' };
      return { ok: true };
    }
    if (item.readonly) return { ok: true, limited: true };
    if (item.verified === 'doc' && (item.min || 8) <= 9) return { ok: true, limited: true };
    return { ok: false, needAndroid: true, reason: 'Informe a versão do Android na ficha do aparelho para liberar este comando. Sem ela, só aparecem os comandos confirmados que funcionam em qualquer versão.' };
  };
  function defaults(item, ctx) {
    var p = {};
    (item.params || []).forEach(function (q) { p[q.k] = q.type === 'hz' ? ctx.hz : (Array.isArray(q.def) ? q.def.slice() : q.def); });
    return p;
  }
  R.defaults = defaults;
  R.riskOf = function (item, p) { return typeof item.risk === 'function' ? item.risk(p || {}) : item.risk; };
  R.RISK = { safe: ['Seguro', 'ok'], attention: ['Requer atenção', 'warn'], limited: ['Compatibilidade limitada', 'lim'] };

  /* ----------------------------------------------------------------- plano */
  R.build = function (item, params, ctx, opt) {
    var sup = R.support(item, ctx);
    var base = { item: item, support: sup, params: params || {} };
    if (!sup.ok) { base.ok = false; base.reason = sup.reason; return base; }
    var p = Object.assign(defaults(item, ctx), params || {});
    if (opt && opt.undo) p._undo = true;
    var r = item.build(p, ctx) || {};
    base.params = p;
    if (r.ok === false) { base.ok = false; base.reason = r.reason; base.empty = !!r.empty; return base; }
    base.ok = true;
    base.settings = r.settings || []; base.marks = r.marks || []; base.unmarks = r.unmarks || [];
    base.apply = r.apply || []; base.undo = r.undo || []; base.notes = r.notes || [];
    base.noUndo = !!r.noUndo; base.oneShotNote = r.oneShotNote || '';
    base.risk = R.riskOf(item, p);
    /* O DESATIVAR de alguns itens cobre mais chaves do que o ATIVAR muda naquele modo (ex.: Hz adaptativa
       só mexe em peak_refresh_rate, mas o desfazer cobre também min_refresh_rate). Essas chaves "extra"
       só são restauradas se houver backup e, sem ele, ficam em silêncio. */
    base.extra = {};
    if (opt && opt.undo) {
      var pa = Object.assign({}, p); delete pa._undo;
      var ar = item.build(pa, ctx) || {};
      if (ar.ok !== false && ar.settings) {
        var applied = {}; ar.settings.forEach(function (s) { applied[s[0] + ' ' + s[1]] = 1; });
        base.settings.forEach(function (s) { if (!applied[s[0] + ' ' + s[1]]) base.extra[s[0] + ' ' + s[1]] = 1; });
      }
    }
    return base;
  };

  /* ------------------------------------------------------ peças de comando */
  function fileLine(mark) {
    var a = mark.split(' ');
    if (a[0] === 'G') return 'G ' + a[1] + ' standard';
    if (a[0] === 'A') return 'A ' + a[1] + ' ' + a[2] + ' default';
    return 'D reset';
  }
  function guardKey(line) { var i = line.lastIndexOf(' '); return line.slice(0, i + 1); }
  function backupSetting(ns, key) {
    return "grep -q '^S " + ns + ' ' + key + " ' " + F + " 2>/dev/null || settings get " + ns + ' ' + key + " | sed 's/^/S " + ns + ' ' + key + " /' >> " + F;
  }
  function backupMark(mark) {
    var line = fileLine(mark);
    return "grep -q '^" + guardKey(line) + "' " + F + " 2>/dev/null || echo '" + line + "' >> " + F;
  }
  /* regras de restauração (sed). Sem "$": o que sobra no fim da linha é descartado. */
  var RULES = [
    "s/^S \\([a-z]*\\) \\([A-Za-z0-9_.]*\\) null.*/settings delete \\1 \\2/p",
    "s/^S \\([a-z]*\\) \\([A-Za-z0-9_.]*\\) \\([A-Za-z0-9_.,:+-][A-Za-z0-9_.,:+-]*\\).*/settings put \\1 \\2 \\3/p",
    "s/^G \\([A-Za-z0-9_.]*\\) \\([a-z]*\\).*/cmd game mode \\2 \\1/p",
    "s/^A \\([A-Za-z0-9_.]*\\) \\([A-Z_]*\\) \\([a-z]*\\).*/cmd appops set \\1 \\2 \\3/p",
    "s/^D .*/wm density reset/p"
  ];
  function sedRules(only) { return RULES.slice(0, only || RULES.length).map(function (r) { return "-e '" + r + "'"; }).join(' '); }
  function dropLine(prefix) {
    return 'if [ -f ' + F + " ]; then grep -v '^" + prefix + "' " + F + ' > ' + TM + '; mv ' + TM + ' ' + F + '; fi';
  }
  /* Com backup da chave: restaura o valor exato e tira a linha do backup.
   * Sem backup: não mexe em nada e avisa. Fazer "voltar ao padrão" sem saber o valor original apagaria um
   * ajuste que já era seu (por exemplo, no segundo DESATIVAR). "extra" = chave que o DESATIVAR cobre mas que
   * o ATIVAR daquele modo não muda: sem backup, fica em silêncio. */
  function restoreKey(ns, key, extra) {
    var pat = "'^S " + ns + ' ' + key + " '";
    var fromBackup = 'grep ' + pat + ' ' + F + ' | sed -n ' + sedRules(2) + ' > ' + RS + '; sh ' + RS + '; rm -f ' + RS + '; ' +
      'grep -v ' + pat + ' ' + F + ' > ' + TM + '; mv ' + TM + ' ' + F;
    var head = 'if grep -q ' + pat + ' ' + F + ' 2>/dev/null; then ' + fromBackup;
    return extra ? head + '; fi' : head + "; else echo '" + key + ": sem backup, nada alterado'; fi";
  }

  /* ----------------------------------------------------- unidades de comando */
  /* unidade = { c: comando remoto | null, note: comentário | null } */
  R.units = function (plans, dir) {
    var out = [], seen = {};
    function add(c, note) { if (c && seen[c]) return; if (c) seen[c] = 1; out.push({ c: c || null, note: note || null }); }
    plans.forEach(function (pl) {
      if (!pl.ok) return;
      if (dir === 'apply') {
        if (plans.length > 1) add(null, pl.item.name);
        pl.settings.forEach(function (s) { add(backupSetting(s[0], s[1]), 'guarda o valor original de ' + s[1] + ' (só na primeira vez)'); add('settings put ' + s[0] + ' ' + s[1] + ' ' + s[2]); });
        pl.marks.forEach(function (m) { add(backupMark(m), 'anota o que será restaurado'); });
        pl.apply.forEach(function (c) { add(c); });
      } else {
        if (pl.noUndo) return;
        if (plans.length > 1) add(null, pl.item.name);
        if (!pl.settings.length && !pl.undo.length && pl.oneShotNote) { add(null, pl.oneShotNote); return; }
        pl.settings.forEach(function (s) { add(restoreKey(s[0], s[1], !!(pl.extra && pl.extra[s[0] + ' ' + s[1]])), 'volta ' + s[1] + ' ao valor que estava antes (se houver backup)'); });
        pl.undo.forEach(function (c) { add(c); });
        pl.unmarks.forEach(function (m) { add(dropLine(guardKey(fileLine(m))), 'limpa a anotação de backup'); });
      }
    });
    return out;
  };
  /* reset total: tudo que o arquivo de backup tiver */
  R.resetUnits = function () {
    return [
      { c: null, note: 'RESET TOTAL — restaura só o que o Jhônata Sensi guardou no backup' },
      { c: 'if [ -f ' + F + ' ]; then sed -n ' + sedRules() + ' ' + F + ' > ' + RS + '; sh ' + RS + '; rm -f ' + RS + ' ' + F + "; else echo 'Nenhum backup encontrado: nada para restaurar.'; fi", note: 'lê o backup, restaura cada item e apaga o arquivo de backup' }
    ];
  };
  R.showBackup = function () { return [{ c: 'cat ' + F, note: 'mostra o que o app guardou (valores originais)' }]; };

  /* ------------------------------------------------------------ formatos */
  R.FORMATS = {
    code: { label: 'Código' }, brevent: { label: 'Brevent / terminal do celular' }, adb: { label: 'ADB (PC), uma linha por comando' },
    one: { label: 'Linha única (no celular)' }, adb1: { label: 'ADB (PC), linha única' }
  };
  R.format = function (units, mode, title, dirLabel) {
    var cmds = units.filter(function (u) { return u.c; }).map(function (u) { return u.c; });
    if (mode === 'brevent') return cmds;
    if (mode === 'adb') return cmds.map(function (c) { return 'adb shell "' + c + '"'; });
    if (mode === 'one') return [cmds.join('; ')];
    if (mode === 'adb1') return ['adb shell "' + cmds.join('; ') + '"'];
    var lines = ['# Jhônata Sensi · Regedit' + (title ? ' · ' + title : '') + (dirLabel ? ' · ' + dirLabel : '')];
    units.forEach(function (u) { if (u.note) lines.push('# ' + u.note); if (u.c) lines.push(u.c); });
    return lines;
  };
  R.text = function (units, mode, title, dirLabel) { return R.format(units, mode, title, dirLabel).join('\n'); };
  R.termLabel = function (mode, tag) {
    return { code: 'shell · ' + (tag || 'comandos'), brevent: 'shell do celular · uma linha por comando', adb: 'terminal do PC · adb shell', one: 'shell do celular · linha única', adb1: 'terminal do PC · adb shell · linha única' }[mode];
  };

  /* --------------------------------------------------- estado "marcado" (autodeclarado) */
  R.marks = function () { return J.store.get('regedit.marks', {}); };
  R.setMark = function (id, params, on) {
    var m = R.marks();
    if (on) m[id] = { ts: Date.now(), params: params || {} }; else delete m[id];
    J.store.set('regedit.marks', m); J.bus.emit('regedit');
  };
  R.clearMarks = function () { J.store.set('regedit.marks', {}); J.bus.emit('regedit'); };

  /* --------------------------------------------------- perfis: lista -> plano */
  R.profilePlans = function (pid, ctx, state) {
    var prof = R.profiles[pid];
    var entries = prof.entries(ctx), saved = (state && state.entries) || {};
    return entries.map(function (en, i) {
      var key = en.id + ':' + i, s = saved[key] || {};
      var on = s.on == null ? en.on : s.on;
      var p = Object.assign({}, en.p, s.p || {});
      return { key: key, entry: en, on: on, params: p, item: R.items[en.id] };
    });
  };
})();
