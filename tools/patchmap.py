# Retter kartbildet (runs/mountain-map.jpg) etter ombyggingen av Stomp Park, i samme stil som resten:
# 1) skog som er borte blir snø (fargen fra snøen rundt, høydekurver hver 50. meter fra det nye terrenget),
# 2) de gamle parkelementene viskes ut (fylles fra snøen rundt), 3) de nye elementene tegnes slik de gamle var tegnet.
# python3 tools/patchmap.py <gammel dump> <ny dump> <inn.jpg> <ut.jpg>
import json, base64, sys, numpy as np
from PIL import Image, ImageDraw, ImageFilter
A = json.load(open(sys.argv[1])); B = json.load(open(sys.argv[2]))
img = Image.open(sys.argv[3]).convert('RGB'); W, H = img.size
X0, Z0, MW, MH = -2900, -3300, 6000, 7500
N, CELL, HALF = B['N'], B['CELL'], B['HALF']
im = np.asarray(img).astype(np.float32)
P = lambda x, z: ((x - X0) / MW * W, (z - Z0) / MH * H)
def arr(D, k, dt): return np.frombuffer(base64.b64decode(D[k]), dt).reshape(N, N)
hmB = arr(B, 'hm', np.float32)
px = np.arange(W); py = np.arange(H)
X = np.broadcast_to(X0 + (px[None, :] + 0.5) / W * MW, (H, W)); Z = np.broadcast_to(Z0 + (py[:, None] + 0.5) / H * MH, (H, W))
def samp(G, x, z):
    fj = np.clip((x + HALF) / CELL, 0, N - 1.001); fi = np.clip((z + HALF) / CELL, 0, N - 1.001); j = fj.astype(int); i = fi.astype(int); tx = fj - j; tz = fi - i
    return G[i, j] * (1 - tx) * (1 - tz) + G[i, j + 1] * tx * (1 - tz) + G[i + 1, j] * (1 - tx) * tz + G[i + 1, j + 1] * tx * tz
h = samp(hmB, X, Z)
# Skyggen som det gamle bildet (lys fra 290°, 65° høyt; korrelasjon 0,8 med snøen)
gy, gx = np.gradient(h, MW / W); a, e = np.radians(290), np.radians(65)
lx, lz, ly = np.sin(a) * np.cos(e), -np.cos(a) * np.cos(e), np.sin(e)
S = (-gx * lx - gy * lz + ly) / np.sqrt(gx * gx + gy * gy + 1)
# Trær før og nå (skog og ikke ryddet), og der det ikke lenger står trær
def trees(D): return ((arr(D, 'forest', np.uint8) > 0) & (arr(D, 'clear', np.uint8) == 0)).astype(np.float32)
tA, tB = trees(A), trees(B)
# Ujevn skogkant som ellers på kartet: grensen får støy på størrelse med trekronene (3–6 px)
rng0 = np.random.default_rng(3); nz = np.asarray(Image.fromarray(np.clip(rng0.normal(128, 60, (H, W)), 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.6))).astype(np.float32) / 255 - 0.5
rem = (samp(tA, X, Z) - samp(tB, X, Z) + nz * 0.9) > 0.5
print('skog borte:', int(rem.sum()), 'piksler')
snowA = (samp(tA, X, Z) < 0.02)
def fill_snow(mask):
    # Lokal snøfarge: c0 + c1·skygge, tilpasset snøpikslene i en ring rundt hvert område (ca. 40 px)
    out = im.copy()
    if not mask.any(): return out
    ring = np.asarray(Image.fromarray((mask * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(81))) > 0
    ref = ring & ~mask & snowA
    lum = im.mean(2); sm = np.asarray(Image.fromarray(np.clip(lum, 0, 255).astype(np.uint8)).filter(ImageFilter.MedianFilter(5))).astype(np.float32)
    ref &= np.abs(lum - sm) < 6          # ikke kurvestreker og kanter
    Aq = np.stack([np.ones(ref.sum()), S[ref]], 1)
    for k in range(3):
        c = np.linalg.lstsq(Aq, im[..., k][ref], rcond=None)[0]; out[..., k][mask] = c[0] + c[1] * S[mask]
    # Litt kornete som snøen ellers, og kurvene hver 50. meter
    # Samme lyshet som snøen rett ved siden av: sammenlign et bånd innenfor og utenfor kanten
    inb = mask & (np.asarray(Image.fromarray((~mask * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(13))) > 0)
    outb = ref & (np.asarray(Image.fromarray((mask * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(25))) > 0)
    if inb.any() and outb.any(): out[mask] += (im[outb].mean(0) - out[inb].mean(0))
    rng = np.random.default_rng(7); out[mask] += rng.normal(0, 2.2, (mask.sum(), 1))
    d = np.abs(((h + 25) % 50) - 25); ln = mask & (d < 0.9 * (np.hypot(gx, gy) * MW / W + 0.25))
    out[ln] = out[ln] * 0.78
    return out
im2 = fill_snow(rem)
# De gamle elementene: fotavtrykk i bildet, fylt fra kantene innover
mask = Image.new('L', (W, H), 0); dr = ImageDraw.Draw(mask)
def foot(o, d):
    x, z = o['cx'] or o['x'], o['cz'] or o['z']; dx, dz = o['dx'], o['dz']; L, w = max(6, o['len']), max(3, o['w'])
    q = [P(x + dx * u - dz * v, z + dz * u + dx * v) for u, v in ((-L / 2, -w / 2), (L / 2, -w / 2), (L / 2, w / 2), (-L / 2, w / 2))]
    d.polygon(q, fill=255)
newpark = {(round(o['x'], 1), round(o['z'], 1)) for o in B['park']}
old = [o for o in A['park'] if (round(o['x'], 1), round(o['z'], 1)) not in newpark and o['kind'] != 'roller']
for o in old: foot(o, dr)
mk = np.asarray(mask.filter(ImageFilter.MaxFilter(13))) > 0
print('gamle elementer:', len(old), 'fotavtrykk', int(mk.sum()), 'piksler')
known = ~mk; cur = im2.copy()
for it in range(400):
    if known.all(): break
    acc = np.zeros_like(cur); cnt = np.zeros(cur.shape[:2])
    for sy, sx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        r = np.roll(cur, (sy, sx), (0, 1)); kn = np.roll(known, (sy, sx), (0, 1)); acc += r * kn[..., None]; cnt += kn
    upd = ~known & (cnt > 0); cur[upd] = acc[upd] / cnt[upd][:, None]; known = known | upd
# Snøkornet tilbake, og myk overgang i kanten så ingen firkant syns
rng = np.random.default_rng(11); cur[mk] += rng.normal(0, 2.0, (mk.sum(), 1))
al = np.asarray(Image.fromarray((mk * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2.5))).astype(np.float32)[..., None] / 255
al = np.where(np.asarray(mask.filter(ImageFilter.MaxFilter(5)))[..., None] > 0, 1.0, al)
im3 = im2 * (1 - al) + cur * al
out = Image.fromarray(np.clip(im3, 0, 255).astype(np.uint8))
# De nye elementene, tegnet som før: hopp lyse med grå kant, rails mørke streker, halfpipe blågrå med mørk kant
big = out.resize((W * 2, H * 2), Image.BICUBIC); d2 = ImageDraw.Draw(big)
P2 = lambda x, z: tuple(2 * c for c in P(x, z))
oldpos = {(round(o['x'], 1), round(o['z'], 1)) for o in A['park']}
new = [o for o in B['park'] if (round(o['x'], 1), round(o['z'], 1)) not in oldpos and o['kind'] != 'roller']
for o in new:
    x, z = o['cx'] or o['x'], o['cz'] or o['z']; dx, dz = o['dx'], o['dz']; L, w = max(6, o['len']), max(3, o['w']); qx, qz = -dz, dx
    if o['t'] == 'pipe':
        q = [P2(x + dx * u + qx * v, z + dz * u + qz * v) for u, v in ((-L / 2, -w / 2), (L / 2, -w / 2), (L / 2, w / 2), (-L / 2, w / 2))]
        d2.polygon(q, fill=(180, 196, 214), outline=(70, 90, 112)); continue
    if o['kind'] in ('rail', 'box'):
        d2.line([P2(x - dx * L / 2, z - dz * L / 2), P2(x + dx * L / 2, z + dz * L / 2)], fill=(30, 36, 44), width=2); continue
    q = [P2(x + dx * u + qx * v, z + dz * u + qz * v) for u, v in ((-L / 2, -w / 2), (L / 2 - 6, -w / 2), (L / 2 - 6, w / 2), (-L / 2, w / 2))]
    d2.polygon(q, fill=(250, 252, 255), outline=(96, 112, 132))
print('nye elementer tegnet:', len(new))
out = big.resize((W, H), Image.LANCZOS)
out.save(sys.argv[4], quality=84, optimize=True, progressive=True)
