# Bygger skiløperens klær i Blender og skriver dem til game/js/skiermesh.js.
#   blender -b --python tools/skier/build_skier.py -- [--preview] [--nocorr]
# Klærne er fire lag: jakke (med detaljer), bukse, buff og hette. Jakka og buksa formes etter en ekte kropp fra MakeHuman
# (tools/skier/body.blend, laget av fit_body.py), så de sitter utenpå kroppen: skuldre, bryst, sete og lår følger kroppen,
# og stoffet henger rett der det skal (fra brystet ned over magen, over setefolden, fra kneet ned over støvelen). Modellen er
# i A-stilling (armene 40° ut), og spillet får hvilestillingen til skjelettet sammen med modellen (SKIER_MESH.rest), så
# bevegelsene styrer den med de samme 15 leddene som før (body.js: BODY_BONES). Teksturkoordinatene følger samme oppsett som
# før, så stoffet, glansen og mønstrene i skiløper-editoren virker som før. Skyggen i folder og kanter er bakt inn med Cycles.
# Koordinater: spillets (x, y opp, z fram). Blender: (x, -z, y).
import bpy, bmesh, math, sys, os, struct, base64, json
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree

ROOT = os.environ.get('STOMP_ROOT') or os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
PREVIEW = '--preview' in sys.argv
DEBUG = '--debug' in sys.argv
OUT_JS = os.environ.get('SKIER_OUT') or os.path.join(ROOT, 'game', 'js', 'skiermesh.js')
OUT_IMG = os.environ.get('SKIER_IMG') or os.path.join(ROOT, 'tools', 'skier')

def g2b(p): return Vector((p[0], -p[2], p[1]))
def b2g(v): return (v.x, v.z, -v.y)
def smooth(a, b, x): t = min(1.0, max(0.0, (x - a) / (b - a))); return t * t * (3 - 2 * t)
def clamp(x, a, b): return min(b, max(a, x))
def lerp(a, b, t): return a + (b - a) * t
def bell(x, w): return 1 - smooth(0, w, abs(x))
TAU = math.pi * 2

# ---------- Skjelettet i A-stilling (spillets koordinater) ----------
Z0 = -0.03
P = Vector((0, 1.10, Z0)); C = Vector((0, 1.66, Z0)); Hd = Vector((0, 1.895, Z0))
ARM = math.radians(40)
# Skulderleddet: 10 cm under halsroten (C), der det sitter på et ekte menneske
SY = 1.61
BODY_BLEND = os.environ.get('MH_BODY') or os.path.join(os.path.dirname(os.path.abspath(__file__)), 'body.blend')
BODY_OB = None
J = {'P': P, 'C': C, 'Hd': Hd}
for i, s in ((0, 1), (1, -1)):
    H = Vector((s * 0.1, 1.07, Z0)); A = Vector((s * 0.15, 0.16, Z0))
    K = H + (A - H).normalized() * 0.46
    A = K + (A - K).normalized() * 0.45
    S = Vector((s * 0.21, SY, Z0)); d = Vector((s * math.sin(ARM), -math.cos(ARM), 0))
    E = S + d * 0.3; W = E + d * 0.3
    J.update({f'H{i}': H, f'K{i}': K, f'A{i}': A, f'S{i}': S, f'E{i}': E, f'W{i}': W})
FWD = Vector((0, 0, 1))
BI = {b: k for k, b in enumerate(['pelvis', 'chest', 'thigh0', 'shin0', 'thigh1', 'shin1', 'upper0', 'fore0', 'upper1', 'fore1', 'knee0', 'knee1', 'elbow0', 'elbow1', 'head'])}

def limb_frame(a, b):
    d = (b - a).normalized(); lat = FWD.cross(d).normalized(); return d, lat

# ---------- Lagene som skjeletter av punkter (Skin-modifier) ----------
def skin_shell(name, nodes, edges, extra_sub=2):
    me = bpy.data.meshes.new(name); ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob)
    bm = bmesh.new(); V = {}
    for k, (p, r) in nodes.items(): V[k] = bm.verts.new(g2b(p))
    for a, b in edges: bm.edges.new((V[a], V[b]))
    bm.to_mesh(me); bm.free()
    keys = list(nodes.keys())
    sk = ob.modifiers.new('skin', 'SKIN'); sk.use_smooth_shade = True; sk.branch_smoothing = 0.6
    for k, sv in zip(keys, me.skin_vertices[0].data):
        sv.radius = nodes[k][1]
    me.skin_vertices[0].data[0].use_root = True
    sub = ob.modifiers.new('sub', 'SUBSURF'); sub.levels = extra_sub; sub.render_levels = extra_sub
    bpy.context.view_layer.objects.active = ob
    for o in bpy.context.selected_objects: o.select_set(False)
    ob.select_set(True)
    bpy.ops.object.modifier_apply(modifier='skin'); bpy.ops.object.modifier_apply(modifier='sub')
    return ob

def chain(nodes, edges, pts, key, r_of):
    prev = None
    for k, p in enumerate(pts):
        nm = f'{key}{k}'; nodes[nm] = (p, r_of(k, p))
        if prev: edges.append((prev, nm))
        prev = nm
    return [f'{key}{k}' for k in range(len(pts))]

def seg_pts(a, b, n): return [a.lerp(b, t / n) for t in range(n + 1)]


# ---------- Delene ----------
# Hver flate får en del (til teksturkoordinater og materiale): 0 overkropp, 1-2 ermer, 3 hette, 4 sete, 5-6 bukseben, 7 buff
TORSO, SLV0, SLV1, HOOD, SEAT, LEG0, LEG1, BUFF = range(8)
TORSO_PROF = [(0.90, 0.222, 0.178), (0.96, 0.217, 0.174), (1.03, 0.209, 0.166), (1.10, 0.203, 0.160), (1.18, 0.203, 0.159), (1.26, 0.207, 0.159),
              (1.34, 0.214, 0.160), (1.42, 0.223, 0.158), (1.50, 0.228, 0.152), (1.565, 0.217, 0.140), (1.62, 0.172, 0.122), (1.67, 0.1, 0.096), (1.72, 0.097, 0.095), (1.765, 0.098, 0.096)]
def torso_r(y):
    T = TORSO_PROF
    if y <= T[0][0]: return T[0][1], T[0][2]
    for k in range(len(T) - 1):
        if y <= T[k + 1][0]:
            t = smooth(0, 1, (y - T[k][0]) / (T[k + 1][0] - T[k][0])); return lerp(T[k][1], T[k + 1][1], t), lerp(T[k][2], T[k + 1][2], t)
    return T[-1][1], T[-1][2]

def arm_param(p, i):
    S, Wr = J[f'S{i}'], J[f'W{i}']; d_ = (Wr - S).normalized(); rel = p - S; d = rel.dot(d_); q = rel - d_ * d
    lat = FWD.cross(d_).normalized(); return d, q.length, math.atan2(q.dot(lat), q.dot(FWD)) % TAU, q.dot(lat) / (q.length or 1), q.dot(FWD) / (q.length or 1)
def leg_param(p, i):
    H, A = J[f'H{i}'], J[f'A{i}']; d_ = (A - H).normalized(); rel = p - H; d = rel.dot(d_); q = rel - d_ * d
    lat = FWD.cross(d_).normalized(); return d, q.length, math.atan2(q.dot(lat), q.dot(FWD)) % TAU, q.dot(lat) / (q.length or 1), q.dot(FWD) / (q.length or 1)
def torso_angle(p): return math.atan2(p.x, p.z - Z0) % TAU

# Hvilken del et punkt hører til (for flater: midtpunktet), ut fra laget det ligger i
def part_of(layer, p):
    if layer == 'jacket':
        for i in (0, 1):
            d, r, *_ = arm_param(p, i)
            if d > 0.035 and r < 0.16: return SLV0 + i
        return TORSO
    if layer == 'pants':
        for i in (0, 1):
            s = 1 if i == 0 else -1
            d, r, *_ = leg_param(p, i)
            if d > 0.07 and p.x * s > -0.01: return LEG0 + i
        return SEAT
    return {'hood': HOOD, 'buff': BUFF}.get(layer, TORSO)

# ---------- Vektene: et sammenhengende felt ut fra hvor punktet er (ikke ut fra delen), så overgangene er myke ----------
def weights(layer, p):
    w = {}
    def add(b, x):
        if x > 1e-4: w[BI[b]] = w.get(BI[b], 0) + x
    yy = p.y - P.y
    if layer in ('jacket', 'hood', 'jdetail'):
        # Overkroppen: bekkenet nederst, brystet øverst. Nederst foran følger jakka lårene (løftes over fanget).
        wc = smooth(0.1, 0.42, yy)
        rx, rz = torso_r(p.y); rho = math.hypot(p.x / rx, (p.z - Z0) / rz)
        low = 1 - smooth(-0.22, 0.04, yy); cz = (p.z - Z0) / (math.hypot(p.x, p.z - Z0) or 1)
        lift = low * 0.58 * smooth(-0.2, 0.75, cz) if layer != 'hood' else 0
        l0 = smooth(-0.06, 0.06, p.x)
        # Ermene: bare utenfor overkroppen (rho over 1) eller langt ute på armen
        arm = [0.0, 0.0]; ad = [0.0, 0.0]
        if layer != 'hood':
            for i in (0, 1):
                d, r, *_ = arm_param(p, i)
                # Skulderkappa (utenfor overkroppen, rett ved skulderen) og selve ermet. Langt fra armen (hofta, jakkekanten) aldri.
                ai = max(smooth(0.98, 1.2, rho) * smooth(-0.12, 0.0, d) * (1 - smooth(0.15, 0.22, r)), smooth(0.03, 0.12, d) * (1 - smooth(0.14, 0.2, r)))
                arm[i] = ai; ad[i] = d
        tot_arm = min(1.0, arm[0] + arm[1])
        base = 1 - tot_arm
        add('pelvis', base * (1 - wc) * (1 - lift)); add('chest', base * wc * (1 - lift)); add('thigh0', base * lift * l0); add('thigh1', base * lift * (1 - l0))
        for i in (0, 1):
            if arm[i] <= 0: continue
            k = arm[i] / (tot_arm or 1) * tot_arm; d = ad[i]
            cap = 0.6 * (1 - smooth(-0.09, 0.08, d)); we = bell(d - 0.3, 0.075); up = d < 0.3
            add('chest', k * cap); r = k * (1 - cap)
            add(f'upper{i}', r * (1 - we) if up else 0); add(f'elbow{i}', r * we); add(f'fore{i}', 0 if up else r * (1 - we))
    elif layer in ('pants', 'pdetail'):
        legs = [0.0, 0.0]; ld = [0.0, 0.0]
        for i in (0, 1):
            s = 1 if i == 0 else -1
            d, r, *_ = leg_param(p, i)
            legs[i] = smooth(-0.1, 0.05, d) * smooth(-0.05, 0.05, p.x * s); ld[i] = d
        tl = min(1.0, legs[0] + legs[1]); base = 1 - tl
        wc = smooth(0.1, 0.42, yy)
        add('pelvis', base * (1 - wc)); add('chest', base * wc)
        for i in (0, 1):
            if legs[i] <= 0: continue
            k = legs[i]; d = ld[i]
            wp = 0.55 * (1 - smooth(-0.04, 0.12, d)); wk = bell(d - 0.46, 0.095); up = d < 0.46
            add('pelvis', k * wp); r = k * (1 - wp)
            add(f'thigh{i}', r * (1 - wk) if up else 0); add(f'knee{i}', r * wk); add(f'shin{i}', 0 if up else r * (1 - wk))
    elif layer == 'buff':
        wh = smooth(1.705, 1.775, p.y); add('chest', 1 - wh); add('head', wh)
    L = sorted(w.items(), key=lambda q: -q[1])[:4]; t = sum(x for _, x in L) or 1
    return [(b, x / t) for b, x in L]

def loose_of(layer, p, part):
    yy = p.y - P.y
    if part == TORSO: return 0.9 * (1 - smooth(-0.2, 0.0, yy)) + 0.05
    if part in (SLV0, SLV1): d = arm_param(p, part - SLV0)[0]; return 0.55 * smooth(0.04, 0.3, d) * (0.6 if d > 0.53 else 1)
    if part in (LEG0, LEG1): d = leg_param(p, part - LEG0)[0]; return 0.45 * smooth(0.55, 0.95, d) + 0.08
    if part == SEAT: return 0.08
    if part == HOOD: return 0.5 * smooth(1.72, 1.53, p.y)
    return 0.0

def uv_of(part, p):
    if part in (TORSO, HOOD): return 0.625 * torso_angle(p) / TAU, 0.25 + (p.y - P.y) * 0.9
    if part in (SLV0, SLV1): d, r, a, *_ = arm_param(p, part - SLV0); return 0.625 + 0.375 * a / TAU, 0.1 + d * 0.9
    if part in (LEG0, LEG1): d, r, a, *_ = leg_param(p, part - LEG0); return a / TAU, 0.96 - d * 0.95
    if part == SEAT: return torso_angle(p) / TAU, 0.25 + (p.y - P.y) * 0.9
    if part == BUFF: return torso_angle(p) / TAU, (p.y - P.y - 0.6) / 0.33
    return 0.0, 0.0
def uv_span(part): return 0.625 if part in (TORSO, HOOD) else 0.375 if part in (SLV0, SLV1) else 1.0

# ---------- Folder: forskyvning langs normalen ----------
def fold(layer, part, p):
    if part == TORSO:
        yy = p.y - P.y; a = torso_angle(p)
        return 0.006 * math.sin(2 * a + yy * 11) * bell(yy - 0.12, 0.22) + 0.004 * math.sin(5 * a + 1.3) * (1 - smooth(-0.2, -0.05, yy))
    if part in (SLV0, SLV1):
        i = part - SLV0; d, r, a, sx, cz = arm_param(p, i)
        f = -0.012 * bell(d - 0.3, 0.06) * max(0, cz) * (0.5 + 0.5 * math.sin(d * TAU / 0.065))
        f += 0.0035 * math.sin(d * TAU / 0.085 + 2.2 * math.sin(2 * a + i) + 1.1 * math.sin(3 * a)) * smooth(0.38, 0.48, d) * (1 - smooth(0.52, 0.56, d))
        return f
    if part in (LEG0, LEG1):
        i = part - LEG0; d, r, a, sx, cz = leg_param(p, i)
        kb = bell(d - 0.46, 0.07)
        f = -0.014 * kb * max(0, -cz) * (0.5 + 0.5 * math.sin(d * TAU / 0.07 + 1.2 * sx)) + 0.006 * kb * max(0, cz)
        f += 0.0045 * smooth(0.64, 0.78, d) * (1 - smooth(0.86, 0.9, d)) * math.sin(d * TAU / 0.09 + 3.2 * math.sin(a + i * 1.7) + 1.4 * math.sin(3 * a + 0.7))
        f += 0.004 * smooth(0.06, 0.16, d) * (1 - smooth(0.34, 0.44, d)) * math.sin(3 * a + d * 16 + i * 2)
        return f
    return 0.0

# ---------- Åpne ender med tykkelse i kanten ----------
def open_rim(bm, pt, nrm, axis_pt, axis_dir, lip, wall, tag, near=None):
    lay = bm.faces.layers.int.get('rim') or bm.faces.layers.int.new('rim')
    p = g2b(pt); n = g2b(nrm).normalized(); a0 = g2b(axis_pt); ad = g2b(axis_dir).normalized()
    kill = [f for f in bm.faces if (f.calc_center_median() - p).dot(n) > 0 and (near is None or near(Vector(b2g(f.calc_center_median()))))]
    bmesh.ops.delete(bm, geom=kill, context='FACES')
    if lip <= 0 and wall <= 0: return []
    bnd = [e for e in bm.edges if e.is_boundary and abs(((e.verts[0].co + e.verts[1].co) * 0.5 - p).dot(n)) < 0.04
           and (near is None or near(Vector(b2g((e.verts[0].co + e.verts[1].co) * 0.5))))]
    if not bnd: return []
    # Rett kant: punktene i kanten legges i kuttplanet
    for v in set(v for e in bnd for v in e.verts): v.co = v.co - n * (v.co - p).dot(n)
    def toward_axis(v, dist):
        q = v.co; pr = a0 + ad * (q - a0).dot(ad); rv = q - pr
        if rv.length > 1e-6: v.co = q - rv.normalized() * dist
    r1 = bmesh.ops.extrude_edge_only(bm, edges=bnd)
    v1 = [g for g in r1['geom'] if isinstance(g, bmesh.types.BMVert)]
    for v in v1: toward_axis(v, lip)
    e1 = [g for g in r1['geom'] if isinstance(g, bmesh.types.BMEdge) and g.is_boundary]
    r2 = bmesh.ops.extrude_edge_only(bm, edges=e1)
    v2 = [g for g in r2['geom'] if isinstance(g, bmesh.types.BMVert)]
    for v in v2: v.co = v.co - n * wall
    newf = set(f for v in v1 + v2 for f in v.link_faces)
    for f in newf:
        f[lay] = tag
        f.normal_update(); c = f.calc_center_median()
        # Kanten (leppa) peker ut av åpningen, veggen innover mot aksen
        pr = a0 + ad * (c - a0).dot(ad); inward = (pr - c).normalized()
        lipf = not any(v in v2 for v in f.verts)
        want = n if lipf else inward
        if f.normal.dot(want) < 0: bmesh.ops.reverse_faces(bm, faces=[f])
    return newf


# ---------- Detaljer: glidelås, lommer og sømmer, lagt rett på stoffet ----------
def bvh_of(ob):
    bm = bmesh.new(); bm.from_mesh(ob.data); bm.normal_update(); t = BVHTree.FromBMesh(bm); bm.free(); return t
# Normalene fra treffene er flatenormaler (trappetrinn på et voxelnett): snitt over naboene gir en jevn stripe
def soft_normals(S, k=3):
    out = []
    for i, (q, n) in enumerate(S):
        if q is None: out.append((q, n)); continue
        acc = Vector()
        for j in range(max(0, i - k), min(len(S), i + k + 1)):
            if S[j][0] is not None: acc += S[j][1]
        out.append((q, acc.normalized()))
    return out
def on_surface(tree, p_g, dir_g):
    o = g2b(p_g) - g2b(dir_g).normalized() * 0.4; hit = tree.ray_cast(o, g2b(dir_g).normalized(), 1.0)
    if hit[0] is None: hit = tree.find_nearest(g2b(p_g))
    return hit[0], hit[1]
# En smal stripe langs en linje på overflaten (glidelås, søm). pts i spillets koordinater, dir = retningen vi ser inn mot flaten fra
def strip(bm, tree, pts, dir_g, width, lift, dark, layer, mat):
    L = bm.verts.layers.float.get('dark') or bm.verts.layers.float.new('dark')
    lay = bm.faces.layers.int.get('mat') or bm.faces.layers.int.new('mat')
    ll = bm.faces.layers.string.get('layer') or bm.faces.layers.string.new('layer')
    S = soft_normals([on_surface(tree, p, dir_g) for p in pts])
    prev = None
    for k, (q, nrm) in enumerate(S):
        if q is None: prev = None; continue
        tdir = (S[min(k + 1, len(S) - 1)][0] - S[max(k - 1, 0)][0]); tdir.normalize()
        side = tdir.cross(nrm).normalized() * (width / 2)
        a = bm.verts.new(q + nrm * lift + side); b = bm.verts.new(q + nrm * lift - side); a[L] = b[L] = dark
        # Skjørt ned mot stoffet, så stripa aldri svever
        a2 = bm.verts.new(q - nrm * 0.002 + side * 1.15); b2 = bm.verts.new(q - nrm * 0.002 - side * 1.15); a2[L] = b2[L] = dark
        if prev:
            pa, pb, pa2, pb2 = prev
            for quad, want in (((pa, pb, b, a), nrm), ((pa2, pa, a, a2), side), ((pb, pb2, b2, b), -side)):
                try:
                    f = bm.faces.new(quad); f[lay] = mat; f[ll] = layer.encode()
                    f.normal_update()
                    if f.normal.dot(want) < 0: f.normal_flip()
                except ValueError: pass
        prev = (a, b, a2, b2)
# En lommeklaff: et lite rektangel løftet litt fra stoffet, med kant ned mot det
def flap(bm, tree, center_g, u_g, v_g, w, h, dir_g, lift, layer, mat, nu=6, nv=3):
    L = bm.verts.layers.float.get('dark') or bm.verts.layers.float.new('dark')
    lay = bm.faces.layers.int.get('mat') or bm.faces.layers.int.new('mat')
    ll = bm.faces.layers.string.get('layer') or bm.faces.layers.string.new('layer')
    c = Vector(center_g); u = Vector(u_g).normalized(); v = Vector(v_g).normalized()
    grid = [[None] * (nv + 1) for _ in range(nu + 1)]
    for a in range(nu + 1):
        for b in range(nv + 1):
            p = c + u * (w * (a / nu - 0.5)) + v * (h * (b / nv - 0.5))
            q, nrm = on_surface(tree, p, dir_g)
            acc = Vector()
            for du in (-0.4, 0, 0.4):
                for dv in (-0.4, 0, 0.4):
                    acc += on_surface(tree, p + u * (w / nu * du * 2) + v * (h / nv * dv * 2), dir_g)[1]
            nrm = acc.normalized()
            edge = a in (0, nu) or b in (0, nv)
            vv = bm.verts.new(q + nrm * (lift * (0.6 if edge else 1.0))); vv[L] = 0.92 if not edge else 0.8; grid[a][b] = (vv, q, nrm)
    for a in range(nu):
        for b in range(nv):
            f = bm.faces.new((grid[a][b][0], grid[a + 1][b][0], grid[a + 1][b + 1][0], grid[a][b + 1][0])); f[lay] = mat; f[ll] = layer.encode()
            f.normal_update()
            if f.normal.dot(grid[a][b][2]) < 0: f.normal_flip()
    # Kanten rundt: ned til stoffet
    ring = [grid[a][0] for a in range(nu + 1)] + [grid[nu][b] for b in range(1, nv + 1)] + [grid[a][nv] for a in range(nu - 1, -1, -1)] + [grid[0][b] for b in range(nv - 1, 0, -1)]
    low = []
    for vv, q, nrm in ring: x = bm.verts.new(q - nrm * 0.002); x[L] = 0.55; low.append(x)
    mid = sum((g[0].co for g in ring), Vector()) / len(ring)
    for k in range(len(ring)):
        a0, a1 = ring[k][0], ring[(k + 1) % len(ring)][0]; b0, b1 = low[k], low[(k + 1) % len(ring)]
        try:
            f = bm.faces.new((b0, b1, a1, a0)); f[lay] = mat; f[ll] = layer.encode()
            f.normal_update()
            if f.normal.dot(f.calc_center_median() - mid) < 0: f.normal_flip()
        except ValueError: pass

def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'
    body = baked_body()
    jacket = drape('jacket', body)
    pants = drape('pants', body)
    global BODY_OB
    if os.environ.get('PREVIEW_BODY'): BODY_OB = body
    else: bpy.data.objects.remove(body)
    # Buff og hette
    nodes, edges = {}, []
    for k, (y, r) in enumerate([(1.70, 0.066), (1.735, 0.063), (1.77, 0.066), (1.80, 0.067)]):
        nodes[f'b{k}'] = (Vector((0, y, Z0 + 0.008)), (r, r * 1.06))
        if k: edges.append((f'b{k-1}', f'b{k}'))
    buff = skin_shell('buff', nodes, edges)
    nodes, edges = {}, []
    # Hetta ligger flatt mot ryggen: midten 1 cm utenfor jakka, smal og tynn (ellers ser den ut som en sekk)
    for k, (y, rx, rz) in enumerate([(1.735, 0.062, 0.026), (1.695, 0.092, 0.03), (1.635, 0.098, 0.027), (1.575, 0.078, 0.022), (1.53, 0.045, 0.016)]):
        z = Z0 - 0.004 - torso_r(y)[1] + rz * 0.55
        nodes[f'h{k}'] = (Vector((0, y, z)), (rx, rz))
        if k: edges.append((f'h{k-1}', f'h{k}'))
    hood = skin_shell('hood', nodes, edges)
    follow_back(hood, jacket)

    # Åpne endene: jakka nede (buksa går inn under), ermene ved håndleddet, kragen oppe; buksa oppe (inne i jakka) og nede over støvlene
    def edit(ob, fn):
        bm = bmesh.new(); bm.from_mesh(ob.data); fn(bm); bm.normal_update(); bm.to_mesh(ob.data); ob.data.update(); bm.free()
    def jacket_ends(bm):
        open_rim(bm, (0, 0.905, 0), (0, -1, 0), (0, 0, Z0), (0, 1, 0), 0.013, 0.05, 1)
        open_rim(bm, (0, 1.75, 0), (0, 1, 0), (0, 0, Z0), (0, 1, 0), 0.011, 0.05, 2)
        for i in (0, 1):
            S, Wr = J[f'S{i}'], J[f'W{i}']; d = (Wr - S).normalized(); end = S + d * 0.59
            open_rim(bm, end, d, S, d, 0.012, 0.05, 3, lambda c, i=i: arm_param(c, i)[1] < 0.16)
    edit(jacket, jacket_ends)
    def pants_ends(bm):
        open_rim(bm, (0, 1.19, 0), (0, 1, 0), (0, 0, Z0), (0, 1, 0), 0.0, 0.0, 4)
        for i in (0, 1):
            K, A = J[f'K{i}'], J[f'A{i}']; d = (A - K).normalized(); end = A + d * 0.02
            open_rim(bm, end, d, K, d, 0.012, 0.05, 5, lambda c, s=(1 if i == 0 else -1): c.x * s > 0)
    edit(pants, pants_ends)
    def buff_ends(bm): open_rim(bm, (0, 1.705, 0), (0, -1, 0), (0, 0, Z0), (0, 1, 0), 0.0, 0.0, 6)
    edit(buff, buff_ends)

    # Folder langs normalen
    for ob, layer in ((jacket, 'jacket'), (pants, 'pants')):
        bm = bmesh.new(); bm.from_mesh(ob.data); bm.normal_update()
        rim = bm.faces.layers.int.get('rim')
        rimv = set(v for f in bm.faces if rim and f[rim] for v in f.verts)
        for v in bm.verts:
            if v in rimv: continue
            p = Vector(b2g(v.co)); part = part_of(layer, p)
            v.co = v.co + v.normal * fold(layer, part, p)
        bm.normal_update(); bm.to_mesh(ob.data); ob.data.update(); bm.free()

    # Detaljene som eget lag
    jt, pt = bvh_of(jacket), bvh_of(pants)
    dm = bpy.data.meshes.new('detail'); det = bpy.data.objects.new('detail', dm); sc.collection.objects.link(det)
    bm = bmesh.new(); bm.verts.layers.float.new('dark'); bm.faces.layers.int.new('mat'); bm.faces.layers.string.new('layer')
    front = (0, 0, -1)
    # Hovedglidelåsen midt foran, fra kanten til toppen av kragen
    strip(bm, jt, [(0.0, y, 0.3) for y in [0.91 + k * 0.02 for k in range(43)]], front, 0.013, 0.0035, 0.26, 'jdetail', 0)
    # Brystlomme på skrå (venstre side), glidelås
    strip(bm, jt, [(lerp(0.055, 0.15, t), lerp(1.47, 1.39, t), 0.3) for t in [k / 8 for k in range(9)]], front, 0.009, 0.003, 0.32, 'jdetail', 0)
    # Raglansømmer fra kragen ned mot armhulen, foran og bak
    for s in (1, -1):
        for zf, dirz in ((0.3, -1), (-0.3, 1)):
            strip(bm, jt, [(s * lerp(0.07, 0.205, t), lerp(1.69, 1.47, t), zf) for t in [k / 10 for k in range(11)]], (0, 0, dirz), 0.005, 0.0015, 0.6, 'jdetail', 0)
    # Lommeklaffer på hoftene
    for s in (1, -1):
        flap(bm, jt, (s * 0.125, 1.05, 0.2), (s * 1, -0.12, 0), (0, 1, 0), 0.15, 0.05, (-s * 0.35, 0, -1), 0.006, 'jdetail', 0)
    # Buksa: cargolommer på utsiden av lårene og sømmer foran kneet
    for i, s in ((0, 1), (1, -1)):
        H, K = J[f'H{i}'], J[f'K{i}']; d = (K - H).normalized()
        c = H + d * 0.3 + Vector((s * 0.1, 0, 0.01))
        flap(bm, pt, (c.x, c.y, c.z), (d.x, d.y, d.z), (0, 0, 1), 0.17, 0.13, (-s, 0, 0), 0.007, 'pdetail', 2, 5, 4)
        for off in (-0.07, 0.06):
            kc = K + d * off
            strip(bm, pt, [(kc.x + s * 0.02 + 0.075 * math.sin(a), kc.y - 0.012 * math.cos(2 * a) * 0, kc.z + 0.2) for a in [math.radians(x) for x in range(-70, 71, 14)]], front, 0.005, 0.0015, 0.58, 'pdetail', 2)
    bm.to_mesh(dm); dm.update(); bm.free()
    return {'jacket': jacket, 'pants': pants, 'buff': buff, 'hood': hood, 'detail': det}

# ---------- Klærne formes etter kroppen (MPFB) ----------
# Kroppen fra MakeHuman (tools/skier/fit_body.py) er tilpasset skjelettet over. Klærne lages som et skall utenpå den: kroppen
# og noen fyllformer (der stoffet henger rett over en grop) slås sammen til ett volum, blåses opp, smeltes sammen med voxler og
# krympes litt igjen. Det som er smalere enn oppblåsingen fylles (armhula, setefolden), slik stoff legger seg over det.
VOX_FINAL = float(os.environ.get('VOX', '0.024'))   # rutestørrelsen i det ferdige nettet (m)
def baked_body():
    with bpy.data.libraries.load(BODY_BLEND) as (src, dst): dst.objects = ['mhbody']
    raw = dst.objects[0]; bpy.context.scene.collection.objects.link(raw)
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(raw.evaluated_get(dg))   # formnøklene (kroppstypen) lagt inn
    bpy.data.objects.remove(raw)
    ob = bpy.data.objects.new('kropp', me); bpy.context.scene.collection.objects.link(ob)
    return ob

def ring(c, d, r, n=20):
    d = d.normalized(); u = (Vector((0, 0, 1)) if abs(d.z) < 0.9 else Vector((1, 0, 0))).cross(d).normalized(); v = d.cross(u)
    return [c + (u * math.cos(t * TAU / n) + v * math.sin(t * TAU / n)) * r for t in range(n)]

def add_hull(bm, pts):
    vs = [bm.verts.new(g2b(q)) for q in pts]
    res = bmesh.ops.convex_hull(bm, input=vs)
    junk = list({g for g in res['geom_interior'] + res['geom_unused'] if isinstance(g, bmesh.types.BMVert) and g.is_valid})
    if junk: bmesh.ops.delete(bm, geom=junk, context='VERTS')

def is_arm(p, rmax=0.085):
    for i in (0, 1):
        d, r, *_ = arm_param(p, i)
        if d > -0.02 and r < rmax: return True
    return False

# Formen klærne legger seg over: kroppen pluss fyllformer
def proxy(body, kind):
    me = body.data.copy(); ob = bpy.data.objects.new('form_' + kind, me); bpy.context.scene.collection.objects.link(ob)
    P0 = [Vector(b2g(v.co)) for v in me.vertices]
    bm = bmesh.new(); bm.from_mesh(me)
    if kind == 'jacket':
        # Hodet trykkes ned i en sylinder rundt halsen (spillet har sitt eget hode); kragen blir et rent rør
        for v in bm.verts:
            p = Vector(b2g(v.co))
            if p.y < 1.62: continue
            w = smooth(1.62, 1.68, p.y) * (1 - smooth(0.085, 0.125, abs(p.x)))
            if w <= 0: continue
            q = Vector((p.x, 0, p.z - (Z0 + 0.012))); r = q.length
            if r > 0.058: q = q * (0.058 / r)
            tgt = Vector((q.x, min(p.y, 1.80), Z0 + 0.012 + q.z))
            v.co = g2b(p.lerp(tgt, w))
        add_hull(bm, ring(Vector((0, 1.56, Z0 + 0.012)), Vector((0, 1, 0)), 0.07) + ring(Vector((0, 1.80, Z0 + 0.012)), Vector((0, 1, 0)), 0.066))
        # Overkroppen: stoffet henger rett fra brystet og skulderbladene ned over magen, korsryggen og hoftene, og videre rett ned
        T = [p for p in P0 if 0.93 <= p.y <= 1.47 and abs(p.x) <= 0.215 and not is_arm(p)]
        low = [p for p in T if p.y < 0.97]
        skirt = [Vector((p.x * 1.06, 0.87, Z0 + (p.z - Z0) * 1.06)) for p in low]
        add_hull(bm, T + skirt)
        # Ermene: løse rør over armen, litt videre ved albuen og en mansjett ytterst
        for i in (0, 1):
            S, Wr = J[f'S{i}'], J[f'W{i}']; d = (Wr - S).normalized()
            add_hull(bm, ring(S + d * 0.1, d, 0.058) + ring(S + d * 0.33, d, 0.053) + ring(S + d * 0.6, d, 0.05))
        grow, shrink = 0.036, 0.011
    else:
        for v in bm.verts:
            p = Vector(b2g(v.co))
            if p.y > 0.3: continue
            i = 0 if p.x > 0 else 1; H, A = J[f'H{i}'], J[f'A{i}']; d = (A - H).normalized()
            t = (p - H).dot(d); c = H + d * t; q = p - c; r = q.length
            w = smooth(0.3, 0.2, p.y)
            if r > 0.05: v.co = g2b(p.lerp(c + q * (0.05 / r), w))
        # Setet og skrittet: buksa henger rett over setefolden, og skrittet sitter noen centimeter under kroppens (romslig skibukse)
        T = [p for p in P0 if 0.84 <= p.y <= 1.22 and abs(p.x) <= 0.2 and not is_arm(p, 0.12)]
        add_hull(bm, T)
        # Leggen: vidt bein fra kneet og ned over skistøvelen
        for i in (0, 1):
            H, A = J[f'H{i}'], J[f'A{i}']; d = (A - H).normalized()
            add_hull(bm, ring(H + d * 0.40, d, 0.064) + ring(H + d * 0.62, d, 0.07) + ring(H + d * 0.97, d, 0.092))
        grow, shrink = 0.032, 0.005
    bm.to_mesh(me); me.update(); bm.free()
    return ob, grow, shrink

def apply_mods(ob, mods):
    bpy.context.view_layer.objects.active = ob
    for o in bpy.context.selected_objects: o.select_set(False)
    ob.select_set(True)
    names = []
    for kind, setup in mods:
        m = ob.modifiers.new(f'm{len(names)}', kind); setup(m); names.append(m.name)
    for nm in names: bpy.ops.object.modifier_apply(modifier=nm)

def keep_largest(ob):
    bm = bmesh.new(); bm.from_mesh(ob.data); bm.verts.ensure_lookup_table()
    seen = set(); comps = []
    for v0 in bm.verts:
        if v0.index in seen: continue
        stack = [v0]; comp = []; seen.add(v0.index)
        while stack:
            v = stack.pop(); comp.append(v)
            for e in v.link_edges:
                w = e.other_vert(v)
                if w.index not in seen: seen.add(w.index); stack.append(w)
        comps.append(comp)
    comps.sort(key=len, reverse=True)
    junk = [v for c in comps[1:] for v in c]
    if junk: bmesh.ops.delete(bm, geom=junk, context='VERTS')
    bm.to_mesh(ob.data); ob.data.update(); bm.free()

def drape(kind, body):
    ob, grow, shrink = proxy(body, kind)
    def d_set(st): return lambda m: (setattr(m, 'strength', st), setattr(m, 'mid_level', 0))
    def vox(m): m.mode = 'VOXEL'; m.voxel_size = 0.01; m.use_smooth_shade = True
    def sm(f, it): return lambda m: (setattr(m, 'factor', f), setattr(m, 'iterations', it))
    def vox2(m): m.mode = 'VOXEL'; m.voxel_size = VOX_FINAL; m.use_smooth_shade = True
    apply_mods(ob, [('DISPLACE', d_set(grow)), ('REMESH', vox), ('SMOOTH', sm(0.5, 4)), ('DISPLACE', d_set(-shrink)), ('SMOOTH', sm(0.5, 6)), ('REMESH', vox2), ('SMOOTH', sm(0.4, 2))])
    ob.name = kind; ob.data.name = kind
    # Kutt bort alt utenfor plagget (uten kant ennå; kantene kommer etter forenklingen)
    bm = bmesh.new(); bm.from_mesh(ob.data)
    if kind == 'jacket':
        open_rim(bm, (0, 0.905, 0), (0, -1, 0), (0, 0, Z0), (0, 1, 0), 0, 0, 0)
        open_rim(bm, (0, 1.75, 0), (0, 1, 0), (0, 0, Z0), (0, 1, 0), 0, 0, 0)
        for i in (0, 1):
            S, Wr = J[f'S{i}'], J[f'W{i}']; d = (Wr - S).normalized()
            open_rim(bm, S + d * 0.59, d, S, d, 0, 0, 0, lambda c, i=i: arm_param(c, i)[1] < 0.16)
    else:
        open_rim(bm, (0, 1.19, 0), (0, 1, 0), (0, 0, Z0), (0, 1, 0), 0, 0, 0)
        for i in (0, 1):
            K, A = J[f'K{i}'], J[f'A{i}']; d = (A - K).normalized()
            open_rim(bm, A + d * 0.02, d, K, d, 0, 0, 0, lambda c, s=(1 if i == 0 else -1): c.x * s > 0)
    bm.to_mesh(ob.data); ob.data.update(); bm.free()
    keep_largest(ob)
    # Buksa under jakka: smalere i linningen, så jakka alltid ligger utenpå
    if kind == 'pants':
        bm = bmesh.new(); bm.from_mesh(ob.data); bm.normal_update()
        for v in bm.verts:
            y = b2g(v.co)[1]; v.co = v.co - v.normal * 0.02 * smooth(0.87, 0.97, y)
        bm.to_mesh(ob.data); ob.data.update(); bm.free()
    print('  ', kind, len(ob.data.vertices), 'hjørner', len(ob.data.polygons), 'flater')
    for o in bpy.context.selected_objects: o.select_set(False)
    return ob

# Hetta ligger på ryggen: hvert punkt flyttes like langt fram/bak som jakkeryggen bak det flyttet seg
def follow_back(hood, jacket):
    tree = bvh_of(jacket)
    for v in hood.data.vertices:
        p = Vector(b2g(v.co)); rx, rz = torso_r(p.y)
        q = max(0.0, 1 - (p.x / rx) ** 2); z_old = Z0 - 0.004 - rz * math.sqrt(q)
        hit = tree.ray_cast(g2b(Vector((p.x, p.y, Z0 - 1.0))), g2b(Vector((0, 0, 1))) - g2b(Vector((0, 0, 0))))
        if hit[0] is None: continue
        z_new = b2g(hit[0])[2]
        v.co = g2b(Vector((p.x, p.y, p.z + (z_new - z_old))))
    hood.data.update()
# ---------- Skyggen: AO bakt inn i fargene ----------
def bake_ao(obs, samples=96):
    sc = bpy.context.scene; sc.cycles.samples = samples
    if sc.world is None: sc.world = bpy.data.worlds.new('w')
    sc.world.light_settings.distance = 0.22
    sc.render.bake.target = 'VERTEX_COLORS'
    for ob in obs:
        if not ob.data.materials:
            m = bpy.data.materials.new(ob.name + '_bake'); ob.data.materials.append(m)
        if not ob.data.color_attributes.get('ao'): ob.data.color_attributes.new('ao', 'FLOAT_COLOR', 'POINT')
        ob.data.color_attributes.active_color = ob.data.color_attributes['ao']
        for p in ob.data.polygons: p.use_smooth = True
    # Stoffet bakes uten detaljene (en glidelås skal ikke gi svarte flekker i stoffet under), detaljene etterpå med alt synlig
    det = [o for o in obs if o.name == 'detail']; cloth = [o for o in obs if o.name != 'detail']
    for grp, hidden in ((cloth, det), (det, [])):
        if not grp: continue
        for o in hidden: o.hide_render = True
        for o in bpy.context.selected_objects: o.select_set(False)
        for ob in grp: ob.select_set(True)
        bpy.context.view_layer.objects.active = grp[0]
        bpy.ops.object.bake(type='AO')
        for o in hidden: o.hide_render = False

# ---------- Forhåndsvisning: fire kanter, enkle farger ----------
def preview(obs, path, colors, res=(360, 560), samples=24, tgt=(0, 0, 1.0), dist=3.6, lens=50):
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = samples; sc.cycles.device = 'CPU'
    sc.render.resolution_x, sc.render.resolution_y = res; sc.render.film_transparent = False
    if sc.world is None: sc.world = bpy.data.worlds.new('w')
    sc.world.use_nodes = True; bg = sc.world.node_tree.nodes.get('Background'); bg.inputs[0].default_value = (0.75, 0.82, 0.9, 1); bg.inputs[1].default_value = 0.9
    for ob, col in zip(obs, colors):
        m = bpy.data.materials.new(ob.name + '_m'); m.use_nodes = True
        bs = m.node_tree.nodes.get('Principled BSDF'); bs.inputs['Base Color'].default_value = (*col, 1); bs.inputs['Roughness'].default_value = 0.6
        if ob.data.color_attributes.get('ao'):
            ca = m.node_tree.nodes.new('ShaderNodeVertexColor'); ca.layer_name = 'ao'; mix = m.node_tree.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.blend_type = 'MULTIPLY'
            mix.inputs[0].default_value = 1.0; mix.inputs[6].default_value = (*col, 1)
            m.node_tree.links.new(ca.outputs['Color'], mix.inputs[7]); m.node_tree.links.new(mix.outputs[2], bs.inputs['Base Color'])
        ob.data.materials.clear(); ob.data.materials.append(m)
        for p in ob.data.polygons: p.use_smooth = True
    if 'sun' not in bpy.data.objects:
        sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); sc.collection.objects.link(sun); sun.data.energy = 3.5
        sun.rotation_euler = (math.radians(50), 0, math.radians(30))
    cam = bpy.data.objects.get('cam') or bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
    if cam.name not in sc.collection.objects: sc.collection.objects.link(cam)
    cam.data.lens = lens; sc.camera = cam
    files = []
    for k, ang in enumerate([0, 90, 180, 35]):
        a = math.radians(ang); T = Vector(tgt)
        cam.location = T + Vector((math.sin(a) * dist, -math.cos(a) * dist, 0.04 * dist))
        cam.rotation_euler = (math.radians(88), 0, a)
        f = f'{path}-{k}.png'; sc.render.filepath = f; bpy.ops.render.render(write_still=True); files.append(f)
    return files


# ---------- Skriv modellen til spillet ----------
def export(obs, path, corr=None):
    verts, index, keymap = [], [], {}
    groups = {0: [], 1: [], 2: [], 4: []}
    stats = {}
    for layer, ob in obs.items():
        me = ob.data
        bm = bmesh.new(); bm.from_mesh(me); bm.normal_update()
        ao_l = me.color_attributes.get('ao')
        aovals = [ao_l.data[i].color[0] for i in range(len(me.vertices))] if ao_l else [1.0] * len(me.vertices)
        dark = bm.verts.layers.float.get('dark'); rim = bm.faces.layers.int.get('rim'); matl = bm.faces.layers.int.get('mat'); ll = bm.faces.layers.string.get('layer')
        bm.verts.ensure_lookup_table()
        for f in bm.faces:
            fl = f[ll].decode() if ll and f[ll] else layer
            c = Vector(b2g(f.calc_center_median()))
            part = part_of('jacket' if fl == 'jdetail' else 'pants' if fl == 'pdetail' else fl, c)
            if fl == 'jacket' and part in (SLV0, SLV1) and arm_param(c, part - SLV0)[0] > 0.53: mat = 1
            elif fl == 'jacket': mat = 1 if rim and f[rim] in (2, 3) else 0
            elif fl in ('pants', 'pdetail'): mat = 2
            elif fl == 'buff': mat = 4
            elif fl in ('jdetail',): mat = f[matl] if matl else 0
            else: mat = 0
            # Teksturkoordinatene for hele flaten fra samme del; flater over sømmen (vinkel 0) får +1 runde på de små
            cs = []
            for v in f.verts:
                p = Vector(b2g(v.co)); u, vv = uv_of(part, p); cs.append([v, p, u, vv])
            span = uv_span(part)
            us = [q[2] for q in cs]
            if max(us) - min(us) > span * 0.5:
                for q in cs:
                    if q[2] < span * 0.5 + (0.625 if part in (SLV0, SLV1) else 0): q[2] += span
            ids = []
            for v, p, u, vv in cs:
                key = (layer, v.index, round(u, 4), round(vv, 4))
                if key not in keymap:
                    wl = 'jacket' if fl == 'jdetail' else 'pants' if fl == 'pdetail' else fl
                    W = weights(wl, p)
                    ao = aovals[v.index]; dk = v[dark] if dark else 1.0
                    if dark and dk == 0: dk = 1.0
                    col = clamp(0.3 + 0.7 * ao, 0.3, 1.0) * dk
                    if rim and f[rim]: col *= 0.8
                    n = Vector(b2g(v.normal)).normalized()
                    keymap[key] = len(verts)
                    dl = corr[layer][v.index] if corr and layer in corr else None
                    verts.append((p, n, (u, vv), col, loose_of(wl, p, part), W, dl))
                ids.append(keymap[key])
            for k in range(1, len(ids) - 1): groups[mat].append((ids[0], ids[k], ids[k + 1]))
        bm.free()
        stats[layer] = len(ob.data.vertices)
    order = [0, 1, 2, 4]; gl = []; start = 0
    for m in order:
        tris = groups[m]
        for t in tris: index.extend(t)
        if tris: gl.append([start, len(tris) * 3, m]); start += len(tris) * 3
    n = len(verts)
    def pad(b): return b + b'\x00' * ((4 - len(b) % 4) % 4)
    pos = b''.join(struct.pack('<3f', *v[0]) for v in verts)
    nor = pad(b''.join(struct.pack('<3b', *[int(round(clamp(c, -1, 1) * 127)) for c in v[1]]) for v in verts))
    uv = pad(b''.join(struct.pack('<2H', *[int(round(clamp((c + 0.1) / 1.3, 0, 1) * 65535)) for c in v[2]]) for v in verts))
    col = pad(bytes(int(round(clamp(v[3], 0, 1) * 255)) for v in verts))
    lo = pad(bytes(int(round(clamp(v[4], 0, 1) * 255)) for v in verts))
    si, sw = bytearray(), bytearray()
    for v in verts:
        W = v[5] + [(0, 0.0)] * (4 - len(v[5]))
        q = [int(round(x * 255)) for _, x in W]; q[0] += 255 - sum(q)
        si += bytes(b for b, _ in W); sw += bytes(q)
    idx = pad(struct.pack(f'<{len(index)}H', *index)) if n < 65536 else pad(struct.pack(f'<{len(index)}I', *index))
    blob = pos + nor + uv + col + lo + bytes(si) + bytes(sw) + idx
    nm = len(TARGETS) if corr else 0
    if nm:
        # Morf-målene: forskyvning i hvilestilling, int16 i 0,1 mm, ett mål etter det andre
        mb = bytearray()
        for t in range(nm):
            for v in verts:
                d = v[6][t] if v[6] else Vector()
                mb += struct.pack('<3h', *[int(round(clamp(c * 10000, -32767, 32767))) for c in d])
            while len(mb) % 4: mb += b'\x00'
        blob += bytes(mb)
    rest = {k: [round(c, 5) for c in v] for k, v in J.items()}
    meta = {'v': 1, 'n': n, 'm': len(index), 'i32': n >= 65536, 'groups': gl, 'rest': rest, 'uvs': [-0.1, 1.3],
            'morph': [{'kind': k, 'i': i, 'deg': round(math.degrees(a), 1)} for k, i, a in TARGETS] if nm else []}
    js = ('/* ================= Den nye skiløperkroppen (laget i Blender) ================= */\n'
          '// Generert av tools/skier/build_skier.py. Ikke rediger for hånd: endre skriptet og kjør det på nytt.\n'
          '// Innhold (base64, lille-endian): posisjon f32×3, normal i8×3, uv u16×2, farge u8, løshet u8, ledd u8×4, vekt u8×4, indekser u16.\n'
          f'const SKIER_MESH = {json.dumps(meta)};\nSKIER_MESH.b64 = \'{base64.b64encode(blob).decode()}\';\n')
    open(path, 'w', encoding='utf-8', newline='\n').write(js)
    return n, len(index) // 3, len(js), stats


# ---------- Korrigerende shape keys (pose-space correctives) ----------
# Spillet bøyer kroppen med vanlig lineær skinning (LBS), som klemmer leddene. Her rigges kroppen i Blender med nøyaktig de
# samme leddene og hvilestillingen som spillet (body.js: meshBindInverses), med Preserve Volume (dual quaternion) og Corrective
# Smooth. For hver korrigering stilles ett ledd i en ekstrem vinkel, og forskjellen mellom den riktige formen fra Blender og det
# LBS gir, regnes tilbake til hvilestillingen. Spillet legger på korrigeringen etter leddvinkelen (morph targets).
G2B = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))
BONES = ['pelvis', 'chest', 'thigh0', 'shin0', 'thigh1', 'shin1', 'upper0', 'fore0', 'upper1', 'fore1', 'knee0', 'knee1', 'elbow0', 'elbow1', 'head']
EX, UP, ZF = Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1))
def frame(o, X, Y, sz=1.0):
    Z = X.cross(Y).normalized() * sz
    return Matrix(((X.x, Y.x, Z.x, o.x), (X.y, Y.y, Z.y, o.y), (X.z, Y.z, Z.z, o.z), (0, 0, 0, 1)))
# Samme regler som limbBones i body.js: Y langs lemmet, X fra bøyeplanet når leddet er bøyd, ellers Y × fram
def limb_bones(A, B, Cc, sign, fwd):
    Y = (B - A).normalized(); D = Cc - B; N = (B - A).cross(D); nl = N.length
    X = Y.cross(fwd); X = X.normalized() if X.length > 1e-6 else Vector((1, 0, 0))
    if nl > 1e-5: X = X.lerp(N * (sign / nl), smooth(0.004, 0.02, nl))
    X1 = X.copy(); X = (X - Y * X.dot(Y)).normalized()
    Y1 = D.normalized(); X1 = (X1 - Y1 * X1.dot(Y1)).normalized()
    return frame(A, X, Y), frame(B, X1, Y1)
def helper(M0, M1, at):
    q0, q1 = M0.to_quaternion(), M1.to_quaternion(); y0 = M0.col[1].to_3d().normalized(); y1 = M1.col[1].to_3d().normalized()
    ch = math.sqrt(clamp((1 + y0.dot(y1)) / 2, 0.2, 1)); sz = lerp(1, 1 / ch, 0.72)
    return Matrix.Translation(at) @ q0.slerp(q1, 0.5).to_matrix().to_4x4() @ Matrix.Diagonal((1, 1, sz, 1))
def rest_frames():
    F = {'pelvis': frame(J['P'], EX, UP), 'chest': frame(J['C'], EX, UP), 'head': frame(J['Hd'], EX, UP)}
    for i in (0, 1):
        for a, b, c, k0, k1, kh in ((f'H{i}', f'K{i}', f'A{i}', f'thigh{i}', f'shin{i}', f'knee{i}'), (f'S{i}', f'E{i}', f'W{i}', f'upper{i}', f'fore{i}', f'elbow{i}')):
            Y0 = (J[b] - J[a]).normalized(); X0 = Y0.cross(ZF); X0 = (X0 - Y0 * X0.dot(Y0)).normalized()
            Y1 = (J[c] - J[b]).normalized(); X1 = (X0 - Y1 * X0.dot(Y1)).normalized()
            F[k0] = frame(J[a], X0, Y0); F[k1] = frame(J[b], X1, Y1)
            q0, q1 = F[k0].to_quaternion(), F[k1].to_quaternion(); F[kh] = Matrix.Translation(J[b]) @ q0.slerp(q1, 0.5).to_matrix().to_4x4()
    return F
def rot_toward(v, toward, ang):
    t = (toward - v * toward.dot(v)).normalized(); return (v * math.cos(ang) + t * math.sin(ang)).normalized()
# Stillingen for en korrigering: alle ledd i hvilestilling unntatt ett
def pose_for(kind, i, ang):
    F = dict(REST_F); s = 1 if i == 0 else -1
    if kind in ('knee', 'hip'):
        H, K, A = J[f'H{i}'], J[f'K{i}'], J[f'A{i}']
        if kind == 'knee': A2 = K + rot_toward((A - K).normalized(), -ZF, ang) * 0.45; H2, K2 = H, K
        else:
            yt = rot_toward((K - H).normalized(), ZF, ang); H2 = H; K2 = H + yt * 0.46
            A2 = K2 + rot_toward((A - K).normalized(), ZF, ang) * 0.45
        M0, M1 = limb_bones(H2, K2, A2, -1, ZF); F[f'thigh{i}'], F[f'shin{i}'] = M0, M1; F[f'knee{i}'] = helper(M0, M1, K2)
    else:
        S, E, Wr = J[f'S{i}'], J[f'E{i}'], J[f'W{i}']
        if kind == 'elbow': W2 = E + rot_toward((Wr - E).normalized(), ZF, ang) * 0.3; S2, E2 = S, E
        else:
            # Armen ned langs siden: fra 40° ut til ang (vinkel fra loddrett) i frontplanet
            y = Vector((s * math.sin(ang), -math.cos(ang), 0)); S2 = S; E2 = S + y * 0.3; W2 = E2 + y * 0.3
        M0, M1 = limb_bones(S2, E2, W2, 1, ZF); F[f'upper{i}'], F[f'fore{i}'] = M0, M1; F[f'elbow{i}'] = helper(M0, M1, E2)
    return F
# Hvor korrigeringen får virke (og hvor Corrective Smooth glatter): rundt leddet
def region(kind, i, layer, p):
    s = 1 if i == 0 else -1
    if kind == 'knee':
        if layer not in ('pants',): return 0.0
        d, r, *_ = leg_param(p, i); return bell(d - 0.46, 0.24) * smooth(-0.04, 0.04, p.x * s)
    if kind == 'hip':
        if layer not in ('pants', 'jacket'): return 0.0
        d, r, *_ = leg_param(p, i); side = smooth(-0.06, 0.06, p.x * s)
        return bell(d - 0.02, 0.3) * side * (1 if layer == 'pants' else smooth(1.2, 1.02, p.y))
    if kind == 'elbow':
        if layer != 'jacket': return 0.0
        d, r, *_ = arm_param(p, i); return bell(d - 0.3, 0.17) * (1 - smooth(0.14, 0.2, r))
    if kind == 'arm':
        if layer != 'jacket': return 0.0
        d, r, *_ = arm_param(p, i); side = smooth(0.06, 0.14, p.x * s)
        return max(bell(d - 0.02, 0.2) * (1 - smooth(0.15, 0.22, r)), side * bell(p.y - 1.5, 0.16)) * side
    return 0.0
TARGETS = [('knee', 0, math.radians(120)), ('knee', 1, math.radians(120)), ('hip', 0, math.radians(100)), ('hip', 1, math.radians(100)),
           ('elbow', 0, math.radians(115)), ('elbow', 1, math.radians(115)), ('arm', 0, math.radians(6)), ('arm', 1, math.radians(6))]
REST_F = None
# Største flytting per korrigering (m)
CLAMP = {'knee': 0.035, 'hip': 0.035, 'elbow': 0.025, 'arm': 0.03}
def correctives(obs):
    global REST_F
    REST_F = rest_frames(); RINV = {b: m.inverted() for b, m in REST_F.items()}
    # Riggen i Blender: ett bein per ledd, i samme hvilestilling som spillet
    arm_d = bpy.data.armatures.new('rig'); rig = bpy.data.objects.new('rig', arm_d); bpy.context.scene.collection.objects.link(rig)
    bpy.context.view_layer.objects.active = rig
    for o in bpy.context.selected_objects: o.select_set(False)
    rig.select_set(True); bpy.ops.object.mode_set(mode='EDIT')
    for b in BONES:
        eb = arm_d.edit_bones.new(b); eb.head = (0, 0, 0); eb.tail = (0, 0.1, 0); eb.matrix = G2B @ REST_F[b]; eb.use_deform = True
    bpy.ops.object.mode_set(mode='OBJECT')
    cloth = {k: obs[k] for k in ('jacket', 'pants', 'buff', 'hood')}
    W = {}
    for layer, ob in cloth.items():
        groups = {b: ob.vertex_groups.new(name=b) for b in BONES}
        mask = ob.vertex_groups.new(name='cs_mask')
        W[layer] = []
        for v in ob.data.vertices:
            p = Vector(b2g(v.co)); w = weights(layer, p); W[layer].append(w)
            for bi, x in w: groups[BONES[bi]].add([v.index], x, 'REPLACE')
        am = ob.modifiers.new('arm', 'ARMATURE'); am.object = rig; am.use_deform_preserve_volume = True; am.use_vertex_groups = True
        cs = ob.modifiers.new('cs', 'CORRECTIVE_SMOOTH'); cs.factor = 0.5; cs.iterations = 8; cs.scale = 1.0; cs.smooth_type = 'LENGTH_WEIGHTED'; cs.rest_source = 'ORCO'; cs.vertex_group = 'cs_mask'
    out = {layer: [[Vector() for _ in range(len(TARGETS))] for _ in ob.data.vertices] for layer, ob in cloth.items()}
    for t, (kind, i, ang) in enumerate(TARGETS):
        PF = pose_for(kind, i, ang)
        SK = {b: PF[b] @ RINV[b] for b in BONES}
        for b in BONES: rig.pose.bones[b].matrix = G2B @ PF[b]
        for layer, ob in cloth.items():
            mk = ob.vertex_groups['cs_mask']
            for v in ob.data.vertices: mk.add([v.index], region(kind, i, layer, Vector(b2g(v.co))), 'REPLACE')
        bpy.context.view_layer.update()
        dg = bpy.context.evaluated_depsgraph_get()
        for layer, ob in cloth.items():
            ev = ob.evaluated_get(dg); me = ev.to_mesh()
            rigid = []
            for v in ob.data.vertices:
                if DEBUG and max(x for _, x in W[layer][v.index]) > 0.999:
                    p = Vector(b2g(v.co)); bi = W[layer][v.index][0][0]
                    rigid.append(((SK[BONES[bi]] @ p) - Vector(b2g(ev.evaluated_get(dg).data.vertices[v.index].co) if False else me.vertices[v.index].co and b2g(me.vertices[v.index].co))).length)
                m = region(kind, i, layer, Vector(b2g(v.co)))
                if m <= 1e-3: continue
                p = Vector(b2g(v.co)); tgt = Vector(b2g(me.vertices[v.index].co))
                lbs = Vector(); R = Matrix(((0, 0, 0), (0, 0, 0), (0, 0, 0)))
                for bi, x in W[layer][v.index]:
                    Mb = SK[BONES[bi]]; lbs += (Mb @ p) * x; R = R + Mb.to_3x3() * x
                try: d = R.inverted() @ (tgt - lbs)
                except ValueError: continue
                out[layer][v.index][t] = d * m
            # Glatt ut korrigeringen langs flaten (ingen enkeltpunkter som stikker ut), og hold den liten: en korrigering skal
            # fylle ut et ledd, ikke flytte stoff. Dette tar bort flakene der Corrective Smooth drar enkeltpunkter langt.
            nb = [[] for _ in ob.data.vertices]
            for e in ob.data.edges: a, b = e.vertices; nb[a].append(b); nb[b].append(a)
            col = [out[layer][k][t] for k in range(len(nb))]
            for _ in range(6):
                col = [(col[k] * 0.5 + sum((col[j] for j in nb[k]), Vector()) * (0.5 / len(nb[k]))) if nb[k] and col[k].length + sum(col[j].length for j in nb[k]) > 0 else col[k] for k in range(len(nb))]
            lim = CLAMP.get(kind, 0.04)
            for k in range(len(nb)):
                d = col[k]
                if d.length > lim: d = d.normalized() * lim
                out[layer][k][t] = d
            ls = sorted(out[layer][k][t].length for k in range(len(nb)))
            print('   ', layer, kind, i, 'p99', round(ls[int(len(ls) * 0.99)], 4), 'maks', round(ls[-1], 4))
            if DEBUG and rigid: rigid.sort(); print('   ', layer, 'stive punkter (ett ledd): avvik median', round(rigid[len(rigid)//2], 4), 'maks', round(rigid[-1], 4), 'm')
            ev.to_mesh_clear()
        print('korrigering', kind, i, round(math.degrees(ang)), 'største', round(max((out[l][k][t].length for l in out for k in range(len(out[l]))), default=0), 3), 'm')
    # Tilbake til hvilestilling, og fjern modifierne (eksporten leser formen i hvilestilling)
    for b in BONES: rig.pose.bones[b].matrix = G2B @ REST_F[b]
    for ob in cloth.values():
        for m in list(ob.modifiers): ob.modifiers.remove(m)
    # Detaljene (glidelås, lommer, sømmer) følger nærmeste punkt på stoffet under
    from mathutils.kdtree import KDTree
    kd = {}
    for layer in ('jacket', 'pants'):
        me = cloth[layer].data; t_ = KDTree(len(me.vertices))
        for v in me.vertices: t_.insert(v.co, v.index)
        t_.balance(); kd[layer] = t_
    det = obs['detail']; bm = bmesh.new(); bm.from_mesh(det.data); ll = bm.faces.layers.string.get('layer')
    vl = {}
    for f in bm.faces:
        for v in f.verts: vl[v.index] = 'pants' if f[ll].decode() == 'pdetail' else 'jacket'
    out['detail'] = []
    for v in det.data.vertices:
        L = vl.get(v.index, 'jacket'); co, idx, dist = kd[L].find(v.co); out['detail'].append(list(out[L][idx]))
    bm.free()
    return out

if __name__ == '__main__':
    t0 = __import__('time').time()
    obs = build()
    bake_ao(list(obs.values()), samples=64 if PREVIEW else 128)
    corr = None if '--nocorr' in sys.argv else correctives(obs)
    n, tris, size, stats = export(obs, OUT_JS, corr)
    print('hjørner', n, 'trekanter', tris, 'fil', round(size / 1024), 'kB', stats, 'tid', round(__import__('time').time() - t0, 1), 's')
    if PREVIEW:
        extra = [BODY_OB] if BODY_OB else []
        if os.environ.get('PV_NODET'): obs['detail'].hide_render = True
        fs = preview([obs['jacket'], obs['pants'], obs['buff'], obs['hood'], obs['detail']] + extra, os.path.join(OUT_IMG, 'prev'), [(0.05, 0.55, 0.6), (0.06, 0.1, 0.25), (0.1, 0.12, 0.15), (0.05, 0.5, 0.55), (0.05, 0.45, 0.5), (0.8, 0.1, 0.1)], res=(640, 1000), samples=32, tgt=tuple(float(x) for x in os.environ.get('PV_TGT', '0,0,1.15').split(',')), dist=float(os.environ.get('PV_DIST', '3.0')))
        print('bilder', fs)
