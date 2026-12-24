#!/usr/bin/env python3
"""Gera index.html + js/app.min.js + css/app.min.css a partir de index.src.html (menos requisicoes, menos bytes).
Rode antes de tools/atualizar-cache.py:  python3 tools/build.py"""
import re, subprocess, os, sys
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ESB = os.environ.get("ESBUILD", "/opt/npm-tools/node_modules/.bin/esbuild")
src = open(os.path.join(R, "index.src.html"), encoding="utf-8").read()
js = re.findall(r'<script src="(js/[^"]+)" defer></script>\n?', src)
css = re.findall(r'<link rel="stylesheet" href="(css/[^"]+)">\n?', src)
def mini(files, loader, out):
    data = "\n".join(open(os.path.join(R, f), encoding="utf-8").read() + ("\n;" if loader == "js" else "\n") for f in files)
    r = subprocess.run([ESB, "--minify", "--loader=" + loader, "--target=es2017"], input=data.encode(), capture_output=True, check=True)
    open(os.path.join(R, out), "wb").write(r.stdout)
    return len(data), len(r.stdout)
a = mini(js, "js", "js/app.min.js"); b = mini(css, "css", "css/app.min.css")
out = re.sub(r'<script src="js/[^"]+" defer></script>\n?', "", src)
out = re.sub(r'<link rel="stylesheet" href="css/[^"]+">\n?', "", out)
out = out.replace("</head>", '<link rel="stylesheet" href="css/app.min.css">\n</head>', 1)
out = out.replace("</body>", '<script src="js/app.min.js" defer></script>\n</body>', 1)
open(os.path.join(R, "index.html"), "w", encoding="utf-8").write(out)
open(os.path.join(R, ".fontes"), "w").write("\n".join(js + css))
print("js", a, "->", b[1] if False else a[1], "| css", b[0], "->", b[1], "| fontes", len(js), "js", len(css), "css")
