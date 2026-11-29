# Mål stilen i det gamle kartbildet mot terrengdataene (v76): snøfarge mot skyggelegging, og intervallet på høydekurvene
import json, base64, numpy as np
from PIL import Image
D = json.load(open('tools/mapdump_v76.json'))
N, CELL, HALF, CR = D['N'], D['CELL'], D['HALF'], D['CR']
HM = np.frombuffer(base64.b64decode(D['hm']), dtype=np.float32).reshape(N, N)
FO = np.frombuffer(base64.b64decode(D['forest']), dtype=np.uint8).reshape(N, N)
CO = np.frombuffer(base64.b64decode(D['cover']), dtype=np.uint8).reshape(CR, CR)
im = np.asarray(Image.open('runs/mountain-map.jpg').convert('RGB')).astype(np.float32)
H, W = im.shape[:2]; X0, Z0, MW, MH = -2900, -3300, 6000, 7500
px = np.arange(W); py = np.arange(H)
X = X0 + (px[None, :] + 0.5) / W * MW; Z = Z0 + (py[:, None] + 0.5) / H * MH
X = np.broadcast_to(X, (H, W)); Z = np.broadcast_to(Z, (H, W))
def samp(A, n, x, z, cell, half):
    fj = np.clip((x + half) / cell, 0, n - 1.001); fi = np.clip((z + half) / cell, 0, n - 1.001)
    j = fj.astype(int); i = fi.astype(int); tx = fj - j; tz = fi - i
    return (A[i, j] * (1 - tx) * (1 - tz) + A[i, j + 1] * tx * (1 - tz) + A[i + 1, j] * (1 - tx) * tz + A[i + 1, j + 1] * tx * tz)
h = samp(HM, N, X, Z, CELL, HALF)
fo = samp(FO.astype(np.float32), N, X, Z, CELL, HALF)
cc = CO[np.clip(((Z + HALF) / (2 * HALF) * CR).astype(int), 0, CR - 1), np.clip(((X + HALF) / (2 * HALF) * CR).astype(int), 0, CR - 1)]
print('cover-koder:', np.unique(CO, return_counts=True))
np.save('/tmp/map_h.npy', h)
# Skyggelegging (lys fra nordvest): gradient i meter per piksel
mpx = MW / W
gy, gx = np.gradient(h, mpx)
def shade(az, alt):
    a, e = np.radians(az), np.radians(alt); nx, nz = -gx, -gy; n = np.sqrt(nx * nx + nz * nz + 1)
    lx, lz, ly = np.sin(a) * np.cos(e), -np.cos(a) * np.cos(e), np.sin(e)   # retningen mot lyset: az med klokka fra nord (x øst, z sør)
    return (nx * lx + nz * lz + ly) / n
snow = (fo < 5) & (cc != np.median(cc) + 99)
lum = im.mean(axis=2)
for az, alt in [(315, 45), (315, 35), (315, 25), (300, 35), (330, 35), (315, 55), (290, 30), (340, 30)]:
    s = shade(az, alt)[snow]; l = lum[snow]; c = np.corrcoef(s, l)[0, 1]; print('lys', az, alt, 'korrelasjon', round(c, 3))

best = max([(az, alt) for az in range(270, 361, 10) for alt in range(15, 66, 10)], key=lambda q: np.corrcoef(shade(*q)[snow], lum[snow])[0, 1])
print('beste lys', best, round(np.corrcoef(shade(*best)[snow], lum[snow])[0, 1], 3))
S = shade(*best)
# Snøfarge: lineær i skyggen, per kanal (bare snø, ikke mørke kurvepiksler)
A = np.stack([np.ones(snow.sum()), S[snow]], 1)
cf = [np.linalg.lstsq(A, im[..., k][snow], rcond=None)[0] for k in range(3)]
pred = np.stack([cf[k][0] + cf[k][1] * S for k in range(3)], -1)
res = (im - pred).mean(axis=2)
print('snøfarge = c0 + c1·skygge per kanal:', [list(np.round(c, 1)) for c in cf], ' rest sd', round(float(res[snow].std()), 2))
# Kurvene: piksler i snøen som er tydelig mørkere enn modellen. Høyden mod intervall for kandidatene.
line = snow & (res < -14)
hl = h[line]
for iv in [10, 20, 25, 40, 50, 100]:
    m = np.mod(hl, iv); m = np.minimum(m, iv - m); print('intervall', iv, 'andel innen 1,5 m av en kurve', round(float((m < 1.5).mean()), 3), 'tilfeldig ville gitt', round(3 / iv, 3))
np.save('/tmp/map_res.npy', res)
