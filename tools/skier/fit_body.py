# MPFB-kroppen i spillets hvilestilling (krever tillegget MPFB 2 i Blender):
#   blender -b --python tools/skier/fit_body.py -- tools/skier/body.blend [skulder-y, standard 1.61]
# Kroppen lages med MPFB (MakeHuman), skaleres så beina er like lange som spillets, og hvert ledd dreies (lineær
# blanding med MPFBs egne vekter for game_engine-skjelettet) så hofter, knær, ankler, skuldre, albuer og håndledd ligger
# der spillets skjelett har dem i A-stilling.
import bpy, sys, json, math, importlib
import addon_utils
from mathutils import Vector, Matrix
argv = sys.argv[sys.argv.index('--') + 1:]
OUT = argv[0]; SY = float(argv[1]) if len(argv) > 1 else 1.61
mod = next(m.__name__ for m in addon_utils.modules() if m.__name__.endswith('mpfb'))
bpy.ops.wm.read_factory_settings(use_empty=True)
addon_utils.enable(mod)
HS = importlib.import_module(mod + '.services.humanservice').HumanService
TS = importlib.import_module(mod + '.services.targetservice').TargetService
md = TS.get_default_macro_info_dict()
md.update({'gender': 1.0, 'age': 0.45, 'muscle': 0.68, 'weight': 0.52, 'height': 0.6, 'proportions': 0.8})
md['race'] = {'asian': 0.15, 'caucasian': 0.75, 'african': 0.1}
body = HS.create_human(macro_detail_dict=md)
rig = HS.add_builtin_rig(body, 'game_engine')
# Spillets skjelett (spillets koordinater x, y opp, z fram) -> Blender (x, -z, y)
def g2b(p): return Vector((p[0], -p[2], p[1]))
Z0 = -0.03; ARM = math.radians(40)
J = {}
for i, s in ((0, 1), (1, -1)):
    H = Vector((s * 0.1, 1.07, Z0)); A = Vector((s * 0.15, 0.16, Z0))
    K = H + (A - H).normalized() * 0.46; A = K + (A - K).normalized() * 0.45
    S = Vector((s * 0.21, SY, Z0)); d = Vector((s * math.sin(ARM), -math.cos(ARM), 0)); E = S + d * 0.3; W = E + d * 0.3
    for k, v in (('H', H), ('K', K), ('A', A), ('S', S), ('E', E), ('W', W)): J[k + str(i)] = g2b(v)
B = {b.name: (b.head_local.copy(), b.tail_local.copy()) for b in rig.data.bones}
# 1) Skala og flytting: beinlengden (hofte til ankel) og hoftene på plass
legM = sum((B['thigh_' + s][0] - B['foot_' + s][0]).length for s in 'lr') / 2
legG = (J['H0'] - J['A0']).length
sc = legG / legM
hipM = (B['thigh_l'][0] + B['thigh_r'][0]) / 2 * sc; hipG = (J['H0'] + J['H1']) / 2
off = hipG - hipM
G0 = Matrix.Translation(off) @ Matrix.Diagonal((sc, sc, sc, 1))
P = {n: (G0 @ h, G0 @ t) for n, (h, t) in B.items()}
print('skala', round(sc, 4), 'flytt', tuple(round(c, 3) for c in off))
for n in ('thigh_l', 'calf_l', 'foot_l', 'upperarm_l', 'lowerarm_l', 'hand_l', 'neck_01', 'head', 'clavicle_l'):
    print('  ', n, tuple(round(c, 3) for c in P[n][0]))
def rot_to(a, b): return a.normalized().rotation_difference(b.normalized()).to_matrix().to_4x4()
def about(p, R, q): return Matrix.Translation(q) @ R @ Matrix.Translation(-p)
M = {n: G0 for n in P}
for s, i in (('l', 0), ('r', 1)):
    # Beina: låret fra hofta mot kneet, leggen fra kneet mot ankelen
    Rt = rot_to(P['calf_' + s][0] - P['thigh_' + s][0], J['K' + str(i)] - J['H' + str(i)])
    M['thigh_' + s] = about(P['thigh_' + s][0], Rt, J['H' + str(i)]) @ G0
    Rc = rot_to(P['foot_' + s][0] - P['calf_' + s][0], J['A' + str(i)] - J['K' + str(i)])
    Mc = about(P['calf_' + s][0], Rc, J['K' + str(i)]) @ G0
    for n in ('calf_', 'foot_', 'ball_'): M[n + s] = Mc
    # Armene: overarmen fra skulderen mot albuen, underarmen rett ut langs samme linje (hånda følger)
    Ru = rot_to(P['lowerarm_' + s][0] - P['upperarm_' + s][0], J['E' + str(i)] - J['S' + str(i)])
    M['upperarm_' + s] = about(P['upperarm_' + s][0], Ru, J['S' + str(i)]) @ G0
    Rl = rot_to(P['hand_' + s][0] - P['lowerarm_' + s][0], J['W' + str(i)] - J['E' + str(i)])
    Eo = P['lowerarm_' + s][0]; En = J['S' + str(i)] + Ru.to_3x3() @ (Eo - P['upperarm_' + s][0])
    Ml = about(Eo, Rl, En) @ G0
    for n in P:
        if n.endswith('_' + s) and (n.startswith(('lowerarm', 'hand', 'index', 'middle', 'pinky', 'ring', 'thumb'))): M[n] = Ml
    # Kragebeinet løftes/senkes så skulderleddet havner i spillets skulder
    cl = 'clavicle_' + s; Rk = rot_to(P[cl][1] - P[cl][0], J['S' + str(i)] - P[cl][0])
    M[cl] = about(P[cl][0], Rk, P[cl][0]) @ G0
# 2) Lineær blanding med MPFB-vektene
me = body.data; vg = {g.index: g.name for g in body.vertex_groups}
bodyset = None
for g in body.vertex_groups:
    if g.name == 'body': bodyset = g.index
new = []
for v in me.vertices:
    acc = Vector(); tw = 0
    for ge in v.groups:
        n = vg[ge.group]
        if n in M and ge.weight > 0: acc += (M[n] @ v.co) * ge.weight; tw += ge.weight
    new.append(acc / tw if tw > 0 else G0 @ v.co)
for v, p in zip(me.vertices, new): v.co = p
# Fjern hjelpegeometrien (bare kroppen blir igjen) og skjelettet
import bmesh
bm = bmesh.new(); bm.from_mesh(me); dl = bm.verts.layers.deform.active
kill = [v for v in bm.verts if bodyset not in v[dl]]
bmesh.ops.delete(bm, geom=kill, context='VERTS'); bm.to_mesh(me); bm.free()
for m in list(body.modifiers): body.modifiers.remove(m)
bpy.data.objects.remove(rig)
body.name = 'mhbody'
print('kropp', len(me.vertices), 'hjørner')
# Spillets ledd som små kuler, til kontroll
for k, p in J.items():
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.018, location=p); bpy.context.object.name = 'J_' + k
bpy.ops.wm.save_as_mainfile(filepath=OUT)
