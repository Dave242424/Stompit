# Node-baserte PBR-materialer for skiløperen (Blender 5, Cycles), og baking av stoffet til spillet.
#
#   /home/user/blender/venv/bin/python tools/skier/materials.py            bake vevene til game/js/clothbake.js
#   /home/user/blender/venv/bin/python tools/skier/materials.py --render   + et bilde av skiløperen med materialene (shots/skier)
#
# Hvert stoff er et nodetre i Shader Editor: UV → Mapping → et vevmønster bygd av Math-noder (bare periodiske funksjoner, så
# flisen går sømløst) → Bump → Principled BSDF (Normal), og det samme mønsteret styrer Roughness og Sheen.
#   ripstop  skallet: tett lerretsvev av nylon med et forsterket rutenett hver 8. tråd, glatt (belagt) og litt glans
#   twill    buksa: diagonal kypert, matt og myk
#   knit     buffen: ribbestrikk med maskene som V-er
#   skin     hud med Subsurface (ikke synlig på skiløperen, som har hjelm, briller og buff, men med i biblioteket)
#   plastic  hjelmskallet: hard plast med klarlakk.   lens: speilglass i brillene
# Spillet tegner kroppen med en billig stoffshader (body.js: CLOTH_LIGHT). Derfor bakes hvert vev fra nodetreet til en liten
# flis, 256 x 256 som dekker 4 x 4 cm: R og G er normalen i tangentrommet, B er ruheten. Spillet legger flisen oppå normal-
# kartet med foldene og dunkanalene.
import bpy, math, os, sys, base64, struct, zlib
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
TAU = math.tau
TILE = 0.04       # flisen dekker 4 cm
RES = 256


class Graph:
    """Lite hjelpemiddel for å bygge Math-noder: g.m('MULTIPLY', a, b), der a og b er tall eller utganger."""
    def __init__(self, nt): self.nt, self.x = nt, -1400
    def node(self, kind, **kw):
        n = self.nt.nodes.new(kind); n.location = (self.x, 0); self.x += 40
        for k, v in kw.items(): setattr(n, k, v)
        return n
    def _in(self, sock, v):
        if isinstance(v, (int, float)): sock.default_value = v
        else: self.nt.links.new(v, sock)
    def m(self, op, a, b=0.0, clamp=False):
        n = self.node('ShaderNodeMath', operation=op, use_clamp=clamp); self._in(n.inputs[0], a); self._in(n.inputs[1], b); return n.outputs[0]
    def sin_(self, x, k, phase=0.0): return self.m('SINE', self.m('ADD', self.m('MULTIPLY', x, k), phase))
    def abs_pow(self, x, e): return self.m('POWER', self.m('ABSOLUTE', x), e)
    def mix(self, a, b, t): return self.m('ADD', a, self.m('MULTIPLY', self.m('SUBTRACT', b, a), t))


def uv_coords(g, scale):
    """UV skalert så én enhet er én flis (scale = antall fliser per UV-enhet i u og v)."""
    tc = g.node('ShaderNodeTexCoord'); mp = g.node('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (scale[0], scale[1], 1)
    g.nt.links.new(tc.outputs['UV'], mp.inputs['Vector']); sp = g.node('ShaderNodeSeparateXYZ'); g.nt.links.new(mp.outputs['Vector'], sp.inputs['Vector'])
    return sp.outputs['X'], sp.outputs['Y']


# ---------- Vevene: høyde (0..1) og ruhet som funksjoner av (u, v) i flisen ----------
def weave_ripstop(g, u, v):
    K = 48                                                   # tråder per flis (0,8 mm per tråd)
    su, sv = g.sin_(u, math.pi * K), g.sin_(v, math.pi * K)
    warp, weft = g.abs_pow(su, 0.6), g.abs_pow(sv, 0.6)      # trådene er runde
    over = g.m('ADD', 0.5, g.m('MULTIPLY', g.m('MULTIPLY', su, sv), 0.5))   # lerretsvev: annenhver over og under
    h = g.m('MULTIPLY', g.mix(weft, warp, over), 0.6)
    # Rutenettet: en tykkere dobbelttråd hver 8. tråd i begge retninger
    grid = lambda x: g.m('POWER', g.m('ADD', 0.5, g.m('MULTIPLY', g.m('COSINE', g.m('MULTIPLY', x, TAU * K / 8)), 0.5)), 18)
    h = g.m('ADD', h, g.m('MULTIPLY', g.m('MAXIMUM', grid(u), grid(v)), 0.45))
    rough = g.m('SUBTRACT', 0.46, g.m('MULTIPLY', h, 0.12))  # toppen av trådene er blankest
    return h, rough

def weave_twill(g, u, v):
    K = 36                                                   # 2/1-kypert: skrå ribber
    d = g.m('ADD', u, v)
    rib = g.abs_pow(g.sin_(d, math.pi * K), 0.8)
    yarn = g.abs_pow(g.sin_(u, math.pi * K * 2), 2.0)        # trådene på tvers av ribbene
    slub = g.m('MULTIPLY', g.sin_(g.m('SUBTRACT', u, v), TAU * 3), 0.06)   # litt ujevnt garn
    h = g.m('ADD', g.m('ADD', g.m('MULTIPLY', rib, 0.65), g.m('MULTIPLY', yarn, 0.2)), slub)
    rough = g.m('ADD', 0.72, g.m('MULTIPLY', h, 0.08))
    return h, rough

def weave_knit(g, u, v):
    K, KV = 12, 16                                           # maskeraden (wales) og maskene i høyden
    s = g.sin_(u, math.pi * K)
    vv = g.m('ADD', v, g.m('MULTIPLY', g.m('ABSOLUTE', s), 0.5 / KV))   # V-formede masker
    loop = g.abs_pow(g.sin_(vv, math.pi * KV), 0.7)
    h = g.m('MULTIPLY', g.abs_pow(s, 0.5), g.m('ADD', 0.55, g.m('MULTIPLY', loop, 0.45)))
    rough = g.m('ADD', 0.86, g.m('MULTIPLY', h, -0.06))
    return h, rough

WEAVES = {'ripstop': weave_ripstop, 'twill': weave_twill, 'knit': weave_knit}
# Bump-avstand per vev (hvor dypt mønsteret går) og stoffglans (sheen)
FABRIC = {'ripstop': dict(dist=0.010, sheen=0.25, spec=0.5), 'twill': dict(dist=0.016, sheen=0.55, spec=0.35), 'knit': dict(dist=0.03, sheen=0.8, spec=0.25)}


def fabric(name, weave, color, scale=(1, 1), ao=None):
    """Et stoff som PBR-materiale: vevet fra Math-noder → Bump → Principled BSDF. scale = fliser per UV-enhet."""
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; g = Graph(nt)
    bs = nt.nodes.get('Principled BSDF'); bs.location = (600, 0)
    u, v = uv_coords(g, scale)
    h, rough = WEAVES[weave](g, u, v)
    F = FABRIC[weave]
    bump = g.node('ShaderNodeBump'); bump.inputs['Strength'].default_value = 1.0; bump.inputs['Distance'].default_value = F['dist'] * TILE
    nt.links.new(h, bump.inputs['Height']); nt.links.new(bump.outputs['Normal'], bs.inputs['Normal'])
    nt.links.new(rough, bs.inputs['Roughness'])
    bs.inputs['Sheen Weight'].default_value = F['sheen']; bs.inputs['Sheen Roughness'].default_value = 0.4
    bs.inputs['Specular IOR Level'].default_value = F['spec']
    # Fargen: litt mørkere mellom trådene, og bakt AO fra hjørnefargene hvis den finnes
    shade = g.m('ADD', 0.78, g.m('MULTIPLY', h, 0.3), clamp=True)
    col = g.node('ShaderNodeMix', data_type='RGBA', blend_type='MULTIPLY'); col.inputs[0].default_value = 1.0
    col.inputs[6].default_value = (*color, 1); nt.links.new(shade, col.inputs[7])
    out = col.outputs[2]
    if ao:
        ca = g.node('ShaderNodeVertexColor', layer_name=ao); mx = g.node('ShaderNodeMix', data_type='RGBA', blend_type='MULTIPLY'); mx.inputs[0].default_value = 1.0
        nt.links.new(out, mx.inputs[6]); nt.links.new(ca.outputs['Color'], mx.inputs[7]); out = mx.outputs[2]
    nt.links.new(out, bs.inputs['Base Color'])
    m['weave'] = weave
    return m

def skin(name, tone=(0.80, 0.58, 0.46)):
    """Hud: Subsurface med rødt lys som går lengst inn, porer fra Voronoi og Noise i en Bump, og litt ujevn ruhet."""
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; g = Graph(nt); bs = nt.nodes.get('Principled BSDF')
    bs.inputs['Base Color'].default_value = (*tone, 1)
    bs.inputs['Subsurface Weight'].default_value = 1.0; bs.inputs['Subsurface Radius'].default_value = (1.0, 0.35, 0.2); bs.inputs['Subsurface Scale'].default_value = 0.012
    bs.inputs['Specular IOR Level'].default_value = 0.5
    tc = g.node('ShaderNodeTexCoord'); vo = g.node('ShaderNodeTexVoronoi'); vo.inputs['Scale'].default_value = 900
    no = g.node('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = 60
    nt.links.new(tc.outputs['Object'], vo.inputs['Vector']); nt.links.new(tc.outputs['Object'], no.inputs['Vector'])
    h = g.m('ADD', g.m('MULTIPLY', vo.outputs['Distance'], 0.6), g.m('MULTIPLY', no.outputs['Fac'], 0.4))
    bump = g.node('ShaderNodeBump'); bump.inputs['Strength'].default_value = 0.25; bump.inputs['Distance'].default_value = 0.0004
    nt.links.new(h, bump.inputs['Height']); nt.links.new(bump.outputs['Normal'], bs.inputs['Normal'])
    nt.links.new(g.m('ADD', 0.38, g.m('MULTIPLY', no.outputs['Fac'], 0.16)), bs.inputs['Roughness'])
    return m

def plastic(name, color, coat=0.7):
    m = bpy.data.materials.new(name); m.use_nodes = True; bs = m.node_tree.nodes.get('Principled BSDF')
    bs.inputs['Base Color'].default_value = (*color, 1); bs.inputs['Roughness'].default_value = 0.32
    bs.inputs['Coat Weight'].default_value = coat; bs.inputs['Coat Roughness'].default_value = 0.06
    return m

def lens(name, tint=(0.9, 0.45, 0.15)):
    m = bpy.data.materials.new(name); m.use_nodes = True; bs = m.node_tree.nodes.get('Principled BSDF')
    bs.inputs['Base Color'].default_value = (*tint, 1); bs.inputs['Metallic'].default_value = 0.85; bs.inputs['Roughness'].default_value = 0.06
    bs.inputs['Coat Weight'].default_value = 1.0; bs.inputs['Coat Roughness'].default_value = 0.02
    return m


# ---------- Baking: hvert vev til en flis for spillet ----------
def bake_tile(weave):
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 16
    me = bpy.data.meshes.new('tile_' + weave)
    me.from_pydata([(0, 0, 0), (1, 0, 0), (1, 1, 0), (0, 1, 0)], [], [(0, 1, 2, 3)])
    uvl = me.uv_layers.new(name='UVMap')
    for li, (a, b) in zip(range(4), [(0, 0), (1, 0), (1, 1), (0, 1)]): uvl.data[li].uv = (a, b)
    ob = bpy.data.objects.new('tile_' + weave, me); sc.collection.objects.link(ob)
    # Flisen er 1 x 1 m i Blender og 4 x 4 cm i spillet: bump-avstanden skaleres med
    mat = fabric('bake_' + weave, weave, (0.8, 0.8, 0.8)); bmp = [n for n in mat.node_tree.nodes if n.bl_idname == 'ShaderNodeBump'][0]
    bmp.inputs['Distance'].default_value = FABRIC[weave]['dist']
    me.materials.append(mat)
    imgs = {}
    for kind in ('NORMAL', 'ROUGHNESS'):
        im = bpy.data.images.new(f'{weave}_{kind}', RES, RES, float_buffer=True); im.colorspace_settings.name = 'Non-Color'
        tn = mat.node_tree.nodes.new('ShaderNodeTexImage'); tn.image = im
        for n in mat.node_tree.nodes: n.select = False
        tn.select = True; mat.node_tree.nodes.active = tn
        for o in bpy.context.selected_objects: o.select_set(False)
        ob.select_set(True); bpy.context.view_layer.objects.active = ob
        sc.render.bake.margin = 0; sc.render.bake.use_clear = True
        if kind == 'NORMAL': sc.render.bake.normal_space = 'TANGENT'
        bpy.ops.object.bake(type=kind)
        imgs[kind] = list(im.pixels); mat.node_tree.nodes.remove(tn)
    bpy.data.objects.remove(ob)
    n, r = imgs['NORMAL'], imgs['ROUGHNESS']
    rgb = bytearray()
    for y in range(RES - 1, -1, -1):                         # PNG: øverst først
        rgb.append(0)
        for x in range(RES):
            i = (y * RES + x) * 4
            rgb += bytes((int(round(max(0, min(1, n[i])) * 255)), int(round(max(0, min(1, n[i + 1])) * 255)), int(round(max(0, min(1, r[i])) * 255))))
    return png(RES, RES, bytes(rgb)), sum(r[0::4]) / (RES * RES)

def png(w, h, raw):
    ck = lambda t, d: struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d) & 0xffffffff)
    return b'\x89PNG\r\n\x1a\n' + ck(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 2, 0, 0, 0)) + ck(b'IDAT', zlib.compress(raw, 9)) + ck(b'IEND', b'')


# ---------- Bilde av skiløperen med materialene ----------
def add_uvs(obs):
    """Teksturkoordinatene som eksporten regner ut (uv_of), som et UV-kart i Blender."""
    import build_skier as B
    from mathutils import Vector
    for layer in ('jacket', 'pants', 'buff', 'hood'):
        ob = obs[layer]; me = ob.data; uvl = me.uv_layers.new(name='UVMap')
        for f in me.polygons:
            part = B.part_of(layer, Vector(B.b2g(f.center)))
            cs = [list(B.uv_of(part, Vector(B.b2g(me.vertices[me.loops[li].vertex_index].co)))) for li in f.loop_indices]
            span = B.uv_span(part)
            if max(c[0] for c in cs) - min(c[0] for c in cs) > span * 0.5:
                for c in cs:
                    if c[0] < span * 0.5 + (0.625 if part in (B.SLV0, B.SLV1) else 0): c[0] += span
            for li, c in zip(f.loop_indices, cs): uvl.data[li].uv = c

def render(obs, path):
    import build_skier as B
    add_uvs(obs)
    teal, navy, dark = (0.02, 0.42, 0.48), (0.035, 0.06, 0.16), (0.03, 0.035, 0.045)
    # Fliser per UV-enhet: samme som spillet (MIC_REP i body.js)
    mats = {'jacket': fabric('shell', 'ripstop', teal, (50, 28), 'ao'), 'hood': fabric('hood', 'ripstop', teal, (50, 28), 'ao'),
            'pants': fabric('pants', 'twill', navy, (15, 26), 'ao'), 'buff': fabric('buff', 'knit', dark, (15, 8), 'ao'), 'detail': plastic('trim', dark, 0.2)}
    for k, m in mats.items():
        ob = obs[k]; ob.data.materials.clear(); ob.data.materials.append(m)
        for p in ob.data.polygons: p.use_smooth = True
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 96; sc.cycles.device = 'CPU'
    sc.render.resolution_x, sc.render.resolution_y = 900, 900
    if sc.world is None: sc.world = bpy.data.worlds.new('w')
    sc.world.use_nodes = True; bg = sc.world.node_tree.nodes.get('Background'); bg.inputs[0].default_value = (0.72, 0.8, 0.9, 1); bg.inputs[1].default_value = 0.8
    sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); sc.collection.objects.link(sun); sun.data.energy = 4.0; sun.data.angle = math.radians(2)
    sun.rotation_euler = (math.radians(55), 0, math.radians(35))
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
    from mathutils import Vector
    files = []
    for k, (ang, tz, dist, lens_) in enumerate([(30, 1.25, 1.5, 50), (30, 1.3, 0.42, 50)]):
        a = math.radians(ang); T = Vector((0, 0, tz)); cam.data.lens = lens_
        cam.location = T + Vector((math.sin(a) * dist, -math.cos(a) * dist, 0.05 * dist)); cam.rotation_euler = (math.radians(87), 0, a)
        f = f'{path}-{k}.png'; sc.render.filepath = f; bpy.ops.render.render(write_still=True); files.append(f)
    return files


if __name__ == '__main__':
    tiles = {w: bake_tile(w) for w in ('ripstop', 'twill', 'knit')}
    js = ('/* Generert av tools/skier/materials.py: vevene bakt fra nodetrærne i Blender. 256 x 256 = 4 x 4 cm.\n'
          '   R og G: normalen i tangentrommet, B: ruheten. */\nconst CLOTH_BAKE = {\n' +
          ''.join(f"  {w}: {{ r: {r:.3f}, src: 'data:image/png;base64,{base64.b64encode(d).decode()}' }},\n" for w, (d, r) in tiles.items()) + '};\n')
    open(os.path.join(ROOT, 'game', 'js', 'clothbake.js'), 'w').write(js)
    for w, (d, r) in tiles.items(): open(os.path.join(ROOT, 'shots', 'skier', f'weave-{w}.png'), 'wb').write(d)
    print('bakt', {w: (len(d), round(r, 3)) for w, (d, r) in tiles.items()}, 'js', len(js))
    if '--render' in sys.argv:
        sys.argv = [sys.argv[0], '--nocorr']
        import build_skier as B
        obs = B.build(); B.bake_ao(list(obs.values()), samples=48)
        print(render(obs, os.path.join(ROOT, 'shots', 'skier', 'pbr')))
