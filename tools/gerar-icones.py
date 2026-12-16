#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Gera TODOS os icones do Jhônata Sensi a partir de uma unica imagem.

Uso (dentro da pasta do projeto):
    python tools/gerar-icones.py minha-imagem.png
    python tools/gerar-icones.py minha-imagem.png --fundo "#0B0B0D"

Requisito:  pip install pillow

O que e gerado:
    icons/icon-192.png, icons/icon-512.png                   (icone comum)
    icons/icon-maskable-192.png, icons/icon-maskable-512.png (icone adaptativo do Android)
    icons/apple-touch-icon.png (180), icons/favicon-32.png
    images/logo.png (512)                                    (abertura e cabecalho do app)

Depois rode:  python tools/atualizar-cache.py   e publique de novo.
"""
import argparse
import os
import sys

try:
    from PIL import Image
except ImportError:
    sys.exit("Falta o Pillow. Instale com:  pip install pillow")

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def hex_para_rgba(h):
    h = h.lstrip("#")
    if len(h) == 3:
        h = "".join(c * 2 for c in h)
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), 255)


def quadrada(img):
    """Coloca a imagem no centro de um quadrado transparente, sem cortar nada."""
    lado = max(img.size)
    base = Image.new("RGBA", (lado, lado), (0, 0, 0, 0))
    base.paste(img, ((lado - img.width) // 2, (lado - img.height) // 2), img)
    return base


def tem_transparencia(img):
    return img.getchannel("A").getextrema()[0] < 250


def main():
    ap = argparse.ArgumentParser(description="Gera os icones do Jhônata Sensi.")
    ap.add_argument("imagem", help="caminho da sua imagem (PNG/JPG/WEBP), de preferencia quadrada e grande (1024px ou mais)")
    ap.add_argument("--fundo", default=None, help="cor de fundo dos icones adaptativos, ex.: #0B0B0D (padrao: cor do canto da imagem ou #0B0B0D)")
    args = ap.parse_args()

    if not os.path.isfile(args.imagem):
        sys.exit("Arquivo nao encontrado: " + args.imagem)

    original = Image.open(args.imagem).convert("RGBA")
    if min(original.size) < 512:
        print("AVISO: a imagem tem menos de 512 px; os icones podem ficar serrilhados. Use 1024x1024 se puder.")
    img = quadrada(original)

    if args.fundo:
        fundo = hex_para_rgba(args.fundo)
    elif not tem_transparencia(img):
        fundo = img.getpixel((2, 2))
        fundo = (fundo[0], fundo[1], fundo[2], 255)
    else:
        fundo = hex_para_rgba("#0B0B0D")

    def redimensionar(im, n):
        return im.resize((n, n), Image.LANCZOS)

    def sobre_fundo(im, n, escala):
        """Fundo cheio + arte reduzida (zona segura do icone adaptativo)."""
        tela = Image.new("RGBA", (n, n), fundo)
        lado = int(n * escala)
        arte = redimensionar(im, lado)
        tela.paste(arte, ((n - lado) // 2, (n - lado) // 2), arte)
        return tela

    icons = os.path.join(RAIZ, "icons")
    imagens = os.path.join(RAIZ, "images")
    os.makedirs(icons, exist_ok=True)
    os.makedirs(imagens, exist_ok=True)

    saidas = []

    def salvar(im, caminho):
        im.save(caminho, optimize=True)
        saidas.append(os.path.relpath(caminho, RAIZ))

    # icone "comum": se a imagem for opaca usa como esta; se tiver transparencia, apoia no fundo
    comum_base = img if not tem_transparencia(img) else sobre_fundo(img, 1024, 0.86)
    salvar(redimensionar(comum_base, 192), os.path.join(icons, "icon-192.png"))
    salvar(redimensionar(comum_base, 512), os.path.join(icons, "icon-512.png"))
    # icone adaptativo (maskable): o Android recorta em circulo/quadrado arredondado
    salvar(sobre_fundo(img, 192, 0.66), os.path.join(icons, "icon-maskable-192.png"))
    salvar(sobre_fundo(img, 512, 0.66), os.path.join(icons, "icon-maskable-512.png"))
    salvar(sobre_fundo(img, 180, 0.80), os.path.join(icons, "apple-touch-icon.png"))
    salvar(redimensionar(comum_base, 32), os.path.join(icons, "favicon-32.png"))
    salvar(redimensionar(img, 512), os.path.join(imagens, "logo.png"))

    print("Pronto! Arquivos gerados:")
    for s in saidas:
        print("  -", s)
    print("\nProximo passo:  python tools/atualizar-cache.py   (e publique de novo o site)")


if __name__ == "__main__":
    main()
