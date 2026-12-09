#!/usr/bin/env python3
"""Generează bonuri fiscale SINTETICE (fictive) în 4 formate tipice din România, ca text + imagine „fotografiată”
(zgomot, umbră, ușoară rotire), pentru a testa lanțul OCR → parser. Rulează: python3 tests/make_receipts.py OUT_DIR"""
import sys, json, random, pathlib
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import numpy as np

OUT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else '/tmp/receipts'); OUT.mkdir(parents=True, exist_ok=True)
FONT = '/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf'
W = 40  # caractere pe rând (bon 80 mm)

def money(x, sep=','): return f'{x:.2f}'.replace('.', sep)
def lr(a, b): return a + ' ' * max(1, W - len(a) - len(b)) + b

def lidl():
    it = [('Lapte UHT 3,5% 1L', 2, 'buc', 5.99, 'B'), ('Paine feliata 500g', 1, 'buc', 4.49, 'B'), ('Banane', 0.856, 'kg', 6.99, 'B'),
          ('Iaurt grecesc 400g', 1, 'buc', 7.99, 'B'), ('Garantie SGR', 1, 'buc', 0.50, 'D'), ('Apa minerala 2L', 1, 'buc', 2.79, 'B'),
          ('Detergent rufe 2,5L', 1, 'buc', 39.99, 'A'), ('Ciocolata Milka 100g', 1, 'buc', 4.99, 'A')]
    disc = {2: -1.00}
    L = ['LIDL DISCOUNT SRL', 'Str. Calea Sagului nr. 100', 'Timisoara, jud. Timis', 'CIF: RO10000001', lr('', 'LEI')]
    tot = 0
    for i, (n, q, u, p, v) in enumerate(it):
        t = round(q * p, 2); tot += t
        if u == 'kg': L += [n, lr(f' {q:.3f} kg x {money(p)}'.replace('.', ','), f'{money(t)} {v}')]
        elif q > 1: L += [lr(n, f'{money(t)} {v}'), f' {q} BUC x {money(p)}']
        else: L += [lr(n, f'{money(t)} {v}')]
        if i in disc: L += [lr('Reducere Lidl Plus', money(disc[i]))]; tot += disc[i]
    tot = round(tot, 2)
    L += ['-' * W, lr('TOTAL', money(tot)), lr('CARD', money(tot)), lr('TVA A 21,00%', '7,81'), lr('TVA B 11,00%', '2,94'),
          '09.12.2026 14:32  BON 0123  CASA 3', 'Va multumim!']
    return L, dict(chain='lidl', total=tot, n=len(it), date='2026-12-09')

def kaufland():
    it = [('LAPTE ZUZU 1,5% 1L', 2, 'buc', 7.49, 'B'), ('CASCAVAL DALIA 400G', 1, 'buc', 22.99, 'B'), ('PIEPT PUI CAROLI', 0.632, 'kg', 24.90, 'B'),
          ('OUA M 10BUC', 1, 'buc', 13.99, 'B'), ('ROSII CHERRY 250G', 3, 'buc', 4.99, 'B'), ('HARTIE IGIENICA ZEWA 10 ROLE', 1, 'buc', 21.49, 'A'),
          ('BERE URSUS 0,5L', 4, 'buc', 4.29, 'A'), ('GARANTIE SGR', 4, 'buc', 0.50, 'D')]
    L = ['KAUFLAND ROMANIA SCS', 'TIMISOARA', 'STR. ARADULUI NR. 1', 'COD FISCAL RO10000002', 'BON FISCAL']
    tot = 0
    for n, q, u, p, v in it:
        t = round(q * p, 2); tot += t
        if u == 'kg': L += [f'{q:.3f} kg x {money(p)}'.replace('.', ',')]
        elif q > 1: L += [f'{q} x {money(p)}']
        L += [lr(n, f'{money(t)} {v}')]
    tot = round(tot, 2)
    L += ['=' * W, lr('TOTAL LEI', money(tot)), lr('NUMERAR', money(tot + 0.55 if False else tot)), 'DATA 07/12/2026 ORA 18:05', 'NR. BON 4471']
    return L, dict(chain='kaufland', total=tot, n=len(it), date='2026-12-07')

def carrefour():
    it = [('LAPTE ZUZU 3.5% 1L', 2, 'buc', 7.99, 'B'), ('PAINE ALBA 400G', 1, 'buc', 3.20, 'B'), ('ULEI FLOAREA SOARELUI 1L', 1, 'buc', 8.99, 'B'),
          ('CAFEA JACOBS KRONUNG 500G', 1, 'buc', 32.99, 'B'), ('MERE GOLDEN', 1.214, 'kg', 5.49, 'B'), ('DETERGENT VASE FAIRY 900ML', 1, 'buc', 13.49, 'A')]
    L = ['CARREFOUR ROMANIA SA', 'SOS. BUCURESTI-PLOIESTI NR. 1', 'CIF: RO10000003', 'BON FISCAL']
    tot = 0
    for n, q, u, p, v in it:
        t = round(q * p, 2); tot += t
        qs = f'{q:.3f}'
        L += [n, lr(f'{qs} {"KG" if u == "kg" else "BUC"} x {p:.2f}', f'= {t:.2f} {v}')]
    L += [lr('DISCOUNT', '-2.00')]; tot -= 2
    tot = round(tot, 2)
    L += ['-' * W, lr('TOTAL', f'{tot:.2f}'), lr('CARD VISA', f'{tot:.2f}'), '2026-11-28 10:41:07', 'Z: 0412  BF: 0089']
    return L, dict(chain='carrefour', total=tot, n=len(it), date='2026-11-28')

def fuel():
    L = ['OMV PETROM MARKETING SRL', 'STATIA TIMISOARA 3', 'CIF: RO10000004', 'MAXXMOTION DIESEL', lr('40,52 L x 7,45', '= 301,87 A'),
         lr('APA PLATA 0,5L', '3,50 A'), '-' * W, lr('TOTAL', '305,37'), lr('CARD', '305,37'), '05.12.2026 08:12']
    return L, dict(chain='omv', total=305.37, n=2, date='2026-12-05')

def render(lines, path, seed, photo=True):
    rnd = random.Random(seed); fs = 26; f = ImageFont.truetype(FONT, fs)
    cw = f.getbbox('M')[2]; lh = int(fs * 1.35); pad = 40
    img = Image.new('L', (cw * W + pad * 2, lh * len(lines) + pad * 2), 250)
    d = ImageDraw.Draw(img)
    for i, l in enumerate(lines): d.text((pad, pad + i * lh), l, font=f, fill=25)
    if photo:
        img = img.rotate(rnd.uniform(-1.6, 1.6), expand=True, fillcolor=250, resample=Image.BICUBIC)
        a = np.asarray(img).astype(np.float32)
        h, w = a.shape; yy, xx = np.mgrid[0:h, 0:w]
        shade = 1 - 0.28 * (xx / w) * (yy / h)  # umbră de colț
        a = a * shade + np.random.default_rng(seed).normal(0, 9, a.shape)
        img = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.7))
        img = img.resize((int(img.width * 1.25), int(img.height * 1.25)), Image.BICUBIC)
    img.save(path)

meta = {}
for i, fn in enumerate([lidl, kaufland, carrefour, fuel]):
    lines, m = fn(); name = fn.__name__
    (OUT / f'{name}.txt').write_text('\n'.join(lines), encoding='utf-8')
    render(lines, OUT / f'{name}.png', 100 + i)
    meta[name] = m
(OUT / 'expected.json').write_text(json.dumps(meta, indent=1))
print('ok', list(meta))
