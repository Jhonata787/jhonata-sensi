#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Atualiza a lista de arquivos e a VERSAO do cache offline em service-worker.js.

Rode SEMPRE que alterar qualquer arquivo do site (codigo, icones, fontes...):
    python tools/atualizar-cache.py

Por que isso importa: o app guarda os arquivos no celular para funcionar offline.
Se a versao do cache nao mudar, o celular continua usando a copia antiga.
Aqui a versao e calculada automaticamente a partir do conteudo dos arquivos.
"""
import hashlib
import os
import re
import sys

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EXTENSOES = {".html", ".css", ".js", ".json", ".png", ".woff", ".woff2", ".svg", ".webp", ".ico"}
IGNORAR_PASTAS = {"tools", "tests", ".git", "node_modules", "licencas", "__pycache__"}
IGNORAR_ARQUIVOS = {"service-worker.js", "ping.txt"}


def listar():
    achados = []
    fontes = set()
    try:
        fontes = set(open(os.path.join(RAIZ, '.fontes')).read().split())
    except OSError:
        pass
    for pasta, subs, arquivos in os.walk(RAIZ):
        # 'tools' so e ignorada na raiz (scripts de manutencao); js/tools/ faz parte do app e precisa ir para o cache
        rel_pasta = os.path.relpath(pasta, RAIZ).replace(os.sep, "/")
        subs[:] = [s for s in subs if not s.startswith(".") and s not in IGNORAR_PASTAS - {"tools"}
                   and not (s == "tools" and rel_pasta == ".")]
        for nome in arquivos:
            if nome in IGNORAR_ARQUIVOS or nome.startswith("."):
                continue
            if os.path.splitext(nome)[1].lower() not in EXTENSOES:
                continue
            rel = os.path.relpath(os.path.join(pasta, nome), RAIZ).replace(os.sep, "/")
            if rel in fontes:
                continue
            achados.append(rel)
    achados.sort()
    return achados


def main():
    arquivos = listar()
    h = hashlib.sha1()
    for rel in arquivos:
        h.update(rel.encode("utf-8"))
        with open(os.path.join(RAIZ, rel), "rb") as f:
            h.update(f.read())
    versao = "v" + h.hexdigest()[:10]

    itens = ["'./'"] + ["'./%s'" % rel for rel in arquivos]
    bloco = (
        "// <ATUALIZAR-CACHE:INICIO> (gerado por tools/atualizar-cache.py - nao edite a mao)\n"
        "const VERSAO = '%s';\n"
        "const ARQUIVOS = [\n  %s\n];\n"
        "// <ATUALIZAR-CACHE:FIM>"
    ) % (versao, ",\n  ".join(itens))

    caminho = os.path.join(RAIZ, "service-worker.js")
    with open(caminho, "r", encoding="utf-8") as f:
        codigo = f.read()
    novo, n = re.subn(r"// <ATUALIZAR-CACHE:INICIO>.*?// <ATUALIZAR-CACHE:FIM>", lambda m: bloco, codigo, flags=re.S)
    if n != 1:
        sys.exit("Marcadores <ATUALIZAR-CACHE> nao encontrados em service-worker.js")
    with open(caminho, "w", encoding="utf-8") as f:
        f.write(novo)
    print("Cache atualizado: %s  (%d arquivos)" % (versao, len(arquivos)))


if __name__ == "__main__":
    main()
