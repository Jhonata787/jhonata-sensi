# JHÔNATA SENSI

**Versão 10.1.** App web (PWA) só para Free Fire (escala 0–200).

- **10.1:** sistema de KEY ligado ao servidor JHÔNATA SENSI — KEY MANAGER (repositório separado): tela "Ative seu acesso", aba Minha KEY, conta com código de recuperação e progresso salvo no servidor. Sem servidor configurado, nada é bloqueado. Ver `docs/KEY-INTEGRACAO.md`.
- **10.0:** home redesenhada, gerador em 4 etapas, resultado em cartões (copiar, salvar, compartilhar), Central de desempenho com 6 áreas, treino em 6 áreas (8 exercícios), duplicar perfis e a estrutura `js/access/` preparada para um futuro sistema de KEY (nada é bloqueado; ver `docs/KEY-INTEGRACAO.md`).


- **Sensibilidade:** 6 perfis (Capa, X1, Ranqueada, Agressivo, Precisão, Personalizado) com lógica própria, calibração 9.0 (8 perguntas, antes/depois, histórico), sensi por mira/arma, analisador e assistente local
- **Laboratório:** SENSI LAB (A/B), teste de toque, comparar aparelhos, treino de capa e editor de HUD (arrastar, redimensionar, modelos de 2 a 5 dedos)
- **Otimização:** Brevent 9.0 (gera script com confirmação, restaura; leituras coladas pelo usuário), desempenho, FPS manual, saúde do aparelho e conexão (latência até o próprio site)
- **Conta:** perfil real, backup versionado (mesclar/substituir com confirmação), compartilhar (imagem e QR só com dados de sensi), temas, avisos internos, ajuda e novidades
- Dados da 2.0 preservados; cópia de segurança automática na migração

Limites honestos: o navegador não executa comandos no Android nem lê o FPS do jogo; o app gera os comandos e você os executa no Brevent/ADB.

Testes: `node tests/v9.js`, `node tests/access.js`, `node tests/regress.js`, `node tests/smoke9.js`, `node tests/e2e9.js`.

Não tem servidor, conta, anúncio nem estatística. Tudo fica no armazenamento do próprio navegador.

---

## 1. Colocar no ar (obrigatório para instalar)

O Chrome só oferece **Instalar app** quando o endereço do site é **HTTPS**. Abrir o ZIP ou o `index.html` direto no celular não instala e não funciona offline. Por isso o site precisa ficar hospedado.

Descompacte o ZIP. Os arquivos devem ficar na **raiz** do site (`index.html` na primeira pasta, não dentro de outra pasta).

### Opção A: Cloudflare Drop (começa sem conta)
1. Abra https://www.cloudflare.com/drop/
2. Arraste a pasta (ou o `.zip`) para a página.
3. Você recebe um endereço `workers.dev`. Confira que ele começa com `https://`.
4. Reivindique o site (claim) em até 60 minutos para ele não ser apagado.

### Opção B: Netlify Drop
1. Abra https://app.netlify.com/drop
2. Arraste a pasta ou o `.zip`.
3. Sem login, o endereço fica protegido por senha temporária. Entre ou crie conta grátis para reivindicar o site e ele ficar liberado.

### Opção C: GitHub Pages (grátis e permanente)
1. Crie um repositório e envie **o conteúdo** da pasta (com `index.html` na raiz do repositório).
2. Em Settings, Pages, escolha "Deploy from a branch", branch `main`, pasta `/ (root)`.
3. O endereço será `https://SEU-USUARIO.github.io/NOME-DO-REPOSITORIO/`.

O app usa só caminhos relativos e funciona na raiz do domínio e em subpasta (testado nos dois).

> Eu testei o app em um navegador de teste. Eu não consegui usar esses serviços de hospedagem a partir daqui, então os passos acima seguem as páginas oficiais de cada um (consultadas em 16/12/2026). Se a tela deles estiver diferente, siga a deles. Arrastar pasta costuma pedir computador; se estiver só no celular, o GitHub Pages pelo navegador é o caminho mais certo.

---

## 2. Instalar no Android (Chrome)

1. Abra o **endereço HTTPS** do site no **Google Chrome** (não dentro do WhatsApp, Instagram ou outro app).
2. Espere carregar por completo. A primeira abertura baixa os arquivos para o modo offline.
3. Toque nos **3 pontinhos** do Chrome.
4. Escolha **Instalar app** (ou **Adicionar à tela inicial** e depois **Instalar**).
5. Abra pelo ícone na tela inicial.

Se só aparecer "Adicionar à tela inicial" sem "Instalar", o Chrome criou um atalho comum. Confira o cadeado (HTTPS), saia da aba anônima e recarregue a página uma vez. No próprio app, abra **Ajustes, Como instalar no celular**.

---

## 3. Ícone oficial (o atual é provisório)

O ícone que vem no projeto é provisório e **não é o oficial**.

1. Coloque sua imagem quadrada (de preferência 1024x1024, PNG) na pasta do projeto.
2. Rode `pip install pillow` e depois `python tools/gerar-icones.py minha-imagem.png`. Ele gera todos os tamanhos em `icons/` e o `images/logo.png`.
3. Rode `python tools/atualizar-cache.py`.
4. Publique de novo.

Quem já instalou o app pode precisar desinstalar e instalar de novo para ver o ícone novo.

---

## 4. Atualizar o site

Depois de mudar **qualquer** arquivo, rode `python tools/atualizar-cache.py` antes de publicar. Sem isso o celular continua usando a cópia antiga guardada para o modo offline.

---

## 5. Pastas

```
index.html            tela principal e abertura
manifest.json         nome, ícones e modo de app
service-worker.js     modo offline (lista gerada por tools/atualizar-cache.py)
offline.html          página mostrada se algo falhar sem internet
css/                  estilos
js/core.js            armazenamento, roteador, componentes base
js/data/              banco de aparelhos, perfis, biblioteca de comandos
js/lib/               motor de sensibilidade, tela de processamento, detecção, motor de comandos do Regedit
js/ui/, js/tools/     telas e ferramentas
fonts/                fontes embutidas (licenças OFL em fonts/licencas)
icons/, images/       ícones provisórios e logo
tools/                gerar-icones.py e atualizar-cache.py
```

---

## 6. Limites (leia)

**Testado:** Chromium em 320, 360 e 412 px de largura (sem rolagem lateral); as 19 telas; busca de aparelho, geração, copiar, favoritos, histórico, A/B; botão de tiro (arrastar, posicionar, testar, tela cheia); exportar e importar salvos; modo offline; checagem de instalação do próprio Chrome (sem erros). Os scripts do Regedit foram executados em um **simulador** de shell Android (`sh` e `bash`, 1.944 verificações): backup, ATIVAR, DESATIVAR (inclusive duas vezes), RESET TOTAL e comportamento sem backup.

**Não testado:** em celular real, no shell do Android (mksh/toybox), em `adb` de verdade e no Brevent. Chaves de configuração podem ser ignoradas por alguns fabricantes. Os comandos marcados como "padrão do Android" não foram confirmados na documentação oficial pelo app.

**Sensibilidade:** o gerador é **exclusivo para o Free Fire** e usa a escala do próprio jogo, de 0 a 200. Cada campo (Geral, Ponto Vermelho, Mira 2x, Mira 4x, Mira AWM e Olhadinha) tem a sua própria conta, com foco em subir capa sem passar da cabeça. A conta considera marca, taxa de atualização, tamanho de tela, RAM, desempenho (classe do aparelho), resposta ao toque, resolução e estabilidade esperada na partida. Tudo que o app não sabe (chip exato, resolução, toque) é **estimado**, e a tela do resultado mostra o que veio da base, o que você informou e o que foi estimado. As faixas de referência vêm de valores que a comunidade costuma usar, não de uma fonte oficial.
Os valores são **recomendações calculadas**: não são oficiais do jogo e não garantem resultado. Teste e ajuste de 3 em 3 pontos.
A tela de processamento mostra as 9 etapas reais do cálculo. A conta em si termina em milissegundos; a tela segura cada etapa por uma fração de segundo só para dar para ler (cerca de 4 s no total) e tem o botão "Mostrar resultado" para pular, com o mesmo resultado. Itens salvos antes desta versão ficam marcados como "escala antiga (até 100)".

**Dados dos aparelhos:** as especificações são aproximadas. Aparelho que não está na lista usa estimativa por configuração manual, sempre identificada como "recomendação estimada".

**Regedit:** o app gera e copia comandos. Ele **não aplica nada no celular**. Copiar não é aplicar. Cada ATIVAR guarda o valor original em `/data/local/tmp/jhsensi_backup.txt`, o DESATIVAR restaura esse valor e o RESET TOTAL desfaz só o que o app mudou. Sem backup, o DESATIVAR não altera nada e avisa. O app não mexe em arquivos do Free Fire, não desliga segurança e não promete FPS.

**Brevent:** o app explica o uso e gera os comandos, mas **não foi confirmado** que a sua versão do Brevent tem campo para colar comandos. Se não tiver, use ADB pelo computador (explicado dentro do app).

**Imagem de referência do Regedit:** ela foi citada no pedido, mas não chegou. A seção foi feita pela descrição.

**Modo de teste dentro de outras páginas:** abrir o app dentro de outra página (iframe) não permite instalar nem usar o modo offline.

---

## 6b. Atualização 2.0 (mega atualização): como funciona e limites

- **Modos de geração:** cada modo muda a conta (deslocamento por campo, folga do Ponto Vermelho, proporção das miras, peso dos fatores do aparelho, teto de segurança e uma regra final própria). Não são só nomes diferentes. Sem escolher modo, o motor dá exatamente os números da versão anterior (testado em 1.476 casos).
- **DPI:** é só um fator pequeno e estimado (no máximo ±4 pontos na Geral). O app não sabe como o seu aparelho trata o DPI, **não altera o DPI** e não executa comandos. DPI não é a sensibilidade do jogo e não garante capa.
- **Estilo de jogo (dedos e hábitos) e calibração pessoal:** ajustes pequenos e estimados, sempre mostrados em "Como chegamos nesses valores".
- **Comparar:** não compara sensibilidades de escalas diferentes (a antiga era 0–100). Gere de novo a antiga para comparar.
- **HUD:** continua sendo prévia. Agora dá para arrastar também os blocos demonstrativos (mini-mapa, joystick etc.) e restaurar. O app não altera o HUD do jogo.
- **Dados antigos:** nada é apagado nem convertido. Os campos novos (nome, favorita, avaliações, DPI, estilo, calibração) são guardados à parte e entram na cópia de segurança.
- **Testes:** `node tests/regress.js` (motor) e `node tests/e2e.js` (Chrome, precisa do Playwright e do Chrome instalados). O teste no Chrome foi feito em 320, 360 e 412 px de largura. **Não foi testado em celular real.**
- Corrigido: `tools/atualizar-cache.py` ignorava a pasta `js/tools/`; agora ela entra no cache offline.

## 7. Licenças

Fontes embutidas: Big Shoulders, Instrument Sans e JetBrains Mono, todas sob SIL Open Font License (textos em `fonts/licencas/`).

## 11.0: JHÔNATA AI e APK

- Assistente (chat e chamada de voz): `js/ia/`. Base de conhecimento: `backend/conhecimento.js`. Publicação: `backend/README.md`.
- Novidades: editar `novidades.json`.
- APK: o GitHub Actions (`.github/workflows/apk.yml`) compila `android/` a cada envio e publica em **Releases**.
- Atualizar o APK por cima exige assinatura fixa. Criar uma vez e guardar em Settings > Secrets > Actions:
  `keytool -genkeypair -keystore fixa.keystore -alias jhonata -keyalg RSA -keysize 2048 -validity 10000`
  depois criar os secrets `KEYSTORE_B64` (`base64 -w0 fixa.keystore`), `KEYSTORE_PASSWORD` e `KEY_ALIAS`. Nunca envie o arquivo `.keystore` para o repositório.
