#!/usr/bin/env python3
# Recolor seletivo da arte EXISTENTE do DragonPunch pros temas v0.4.
# Nao desenha arte nova: gira o matiz dos tons quentes (vermelho/laranja/
# amarelo do dragao e da bola de fogo) pra azul (DragonBlue) ou pra
# amarelo/cinza sobre preto (Yellow Dragon), preservando luz/sombra.
import os
import numpy as np
from PIL import Image

ED = os.path.dirname(os.path.abspath(__file__))


def rgb_para_hsv(rgb):
    rgb = rgb.astype(np.float32) / 255.0
    mx = rgb.max(axis=2); mn = rgb.min(axis=2); dif = mx - mn
    h = np.zeros_like(mx)
    m = dif > 1e-6
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    idx = m & (mx == r); h[idx] = (60 * ((g - b) / dif) + 360)[idx] % 360
    idx = m & (mx == g); h[idx] = (60 * ((b - r) / dif) + 120)[idx]
    idx = m & (mx == b); h[idx] = (60 * ((r - g) / dif) + 240)[idx]
    s = np.where(mx > 0, dif / np.maximum(mx, 1e-6), 0)
    return h, s, mx


def hsv_para_rgb(h, s, v):
    h = h % 360
    c = v * s; x = c * (1 - np.abs((h / 60) % 2 - 1)); m = v - c
    z = np.zeros_like(h)
    conds = [(h < 60), (h < 120), (h < 180), (h < 240), (h < 300), (h >= 300)]
    rs = np.select(conds, [c, x, z, z, x, c])
    gs = np.select(conds, [x, c, c, x, z, z])
    bs = np.select(conds, [z, z, x, c, c, x])
    rgb = np.stack([rs + m, gs + m, bs + m], axis=2)
    return np.clip(rgb * 255 + 0.5, 0, 255).astype(np.uint8)


def recolor(im, tema):
    h, s, v = rgb_para_hsv(np.asarray(im.convert("RGB")))
    quente = ((h <= 75) | (h >= 325)) & (s > 0.12)     # dragao/fogo/logo
    ceu = (h > 200) & (h < 325) & (s > 0.08)           # noite roxa
    # matiz quente "desdobrado": vermelho ~0, laranja ~30, amarelo ~60
    hq = np.where(h >= 325, h - 360, h)
    if tema == "blue":
        # vermelho -> azul royal; chama amarela -> ciano (brilho preservado)
        h = np.where(quente, 230 - np.clip(hq, -35, 75) * 0.55, h)
        s = np.where(quente, np.clip(s * 1.02, 0, 1), s)
        # ceu roxo -> azul escuro
        h = np.where(ceu, 232 - (300 - np.clip(h, 200, 325)) * 0.12, h)
        s = np.where(ceu, s * 0.85, s)
    elif tema == "yellow":
        # quente -> amarelo/dourado; sombras vermelhas escuras viram cinza
        h = np.where(quente, 44 + np.clip(hq, -35, 75) * 0.16, h)
        escuro = quente & (v < 0.42)
        s = np.where(escuro, s * 0.30, s)               # asas/sombras cinzentas
        meio = quente & (v >= 0.42) & (v < 0.62)
        s = np.where(meio, s * 0.72, s)                 # transicao amarelo-cinza
        # ceu roxo -> preto/cinza
        s = np.where(ceu, s * 0.18, s)
        v = np.where(ceu, v * 0.82, v)
    return Image.fromarray(hsv_para_rgb(h, s, v))


for src, fmt in [("dragonpunch_fundo.jpg", "JPEG"), ("dragonpunch_icone.png", "PNG")]:
    im = Image.open(os.path.join(ED, src))
    base, ext = os.path.splitext(src)
    for tema in ("blue", "yellow"):
        out = os.path.join(ED, f"{base}_{tema}{ext}")
        recolor(im, tema).save(out, quality=90) if fmt == "JPEG" else recolor(im, tema).save(out)
        print("OK", out)
