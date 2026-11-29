# Bygger hjelmen og brillene i Blender og skriver dem til game/js/skierhead.js.
#   /home/user/blender/venv/bin/python tools/skier/build_head.py [--preview]
# Hodet er stivt (følger hodeleddet), så det er bare faste former: hjelmskallet med tykk kant og nedfelte luftespalter,
# justeringshjulet bak, brillerammen med skum, glasset og stroppen rundt hjelmen. Koordinater: hodets (x, y opp, z fram),
# samme som buildHead i body.js. Skyggen er bakt inn i fargene. Hver del har sitt materiale (helm, goggle, dark, band).
import bpy, bmesh, math, sys, os, struct, base64, json
from mathutils import Vector
from mathutils.bvhtree import BVHTree
sys.path.insert(0, os.path.dirname(__file__))
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT_JS = os.path.join(ROOT, 'game', 'js', 'skierhead.js')
PREVIEW = '--preview' in sys.argv
def g2b(p): return Vector((p[0], -p[2], p[1]))
def b2g(v): return (v.x, v.z, -v.y)
def smooth(a, b, x): t = min(1.0, max(0.0, (x - a) / (b - a))); return t * t * (3 - 2 * t)
def lerp(a, b, t): return a + (b - a) * t
TAU = math.pi * 2

def new_obj(name, bm):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob)
    for p in me.polygons: p.use_smooth = True
    return ob
def apply_mods(ob):
    bpy.context.view_layer.objects.active = ob
    for o in bpy.context.selected_objects: o.select_set(False)
    ob.select_set(True)
    for m in list(ob.modifiers): bpy.ops.object.modifier_apply(modifier=m.name)

# Hjelmkanten: høyde (y) rundt hodet etter vinkelen (0 = rett fram)
def helm_cut(a):
    c = math.cos(a)
    return lerp(-0.074, 0.004, smooth(0.32, 0.82, c)) - 0.006 * smooth(-0.2, -0.9, c)

def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    R = 0.124
    # Skallet: kule (litt lengre enn bred), kuttet langs kanten, med 1,1 cm tykkelse
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=40, v_segments=24, radius=R)
    for v in bm.verts: g = b2g(v.co); v.co = g2b((g[0] * 1.0, g[1] * 0.97, g[2] * 1.1))
    kill = []
    for f in bm.faces:
        g = b2g(f.calc_center_median()); a = math.atan2(g[0], g[2])
        if g[1] < helm_cut(a): kill.append(f)
    bmesh.ops.delete(bm, geom=kill, context='FACES')
    # Rett kant: punktene nederst legges på kuttlinja
    for e in bm.edges:
        if e.is_boundary:
            for v in e.verts:
                g = b2g(v.co); a = math.atan2(g[0], g[2]); v.co = g2b((g[0], helm_cut(a), g[2]))
    helm = new_obj('helm', bm)
    so = helm.modifiers.new('so', 'SOLIDIFY'); so.thickness = 0.011; so.offset = -1; so.use_rim = True; so.use_even_offset = True
    apply_mods(helm)
    # Luftespaltene og detaljene: mørke, nedfelte striper på toppen, og justeringshjulet bak
    tree = BVHTree.FromObject(helm, bpy.context.evaluated_depsgraph_get())
    bm = bmesh.new(); dk = bm.verts.layers.float.new('dark')
    def on(p):
        o = g2b(p) * 1.6; d = -o.normalized(); hit = tree.ray_cast(o, d, 1.0)
        return (hit[0], hit[1]) if hit[0] else (g2b(p), g2b(p).normalized())
    def strip(pts, w, sink, dark):
        S = [on(p) for p in pts]; prev = None
        for k, (q, n) in enumerate(S):
            t = (S[min(k + 1, len(S) - 1)][0] - S[max(k - 1, 0)][0]).normalized(); s = t.cross(n).normalized() * (w / 2)
            a = bm.verts.new(q + n * sink + s); b = bm.verts.new(q + n * sink - s); a[dk] = b[dk] = dark
            if prev:
                f = bm.faces.new((prev[0], prev[1], b, a)); f.normal_update()
                if f.normal.dot(n) < 0: f.normal_flip()
            prev = (a, b)
    for x in (-0.072, -0.036, 0.0, 0.036, 0.072):
        L = 0.055 if abs(x) > 0.05 else 0.075
        strip([(x * (1 - 0.15 * t * t), 0.2, lerp(0.07, 0.07 - L * 1.6, t)) for t in [k / 10 for k in range(11)]], 0.011, 0.0012, 0.18)
    hdr = bm  # justeringshjulet: en liten skive bak, under kanten av skallet
    q, n = on((0, -0.035, -0.2))
    c = bmesh.ops.create_circle(bm, cap_ends=True, segments=16, radius=0.018)
    for v in c['verts']:
        loc = v.co.copy(); up = Vector((0, 0, 1)); rot = up.rotation_difference(n); v.co = q + n * 0.004 + rot @ loc; v[dk] = 0.25
    for f in bm.faces:
        f.normal_update()
    det = new_obj('helmdet', bm)
    # Brillene: ramme (skum og plast) som et buet bånd foran, glasset litt foran rammen, og stroppen rundt hjelmen
    # Et buet bånd rundt hodet: høyden oppe og nede kan variere med vinkelen (y0(a), y1(a)), og det kan bule utover på midten
    def band(name, r, y0, y1, a0, a1, segs, bulge=0.0, zscale=1.1, rows_n=4, vbulge=0.0):
        bm = bmesh.new(); rows = []
        f0 = y0 if callable(y0) else (lambda a, v=y0: v); f1 = y1 if callable(y1) else (lambda a, v=y1: v)
        for k in range(segs + 1):
            a = lerp(a0, a1, k / segs); row = []
            for j in range(rows_n + 1):
                t = j / rows_n; y = lerp(f0(a), f1(a), t)
                rr = r + bulge * math.sin(math.pi * k / segs) + vbulge * math.sin(math.pi * t)
                row.append(bm.verts.new(g2b((math.sin(a) * rr, y, math.cos(a) * rr * zscale))))
            rows.append(row)
        for k in range(segs):
            for j in range(rows_n):
                f = bm.faces.new((rows[k][j], rows[k + 1][j], rows[k + 1][j + 1], rows[k][j + 1])); f.normal_update()
                mid = f.calc_center_median(); out = Vector((mid.x, mid.y, 0)).normalized()
                if f.normal.dot(out) < 0: f.normal_flip()
        return new_obj(name, bm)
    # Brilleformen: rett topp som buer litt ned mot sidene, og bunnen med et hakk for nesa midt på
    top = lambda a: 0.008 - 0.006 * (1 - math.cos(a))
    bot = lambda a: -0.052 + 0.016 * math.exp(-(a / 0.22) ** 2) + 0.01 * (1 - math.cos(a))
    frame = band('frame', 0.1215, lambda a: bot(a) - 0.004, lambda a: top(a) + 0.004, -1.2, 1.2, 30, 0.004)
    so = frame.modifiers.new('so', 'SOLIDIFY'); so.thickness = 0.016; so.offset = 1; so.use_rim = True; apply_mods(frame)
    lens = band('lens', 0.1385, lambda a: bot(a) + 0.003, lambda a: top(a) - 0.002, -1.08, 1.08, 30, 0.006, vbulge=0.004)
    strap = band('strap', 0.1255, -0.034, 0.0, 1.15, TAU - 1.15, 30, 0.0, rows_n=1)
    so = strap.modifiers.new('so', 'SOLIDIFY'); so.thickness = 0.003; so.offset = 1; so.use_rim = True; apply_mods(strap)
    return {'helm': helm, 'helmdet': det, 'frame': frame, 'lens': lens, 'strap': strap}

def bake(obs):
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 96
    if sc.world is None: sc.world = bpy.data.worlds.new('w')
    sc.world.light_settings.distance = 0.06; sc.render.bake.target = 'VERTEX_COLORS'
    for ob in obs:
        if not ob.data.materials: ob.data.materials.append(bpy.data.materials.new(ob.name + '_b'))
        ob.data.color_attributes.new('ao', 'FLOAT_COLOR', 'POINT'); ob.data.color_attributes.active_color = ob.data.color_attributes['ao']
    for o in bpy.context.selected_objects: o.select_set(False)
    for ob in obs: ob.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]; bpy.ops.object.bake(type='AO')

def export(obs):
    MAT = {'helm': 'helm', 'helmdet': 'dark', 'frame': 'dark', 'lens': 'goggle', 'strap': 'band'}
    parts = []
    for name, ob in obs.items():
        me = ob.data; bm = bmesh.new(); bm.from_mesh(me); bm.normal_update(); bm.verts.ensure_lookup_table()
        ao = me.color_attributes.get('ao'); dk = bm.verts.layers.float.get('dark')
        pos, nor, col, idx = [], [], [], []
        for v in bm.verts:
            pos.append(b2g(v.co)); nor.append(b2g(v.normal))
            a = ao.data[v.index].color[0] if ao else 1.0; d = v[dk] if dk and v[dk] > 0 else 1.0
            col.append(min(1.0, max(0.25, 0.35 + 0.65 * a)) * d)
        for f in bm.faces:
            ids = [v.index for v in f.verts]
            for k in range(1, len(ids) - 1): idx.extend((ids[0], ids[k], ids[k + 1]))
        bm.free()
        def pad(b): return b + b'\x00' * ((4 - len(b) % 4) % 4)
        n = len(pos)
        blob = b''.join(struct.pack('<3f', *p) for p in pos) + pad(b''.join(struct.pack('<3b', *[int(round(max(-1, min(1, c)) * 127)) for c in q]) for q in nor)) \
            + pad(bytes(int(round(c * 255)) for c in col)) + pad(struct.pack(f'<{len(idx)}H', *idx))
        parts.append({'name': name, 'mat': MAT[name], 'n': n, 'm': len(idx), 'b64': base64.b64encode(blob).decode()})
    js = ('/* ================= Hjelmen og brillene (laget i Blender) ================= */\n'
          '// Generert av tools/skier/build_head.py. Ikke rediger for hånd. Hver del: posisjon f32×3, normal i8×3, farge u8, indekser u16.\n'
          f'const SKIER_HEAD = {json.dumps(parts)};\n')
    open(OUT_JS, 'w').write(js); return sum(p['n'] for p in parts), len(js)

if __name__ == '__main__':
    obs = build(); bake(list(obs.values())); n, size = export(obs)
    print('hjørner', n, 'fil', round(size / 1024), 'kB')
    if PREVIEW:
        from build_skier import preview
        cols = {'helm': (0.06, 0.07, 0.08), 'helmdet': (0.02, 0.02, 0.02), 'frame': (0.03, 0.03, 0.03), 'lens': (0.9, 0.6, 0.1), 'strap': (0.6, 0.05, 0.1)}
        sc = bpy.context.scene
        fs = preview(list(obs.values()), os.path.join(ROOT, 'tools', 'skier', 'head'), [cols[k] for k in obs], res=(300, 300), tgt=(0, 0, 0), dist=0.62, lens=50)
        print('bilder', fs)
