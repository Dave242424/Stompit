# Løyperegler for Stomp Mountain, som en løypeingeniør: master, kryssinger, innløp, avstand mellom parallelle løyper.
# python3 park/rules.py park/eng_<tag>.json
import json, math, sys
D = json.load(open(sys.argv[1]))
P = [p for p in D['pistes'] if p['k'] not in ('nursery',)]
def segd(px, pz, ax, az, bx, bz):
    dx, dz = bx - ax, bz - az; L = dx * dx + dz * dz or 1e-9
    t = max(0, min(1, ((px - ax) * dx + (pz - az) * dz) / L)); return math.hypot(px - ax - dx * t, pz - az - dz * t)
def near(p, x, z):
    best = (1e9, 0)
    for i in range(len(p['S']) - 1):
        a, b = p['S'][i], p['S'][i + 1]; d = segd(x, z, a[0], a[1], b[0], b[1])
        if d < best[0]: best = (d, i)
    return best
bad = 0
print('— Master: senterlinja minst w/2 + 6 m fra hver mast')
for L in D['lifts']:
    for t in L['towers']:
        for p in P:
            d, i = near(p, *t); need = p['w'] / 2 + 6
            # Master innen 45 m fra egen stasjon, når løypa starter eller slutter ved den stasjonen: der kjører alle sakte
            st = [st for st in (L['a'], L['b']) if math.hypot(t[0] - st[0], t[1] - st[1]) < 45]
            if st and min(math.hypot(e[0] - st[0][0], e[1] - st[0][1]) for e in (p['S'][0], p['S'][-1])) < 110: continue
            if d < need: bad += 1; print(f"  {p['name']} {d:.0f} m fra mast i {L['name']} {t} (krav {need:.0f}), ved s≈{i * 6} m")
print('— T-bar-spor: minst w/2 + 4 m fra hver løype (ikke de siste 45 m ved stasjonene)')
for L in D['lifts']:
    if L['type'] != 'tbar': continue
    (ax, az), (bx, bz) = L['a'], L['b']; ln = math.hypot(bx - ax, bz - az); worst = (1e9, None, None)
    for k in range(int(ln / 10) + 1):
        f = k * 10 / ln
        if f * ln < 45 or (1 - f) * ln < 45: continue
        x, z = ax + (bx - ax) * f, az + (bz - az) * f
        for p in P:
            d, i = near(p, x, z); c = d - p['w'] / 2 - 4
            if c < worst[0]: worst = (c, p['name'], (round(x), round(z)))
    if worst[0] < 0: bad += 1; print(f"  {L['name']}: sporet {worst[0] + 4:.0f} m fra kanten av {worst[1]} ved {worst[2]}")
    else: print(f"  {L['name']}: ok (minst {worst[0] + 4:.0f} m fra nærmeste løypekant, {worst[1]})")
print('— Kryssinger (ikke innløp/utløp): vinkel og helning')
def inter(a, b, c, d):
    r = (b[0] - a[0], b[1] - a[1]); s = (d[0] - c[0], d[1] - c[1]); den = r[0] * s[1] - r[1] * s[0]
    if abs(den) < 1e-9: return None
    t = ((c[0] - a[0]) * s[1] - (c[1] - a[1]) * s[0]) / den; u = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / den
    return (t, u) if 0 <= t <= 1 and 0 <= u <= 1 else None
for x in range(len(P)):
    for y in range(x + 1, len(P)):
        A, B = P[x], P[y]; hits = []
        for i in range(len(A['S']) - 1):
            for j in range(len(B['S']) - 1):
                r = inter(A['S'][i], A['S'][i + 1], B['S'][j], B['S'][j + 1])
                if r: hits.append((i, j))
        for i, j in hits:
            sa, sb = i * 6, j * 6
            if sa < 40 or sb < 40 or A['len'] - sa < 40 or B['len'] - sb < 40: continue   # innløp eller utløp
            a0, a1, b0, b1 = A['S'][i], A['S'][i + 1], B['S'][j], B['S'][j + 1]
            ang = abs(math.degrees(math.atan2(a1[1] - a0[1], a1[0] - a0[0]) - math.atan2(b1[1] - b0[1], b1[0] - b0[0]))) % 360; ang = min(ang, 360 - ang)
            base = min(math.hypot(a0[0] - st[0], a0[1] - st[1]) for L in D['lifts'] for st in (L['a'], L['b'])) < 150
            print(f"  {A['name']} × {B['name']} ved {a0[:2]} (s {sa}/{sb} m), vinkel {ang:.0f}°" + (('  (kryss i bunnområdet ved en heis, tillatt)' if base else '  <- kryssing på tvers') if 35 < ang < 145 else '  (glir sammen)'))
            if 35 < ang < 145 and not base: bad += 1
print('— Innløp: der en løype går inn i en annen skal det være slakt (< 15 %) de siste 40 m')
for A in P:
    for B in P:
        if A is B: continue
        e = A['S'][-1]; d, j = near(B, e[0], e[1])
        if d < B['w'] / 2 + 8 and 40 < j * 6 < B['len'] - 20:
            k = max(0, len(A['S']) - 8); g = (A['S'][k][2] - A['S'][-1][2]) / max(1, (len(A['S']) - 1 - k) * 6)
            flag = '  <- for bratt innløp' if g > 0.15 else ''
            if flag: bad += 1
            print(f"  {A['name']} → {B['name']} ved s {j * 6} m: helning siste 40 m {g * 100:.0f} %{flag}")
print('— Parallelle løyper: minst 30 m skog mellom kantene, ellers bør de slås sammen')
for x in range(len(P)):
    for y in range(x + 1, len(P)):
        A, B = P[x], P[y]; run = 0; worst = 1e9; at = None
        for i in range(0, len(A['S']) - 1, 2):
            q = A['S'][i]; d, j = near(B, q[0], q[1]); gap = d - A['w'] / 2 - B['w'] / 2
            ta = math.atan2(A['S'][i + 1][1] - q[1], A['S'][i + 1][0] - q[0]); tb = math.atan2(B['S'][min(j + 1, len(B['S']) - 1)][1] - B['S'][j][1], B['S'][min(j + 1, len(B['S']) - 1)][0] - B['S'][j][0])
            par = abs(math.sin(ta - tb)) < 0.42 and i * 6 > 60 and A['len'] - i * 6 > 60 and j * 6 > 60 and B['len'] - j * 6 > 60
            if par and -A['w'] < gap < 30: run += 12; (worst, at) = min((worst, at), (gap, q[:2]))
        arena = {A['k'], B['k']} == {'downhill', 'slalom'}   # rennarenaen: slalåmen går på nedre del av utforløypa, felles mål
        if run >= 150: bad += 0 if arena else 1; print(f"  {A['name']} ∥ {B['name']}: {run} m med under 30 m mellom kantene (minst {worst:.0f} m ved {at})" + ('  (rennarena med felles mål, tillatt)' if arena else ''))
print('BRUDD:', bad)
