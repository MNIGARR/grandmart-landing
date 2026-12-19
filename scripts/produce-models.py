"""GrandMart oyunu: real meyvə-tərəvəz modelləri -> public/models/produce.glb

Poly Haven skanları (CC0) <scratch>/ph/<asset>/ altında olmalıdır: food_apple_01, bananas (gltf 1k).
İşlətmək: blender -b --factory-startup --python scripts/produce-models.py -- <scratch> public/models/produce.glb <preview.png> [id,id,...]
"""
import bpy, bmesh, math, random, sys
import numpy as np
from mathutils import Vector, Matrix, noise

A = sys.argv[sys.argv.index('--') + 1:]
S, OUT, PREVIEW = A[0], A[1], A[2]
ONLY = set(A[3].split(',')) if len(A) > 3 and A[3] else None
TEX = 512

bpy.ops.wm.read_factory_settings(use_empty=True)
SC = bpy.context.scene
try:
    SC.render.engine = 'CYCLES'
except TypeError as e:
    print(e)
SC.cycles.samples = 4
SC.cycles.device = 'CPU'
SC.render.bake.margin = 6

# ---------------------------------------------------------------- utils

def lin(h):
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple((x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4) for x in c) + (1.0,)


def sock(node, ident, out=False):
    for s in (node.outputs if out else node.inputs):
        if s.identifier == ident:
            return s
    raise KeyError(ident)


class NB:
    """kiçik node-builder"""

    def __init__(self, name):
        self.m = bpy.data.materials.new(name)
        self.m.use_nodes = True
        self.nt = self.m.node_tree
        self.N = self.nt.nodes
        self.bsdf = next(n for n in self.N if n.type == 'BSDF_PRINCIPLED')
        self.co = self.N.new('ShaderNodeTexCoord').outputs['Object']

    def put(self, inp, v):
        if isinstance(v, bpy.types.NodeSocket):
            self.nt.links.new(v, inp)
        elif isinstance(v, str):
            inp.default_value = lin(v)
        else:
            inp.default_value = v

    def map(self, scale=(1, 1, 1), loc=(0, 0, 0), vec=None):
        n = self.N.new('ShaderNodeMapping')
        self.put(n.inputs['Vector'], vec or self.co)
        n.inputs['Scale'].default_value = scale
        n.inputs['Location'].default_value = loc
        return n.outputs['Vector']

    def noise(self, scale, detail=4.0, rough=0.55, vec=None, dist=0.0, color=False):
        n = self.N.new('ShaderNodeTexNoise')
        self.put(n.inputs['Vector'], vec or self.co)
        n.inputs['Scale'].default_value = scale
        n.inputs['Detail'].default_value = detail
        n.inputs['Roughness'].default_value = rough
        n.inputs['Distortion'].default_value = dist
        return n.outputs['Color' if color else 'Fac']

    def voronoi(self, scale, vec=None, feature='F1', out='Distance', rand=1.0):
        n = self.N.new('ShaderNodeTexVoronoi')
        n.feature = feature
        self.put(n.inputs['Vector'], vec or self.co)
        n.inputs['Scale'].default_value = scale
        n.inputs['Randomness'].default_value = rand
        return n.outputs[out]

    def wave(self, scale, direction='Z', dist=4.0, detail=3.0, vec=None, kind='BANDS'):
        n = self.N.new('ShaderNodeTexWave')
        n.wave_type = kind
        if kind == 'BANDS':
            n.bands_direction = direction
        else:
            n.rings_direction = direction
        self.put(n.inputs['Vector'], vec or self.co)
        n.inputs['Scale'].default_value = scale
        n.inputs['Distortion'].default_value = dist
        n.inputs['Detail'].default_value = detail
        return n.outputs['Fac']

    def ramp(self, fac, stops):
        n = self.N.new('ShaderNodeValToRGB')
        self.put(n.inputs['Fac'], fac)
        el = n.color_ramp.elements
        while len(el) < len(stops):
            el.new(0.5)
        for e, (p, c) in zip(el, stops):
            e.position = p
            e.color = lin(c) if isinstance(c, str) else c
        return n.outputs['Color']

    def mix(self, fac, a, b, blend='MIX'):
        n = self.N.new('ShaderNodeMix')
        n.data_type = 'RGBA'
        n.blend_type = blend
        self.put(sock(n, 'Factor_Float'), fac)
        self.put(sock(n, 'A_Color'), a)
        self.put(sock(n, 'B_Color'), b)
        return sock(n, 'Result_Color', True)

    def math(self, op, a, b=0.0, clamp=False):
        n = self.N.new('ShaderNodeMath')
        n.operation = op
        n.use_clamp = clamp
        self.put(n.inputs[0], a)
        self.put(n.inputs[1], b)
        return n.outputs[0]

    def rng(self, v, a, b, c=0.0, d=1.0):
        n = self.N.new('ShaderNodeMapRange')
        self.put(n.inputs['Value'], v)
        n.inputs['From Min'].default_value = a
        n.inputs['From Max'].default_value = b
        n.inputs['To Min'].default_value = c
        n.inputs['To Max'].default_value = d
        return n.outputs['Result']

    def xyz(self, vec=None):
        n = self.N.new('ShaderNodeSeparateXYZ')
        self.put(n.inputs[0], vec or self.co)
        return n.outputs['X'], n.outputs['Y'], n.outputs['Z']

    def done(self, color, height=None, strength=0.3, dist=0.02, rough=0.5):
        self.put(self.bsdf.inputs['Base Color'], color)
        self.bsdf.inputs['Roughness'].default_value = rough
        if height is not None:
            b = self.N.new('ShaderNodeBump')
            b.inputs['Strength'].default_value = strength
            b.inputs['Distance'].default_value = dist
            self.put(b.inputs['Height'], height)
            self.nt.links.new(b.outputs['Normal'], self.bsdf.inputs['Normal'])
        return self.m


def mesh_obj(name, verts, faces):
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.update()
    ob = bpy.data.objects.new(name, me)
    SC.collection.objects.link(ob)
    return ob


def sphere(name, segs=28, rings=16):
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=segs, v_segments=rings, radius=1.0)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    SC.collection.objects.link(ob)
    return ob


def catmull(pts, n):
    """profil nöqtələrini hamarlayır"""
    P = [Vector(p) for p in pts]
    out = []
    for i in range(len(P) - 1):
        p0, p1, p2, p3 = P[max(i - 1, 0)], P[i], P[i + 1], P[min(i + 2, len(P) - 1)]
        for k in range(n):
            t = k / n
            t2, t3 = t * t, t * t * t
            out.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3))
    out.append(P[-1])
    return [(max(0.0, v.x), v.y) for v in out]


def revolve(name, profile, segs=24, rfn=None):
    """profile: [(r, z)] aşağıdan yuxarı; ilk və son nöqtə r=0 (qütb)"""
    verts, faces, rings = [], [], []
    for i, (r, z) in enumerate(profile):
        if r <= 1e-6:
            verts.append((0, 0, z))
            rings.append([len(verts) - 1])
            continue
        ring = []
        for s in range(segs):
            th = 2 * math.pi * s / segs
            rr = r * (rfn(th, z) if rfn else 1.0)
            verts.append((rr * math.cos(th), rr * math.sin(th), z))
            ring.append(len(verts) - 1)
        rings.append(ring)
    for a, b in zip(rings, rings[1:]):
        if len(a) == 1 and len(b) > 1:
            faces += [(a[0], b[(s + 1) % segs], b[s]) for s in range(segs)]
        elif len(b) == 1 and len(a) > 1:
            faces += [(a[s], a[(s + 1) % segs], b[0]) for s in range(segs)]
        elif len(a) > 1 and len(b) > 1:
            faces += [(a[s], a[(s + 1) % segs], b[(s + 1) % segs], b[s]) for s in range(segs)]
    return mesh_obj(name, verts, faces)


def deform(ob, fn):
    for v in ob.data.vertices:
        v.co = fn(v.co.copy())
    ob.data.update()


def smooth(ob):
    for p in ob.data.polygons:
        p.use_smooth = True


def activate(ob):
    for o in SC.objects:
        o.select_set(False)
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob


def join(obs, name):
    activate(obs[0])
    for o in obs[1:]:
        o.select_set(True)
    bpy.ops.object.join()
    ob = bpy.context.view_layer.objects.active
    ob.name = name
    return ob


def assign(ob, mat):
    ob.data.materials.clear()
    ob.data.materials.append(mat)


def tris(ob):
    return sum(len(p.vertices) - 2 for p in ob.data.polygons)


def textured(name, col, nor, rough, double=False):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    m.use_backface_culling = not double
    N = m.node_tree.nodes
    bsdf = next(n for n in N if n.type == 'BSDF_PRINCIPLED')
    bsdf.inputs['Roughness'].default_value = rough
    t = N.new('ShaderNodeTexImage')
    t.image = col
    m.node_tree.links.new(t.outputs['Color'], bsdf.inputs['Base Color'])
    if nor is not None:
        tn = N.new('ShaderNodeTexImage')
        tn.image = nor
        nm = N.new('ShaderNodeNormalMap')
        m.node_tree.links.new(tn.outputs['Color'], nm.inputs['Color'])
        m.node_tree.links.new(nm.outputs['Normal'], bsdf.inputs['Normal'])
    return m


def bake(ob, rough, size=TEX, normal=True, double=False):
    activate(ob)
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.012)
    bpy.ops.object.mode_set(mode='OBJECT')
    col = bpy.data.images.new(ob.name + '_col', size, size)
    nor = bpy.data.images.new(ob.name + '_nor', size, size) if normal else None
    if nor:
        nor.colorspace_settings.name = 'Non-Color'
    nodes = []
    for m in ob.data.materials:
        n = m.node_tree.nodes.new('ShaderNodeTexImage')
        m.node_tree.nodes.active = n
        nodes.append(n)
    for n in nodes:
        n.image = col
    bpy.ops.object.bake(type='DIFFUSE', pass_filter={'COLOR'}, margin=6, use_clear=True)
    if nor:
        for n in nodes:
            n.image = nor
        bpy.ops.object.bake(type='NORMAL', normal_space='TANGENT', margin=6, use_clear=True)
    for img in (col, nor):
        if img:
            img.pack()
    assign(ob, textured(ob.name, col, nor, rough, double))


def fit(ob, w, h, d):
    """Blender: x=en, y=dərinlik, z=hündürlük. Mərkəz altda, eyni miqyas."""
    activate(ob)
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    co = np.array([v.co[:] for v in ob.data.vertices])
    lo, hi = co.min(0), co.max(0)
    size = hi - lo
    s = min(w / size[0], d / size[1], h / size[2])
    c = Vector(((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, lo[2]))
    ob.data.transform(Matrix.Scale(s, 4) @ Matrix.Translation(-c))
    ob.data.update()
    ob.location = (0, 0, 0)


DONE = {}


def ship(ob, name, dims, rough, normal=True, double=False):
    ob.name = name
    ob.data.name = name
    smooth(ob)
    bake(ob, rough, normal=normal, double=double)
    fit(ob, *dims)
    DONE[name] = ob
    print(f'[ok] {name}: {tris(ob)} tris')


def want(*ids):
    return ONLY is None or any(i in ONLY for i in ids)


rnd = random.Random(7)

# ---------------------------------------------------------------- Poly Haven skanları


def import_scan(asset, part=None):
    before = set(SC.objects)
    bpy.ops.import_scene.gltf(filepath=f'{S}/ph/{asset}/{asset}_1k.gltf')
    new = [o for o in SC.objects if o not in before]
    keep = [o for o in new if o.type == 'MESH' and (part is None or o.name == part)]
    for o in new:
        if o not in keep:
            bpy.data.objects.remove(o)
    ob = keep[0]
    activate(ob)
    ob.parent = None
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    return ob


def decimate(ob, target):
    activate(ob)
    m = ob.modifiers.new('dec', 'DECIMATE')
    m.ratio = min(1.0, target / max(1, tris(ob)))
    bpy.ops.object.modifier_apply(modifier=m.name)


def scan_images(ob):
    m = ob.data.materials[0]
    col = nor = None
    for n in m.node_tree.nodes:
        if n.type == 'TEX_IMAGE' and n.image:
            if n.image.colorspace_settings.name == 'Non-Color' and 'nor' in n.image.name:
                nor = n.image
            elif 'diff' in n.image.name:
                col = n.image
    return col, nor


def resized(img, name, fn=None):
    out = img.copy()
    out.name = name
    out.scale(TEX, TEX)
    if fn:
        px = np.array(out.pixels[:], dtype=np.float32).reshape(-1, 4)
        px[:, :3] = fn(px[:, :3])
        out.pixels[:] = px.ravel()
    out.pack()
    return out


def rgb2hsv(c):
    r, g, b = c[:, 0], c[:, 1], c[:, 2]
    mx, mn = c.max(1), c.min(1)
    d = mx - mn + 1e-6
    h = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) / 6
    s = np.where(mx > 0, (mx - mn) / (mx + 1e-6), 0)
    return h, s, mx


def hsv2rgb(h, s, v):
    i = np.floor(h * 6) % 6
    f = h * 6 - np.floor(h * 6)
    p, q, t = v * (1 - s), v * (1 - f * s), v * (1 - (1 - f) * s)
    r = np.choose(i.astype(int), [v, q, p, p, t, v])
    g = np.choose(i.astype(int), [t, v, v, q, p, p])
    b = np.choose(i.astype(int), [p, p, t, v, v, q])
    return np.stack([r, g, b], 1)


def apple_variant(kind):
    def fn(c):
        h, s, v = rgb2hsv(c)
        red = np.clip(1 - np.minimum(np.abs(h), np.abs(h - 1)) / 0.12, 0, 1)  # qırmızı hissələr
        if kind == 'granny':
            # hamısı açıq yaşıl, qırmızı ləkələr yox
            h2 = 0.225 + (v - v.mean()) * 0.04
            return hsv2rgb(h2 % 1, np.clip(0.5 + (s - s.mean()) * 0.3, 0, 1), np.clip(0.66 + (v - v.mean()) * 0.5, 0, 1))
        if kind == 'pink':
            # çəhrayı-qırmızı, sarı fon daha açıq
            h2 = np.where(red > 0.2, (h - 0.045 * red) % 1, h)
            return hsv2rgb(h2, np.clip(s * (1 - 0.18 * red), 0, 1), np.clip(v * (1.0 + 0.3 * red), 0, 1))
        return c
    return fn


if want('apple', 'apple-pink-lady', 'apple-granny-smith'):
    base = import_scan('food_apple_01')
    decimate(base, 1100)
    col, nor = scan_images(base)
    for name, kind, rough in (('apple', None, 0.38), ('apple-pink-lady', 'pink', 0.36), ('apple-granny-smith', 'granny', 0.42)):
        if not want(name):
            continue
        ob = base.copy()
        ob.data = base.data.copy()
        SC.collection.objects.link(ob)
        assign(ob, textured(name, resized(col, name + '_col', apple_variant(kind) if kind else None), resized(nor, name + '_nor'), rough))
        ob.name = name
        smooth(ob)
        fit(ob, 0.17, 0.16, 0.17)
        DONE[name] = ob
        print(f'[ok] {name}: {tris(ob)} tris')
    bpy.data.objects.remove(base)

if want('banana'):
    ob = import_scan('bananas', 'bananas_bunch')
    decimate(ob, 2600)
    col, nor = scan_images(ob)
    assign(ob, textured('banana', resized(col, 'banana_col'), resized(nor, 'banana_nor'), 0.5))
    # salxım uzunu x boyunca, yan üstə uzanır
    co = np.array([v.co[:] for v in ob.data.vertices])
    print('banana raw dims', co.max(0) - co.min(0))
    # (x, y, z) -> (y, z, x): ən uzun ox x, ən qısa ox yuxarı
    ob.data.transform(Matrix(((0, 1, 0, 0), (0, 0, 1, 0), (1, 0, 0, 0), (0, 0, 0, 1))))
    ob.name = 'banana'
    smooth(ob)
    DONE['banana'] = ob

# ---------------------------------------------------------------- sitrus


def citrus(name, a, b, squash, pore, dims, blush=None, rough=0.5):
    ob = sphere(name, 30, 18)
    deform(ob, lambda c: Vector((c.x, c.y, c.z * squash - 0.05 * max(0, c.z) ** 12)))
    mb = NB(name)
    big = mb.noise(1.6, 3)
    base = mb.mix(mb.rng(big, 0.35, 0.7), a, b)
    if blush:
        base = mb.mix(mb.rng(mb.noise(0.9, 2, vec=mb.map(loc=(3, 1, 0))), 0.45, 0.75, 0, 0.75), base, blush)
    # məsamələr bir az tünd
    pores = mb.voronoi(pore)
    base = mb.mix(mb.rng(pores, 0.0, 0.22, 0.35, 0.0), base, mb.mix(0.5, base, '#000000', 'MULTIPLY'), 'MIX')
    _, _, z = mb.xyz()
    top = mb.rng(z, 0.955, 0.99)  # sap izi
    base = mb.mix(top, base, '#7a7a2e')
    bot = mb.rng(z, -0.97, -0.99)
    base = mb.mix(bot, base, '#a06a1c')
    h = mb.math('ADD', mb.math('MULTIPLY', pores, 1.0), mb.math('MULTIPLY', mb.noise(pore * 2.2, 2), 0.25))
    mat = mb.done(base, h, 0.32, 0.02, rough)
    assign(ob, mat)
    ship(ob, name, dims, rough)


if want('orange'):
    citrus('orange', '#ef7a0c', '#fb9419', 0.95, 34, (0.18, 0.17, 0.18), rough=0.52)
if want('orange-turkey'):
    citrus('orange-turkey', '#ec6a06', '#f88611', 0.97, 30, (0.18, 0.17, 0.18), blush='#e2560a', rough=0.5)
if want('mandarin'):
    citrus('mandarin', '#f0600a', '#fb7a14', 0.8, 40, (0.15, 0.12, 0.15), rough=0.45)
if want('grapefruit'):
    citrus('grapefruit', '#efb24a', '#f6c35c', 0.93, 30, (0.21, 0.19, 0.21), blush='#e98a5a', rough=0.5)

# ---------------------------------------------------------------- yarpaqcıq / sap


def star_calyx(name, n, r_tip, r_in, z0, droop, width=0.5, thick=0.02):
    """düz ulduz formalı kasa yarpaqları + kiçik sap"""
    verts, faces = [(0, 0, z0 + thick)], []
    ring = []
    for i in range(n * 2):
        th = math.pi * i / n
        r = r_tip if i % 2 == 0 else r_in
        th += (rnd.random() - 0.5) * 0.15
        rr = r * (1 + (rnd.random() - 0.5) * 0.2)
        verts.append((rr * math.cos(th), rr * math.sin(th), z0 - droop * (rr / r_tip) ** 2))
        ring.append(len(verts) - 1)
    for i in range(len(ring)):
        faces.append((0, ring[i], ring[(i + 1) % len(ring)]))
    ob = mesh_obj(name + '_calyx', verts, faces)
    activate(ob)
    m = ob.modifiers.new('sol', 'SOLIDIFY')
    m.thickness = thick
    bpy.ops.object.modifier_apply(modifier=m.name)
    return ob


def stem(name, r0, r1, z0, length, bend=(0.0, 0.0), segs=8):
    prof = [(0, z0 - 0.02)] + [(r0 + (r1 - r0) * t, z0 + length * t) for t in (0, 0.33, 0.66, 1.0)] + [(0, z0 + length)]
    ob = revolve(name + '_stem', prof, segs)
    deform(ob, lambda c: Vector((c.x + bend[0] * ((c.z - z0) / length) ** 2, c.y + bend[1] * ((c.z - z0) / length) ** 2, c.z)))
    return ob


def leafy_mat(name, a='#3d6b1f', b='#58852c', rough=0.6):
    mb = NB(name)
    c = mb.mix(mb.noise(8, 3), a, b)
    return mb.done(c, mb.noise(30, 2), 0.2, 0.01, rough)


def woody_mat(name, a='#5b4526', b='#7d6436'):
    mb = NB(name)
    c = mb.mix(mb.wave(6, 'Z', 6), a, b)
    return mb.done(c, mb.noise(40), 0.3, 0.01, 0.8)

# ---------------------------------------------------------------- pomidor


if want('tomato'):
    body = sphere('tomato', 30, 18)

    def tom(c):
        th = math.atan2(c.y, c.x)
        lobe = 1 + 0.035 * math.cos(5 * th) * (1 - abs(c.z)) + 0.02 * noise.noise(c * 2.5)
        z = c.z * 0.8
        if c.z > 0.7:
            z -= (c.z - 0.7) * 0.45
        return Vector((c.x * lobe, c.y * lobe, z))
    deform(body, tom)
    mb = NB('tomato_skin')
    _, _, z = mb.xyz()
    red = mb.mix(mb.noise(2.5, 3), '#c8200f', '#dd3416')
    red = mb.mix(mb.rng(z, 0.35, 0.8, 0, 0.55), red, '#d9601a')
    body_mat = mb.done(red, mb.noise(18, 2), 0.06, 0.01, 0.2)
    assign(body, body_mat)
    cal = star_calyx('tomato', 5, 0.42, 0.09, 0.53, 0.12, thick=0.025)
    st = stem('tomato', 0.06, 0.045, 0.53, 0.16, (0.03, 0.0), 8)
    lm = leafy_mat('tomato_leaf', '#3a6a1e', '#5a8a2c')
    assign(cal, lm)
    assign(st, lm)
    ob = join([body, cal, st], 'tomato')
    ship(ob, 'tomato', (0.16, 0.13, 0.16), 0.24)

# ---------------------------------------------------------------- manqo


if want('mango'):
    ob = sphere('mango', 30, 18)

    def mg(c):
        x, y, z = c.x * 1.32, c.y * 0.9, c.z * 0.82
        t = c.x
        k = 1 - 0.18 * max(0, t) ** 2
        y = y * k - 0.14 * (t * t) + 0.05
        z *= k
        return Vector((x, y, z))
    deform(ob, mg)
    mb = NB('mango')
    x, y, z = mb.xyz()
    g = mb.rng(mb.math('ADD', mb.math('MULTIPLY', x, 0.5), mb.math('MULTIPLY', mb.noise(1.2, 2), 0.9)), 0.15, 0.95)
    c = mb.ramp(g, [(0.0, '#5f8f2a'), (0.35, '#a9b331'), (0.6, '#eab42f'), (0.85, '#e5702b'), (1.0, '#c93c2a')])
    dots = mb.rng(mb.voronoi(42), 0.0, 0.08, 1.0, 0.0)
    c = mb.mix(mb.math('MULTIPLY', dots, 0.6), c, '#f2df8a')
    m = mb.done(c, mb.math('ADD', mb.noise(12, 2), mb.math('MULTIPLY', dots, 0.4)), 0.08, 0.01, 0.35)
    assign(ob, m)
    st = stem('mango', 0.05, 0.04, 0.0, 0.08)
    st.rotation_euler = (0, -math.pi / 2, 0)
    st.location = (-1.3, 0.05, 0.05)
    assign(st, woody_mat('mango_stem'))
    ob = join([ob, st], 'mango')
    ship(ob, 'mango', (0.2, 0.13, 0.15), 0.35)

# ---------------------------------------------------------------- xurma (şişburun)


if want('persimmon'):
    prof = catmull([(0, -1.25), (0.25, -1.05), (0.7, -0.55), (0.98, 0.0), (1.0, 0.35), (0.85, 0.6), (0.4, 0.72), (0, 0.7)], 3)
    ob = revolve('persimmon', prof, 28, lambda th, z: 1 + 0.035 * math.cos(4 * th))
    mb = NB('persimmon')
    _, _, z = mb.xyz()
    c = mb.mix(mb.noise(2, 3), '#e0560f', '#ef7418')
    c = mb.mix(mb.rng(z, -0.6, -1.2, 0, 0.5), c, '#f39a2a')
    m = mb.done(c, mb.noise(14, 2), 0.05, 0.01, 0.22)
    assign(ob, m)
    cal = star_calyx('persimmon', 4, 0.55, 0.18, 0.72, 0.08, thick=0.04)
    st = stem('persimmon', 0.06, 0.05, 0.74, 0.1)
    lm = leafy_mat('persimmon_leaf', '#4d5a24', '#6b6a2c', 0.75)
    assign(cal, lm)
    assign(st, woody_mat('persimmon_stem'))
    ob = join([ob, cal, st], 'persimmon')
    ship(ob, 'persimmon', (0.15, 0.17, 0.15), 0.25)

# ---------------------------------------------------------------- kokos


if want('coconut'):
    ob = sphere('coconut', 26, 16)
    deform(ob, lambda c: Vector((c.x, c.y, c.z * 1.08)) * (1 + 0.05 * noise.noise(c * 1.8)))
    mb = NB('coconut')
    # liflər: meridian boyunca uzanmış incə səs-küy, iki qat
    hair = mb.noise(9, 8, 0.75, vec=mb.map((14, 14, 1.2)), dist=0.6)
    hair2 = mb.noise(5, 6, 0.7, vec=mb.map((26, 26, 2.0), (3, 1, 2)))
    f = mb.math('ADD', mb.math('MULTIPLY', hair, 0.65), mb.math('MULTIPLY', hair2, 0.35))
    c = mb.ramp(f, [(0.3, '#2e1b0e'), (0.45, '#5b3b20'), (0.58, '#80593a'), (0.72, '#a07a52')])
    c = mb.mix(mb.rng(mb.noise(1.6, 2), 0.4, 0.7, 0, 0.35), c, '#3a2414')
    _, _, z = mb.xyz()
    eyes = mb.rng(mb.voronoi(3.2, vec=mb.map((1, 1, 1), (0.2, 0.1, 0))), 0.0, 0.12, 1, 0)
    eyes = mb.math('MULTIPLY', eyes, mb.rng(z, 0.9, 1.0))
    c = mb.mix(eyes, c, '#1e120a')
    m = mb.done(c, f, 0.9, 0.03, 0.9)
    assign(ob, m)
    ship(ob, 'coconut', (0.18, 0.19, 0.18), 0.9)

# ---------------------------------------------------------------- armud


if want('pear'):
    prof = catmull([(0, 0.0), (0.55, 0.04), (0.92, 0.32), (1.0, 0.72), (0.88, 1.12), (0.62, 1.5), (0.5, 1.82), (0.38, 2.08), (0.16, 2.22), (0, 2.24)], 3)
    ob = revolve('pear', prof, 26)
    deform(ob, lambda c: Vector((c.x + 0.08 * (c.z / 2.2) ** 2, c.y, c.z)) + Vector((0, 0, 0)) + c.normalized() * 0.0 + Vector((noise.noise(c * 1.5) * 0.03,) * 3))
    mb = NB('pear')
    x, _, z = mb.xyz()
    c = mb.mix(mb.noise(2, 3), '#b8bf38', '#d6c845')
    blush = mb.rng(mb.math('ADD', x, mb.math('MULTIPLY', mb.noise(1.5, 2), 0.8)), 0.6, 1.4, 0, 0.7)
    c = mb.mix(blush, c, '#c4513a')
    dots = mb.rng(mb.voronoi(36), 0.0, 0.06, 1.0, 0.0)
    c = mb.mix(mb.math('MULTIPLY', dots, 0.7), c, '#7a6a2a')
    c = mb.mix(mb.rng(z, 0.05, 0.0), c, '#4a3a1c')
    m = mb.done(c, mb.math('ADD', mb.noise(10, 2), mb.math('MULTIPLY', dots, 0.3)), 0.08, 0.01, 0.42)
    assign(ob, m)
    st = stem('pear', 0.045, 0.035, 2.18, 0.32, (0.08, 0.0))
    assign(st, woody_mat('pear_stem'))
    ob = join([ob, st], 'pear')
    ship(ob, 'pear', (0.15, 0.21, 0.15), 0.42)

# ---------------------------------------------------------------- kartof


def potato(name, scale, a, b, spots, dims, seed):
    ob = sphere(name, 24, 14)
    r = random.Random(seed)
    eyes = [Vector((r.uniform(-1, 1), r.uniform(-1, 1), r.uniform(-1, 1))).normalized() for _ in range(7)]
    off = Vector((seed * 3.1, seed * 1.7, 0))

    def pt(c):
        n = c.normalized()
        d = 1 + 0.09 * noise.noise(c * 1.4 + off) + 0.04 * noise.noise(c * 3 + off)
        for e in eyes:
            dd = (n - e).length
            if dd < 0.2:
                d -= 0.05 * (1 - dd / 0.2) ** 2
        return Vector((c.x * scale[0], c.y * scale[1], c.z * scale[2])) * d
    deform(ob, pt)
    mb = NB(name)
    c = mb.mix(mb.noise(3, 5, 0.6, vec=mb.map(loc=off[:])), a, b)
    c = mb.mix(mb.rng(mb.noise(9, 3), 0.55, 0.75, 0, 0.6), c, spots)
    dirt = mb.rng(mb.voronoi(18, feature='F1'), 0, 0.12, 0.5, 0)
    c = mb.mix(dirt, c, '#6b5236')
    m = mb.done(c, mb.math('ADD', mb.noise(22, 6, 0.65), mb.math('MULTIPLY', dirt, 0.8)), 0.25, 0.015, 0.85)
    assign(ob, m)
    ship(ob, name, dims, 0.85)


if want('potato'):
    potato('potato', (1.25, 1.0, 0.82), '#c9a167', '#b68c55', '#9a7444', (0.15, 0.11, 0.12), 1)
if want('potato-fry'):
    potato('potato-fry', (1.45, 0.95, 0.78), '#d9b57c', '#c9a068', '#a8844f', (0.17, 0.11, 0.12), 2)
if want('potato-grill'):
    potato('potato-grill', (1.05, 0.95, 0.85), '#cfa86a', '#b98f58', '#a07a46', (0.12, 0.095, 0.11), 3)
if want('potato-red'):
    potato('potato-red', (1.25, 1.0, 0.85), '#a8473b', '#8e3830', '#c9a070', (0.15, 0.11, 0.12), 4)

# ---------------------------------------------------------------- sarımsaq


if want('garlic'):
    prof = catmull([(0, -0.05), (0.5, 0.0), (0.95, 0.3), (1.0, 0.6), (0.8, 0.95), (0.4, 1.25), (0.16, 1.45), (0.08, 1.7), (0, 1.75)], 3)
    ob = revolve('garlic', prof, 32, lambda th, z: 0.93 + 0.07 * abs(math.cos(4.5 * th)) ** 0.6 + 0.015 * noise.noise(Vector((th * 2, z * 3, 0))))
    mb = NB('garlic')
    x, y, z = mb.xyz()
    # incə bənövşəyi damarlar: meridian boyunca uzanmış səs-küy
    st = mb.noise(4, 4, 0.5, vec=mb.map((9, 9, 0.8)))
    c = mb.mix(mb.rng(st, 0.5, 0.7, 0, 0.75), '#efe7d6', '#b88aa6')
    c = mb.mix(mb.rng(z, 0.1, -0.05), c, '#a58d66')
    c = mb.mix(mb.rng(mb.noise(6, 4), 0.55, 0.7, 0, 0.3), c, '#d9c8a6')
    m = mb.done(c, mb.math('MULTIPLY', st, 0.4), 0.1, 0.01, 0.6)
    assign(ob, m)
    ship(ob, 'garlic', (0.12, 0.13, 0.12), 0.6)

# ---------------------------------------------------------------- qırmızı kələm


if want('red-cabbage'):
    ob = sphere('red-cabbage', 32, 20)
    deform(ob, lambda c: Vector((c.x, c.y, c.z * 0.92)) * (1 + 0.04 * noise.noise(c * 2.2)))
    # xarici yarpaqlar: kiçik qabıq parçaları
    leaves = []
    for i in range(5):
        th = 2 * math.pi * i / 5 + rnd.random() * 0.5
        lf = sphere(f'rc_leaf{i}', 16, 10)

        def lff(c, th=th):
            # yarım kürə qabığı
            return c
        bm = bmesh.new()
        bm.from_mesh(lf.data)
        dirv = Vector((math.cos(th), math.sin(th), -0.25)).normalized()
        kill = [v for v in bm.verts if v.co.normalized().dot(dirv) < 0.45 + 0.08 * math.sin(math.atan2(v.co.y, v.co.x) * 9)]
        bmesh.ops.delete(bm, geom=kill, context='VERTS')
        bm.to_mesh(lf.data)
        bm.free()
        deform(lf, lambda c: Vector((c.x, c.y, c.z * 0.92)) * (1.045 + 0.03 * noise.noise(c * 3)))
        activate(lf)
        m = lf.modifiers.new('s', 'SOLIDIFY')
        m.thickness = 0.02
        bpy.ops.object.modifier_apply(modifier=m.name)
        leaves.append(lf)
    mb = NB('red-cabbage')
    # damarlar aşağıdan yuxarı uzanır: şaquli dartılmış hüceyrə sərhədləri, nazik
    # damarlar: 'ridged' səs-küy, yuxarı uzanır
    vn = mb.noise(2.2, 2, 0.5, vec=mb.map((2.2, 2.2, 0.6)))
    v = mb.rng(mb.math('ABSOLUTE', mb.math('SUBTRACT', vn, 0.5)), 0.0, 0.035, 1, 0)
    c = mb.mix(mb.noise(3, 3), '#4f1d47', '#6a2a62')
    c = mb.mix(mb.math('MULTIPLY', v, 0.75), c, '#a985b2')
    c = mb.mix(mb.rng(mb.noise(1.5, 2), 0.5, 0.8, 0, 0.35), c, '#8a7aa6')
    m = mb.done(c, mb.math('ADD', v, mb.noise(20, 2)), 0.25, 0.015, 0.45)
    assign(ob, m)
    for lf in leaves:
        assign(lf, m)
    ob = join([ob] + leaves, 'red-cabbage')
    ship(ob, 'red-cabbage', (0.23, 0.21, 0.23), 0.45)

# ---------------------------------------------------------------- brokoli


if want('broccoli'):
    # tac: günbəz üzərində ayrı-ayrı çiçəkciklər, hərəsinin öz budağı
    parts = []
    florets = []
    golden = math.pi * (3 - math.sqrt(5))
    N = 26
    for i in range(N):
        t = (i + 0.5) / N
        phi = math.acos(1 - t * 0.95)  # yuxarı yarımkürə
        th = i * golden
        dirv = Vector((math.sin(phi) * math.cos(th), math.sin(phi) * math.sin(th), math.cos(phi)))
        r = rnd.uniform(0.24, 0.33)
        f = sphere(f'br_f{i}', 12, 8)
        off = Vector((rnd.random() * 9, rnd.random() * 9, 0))
        deform(f, lambda c, r=r, off=off: Vector((c.x, c.y, c.z * 0.8 if c.z > 0 else c.z * 0.5)) * r * (1 + 0.12 * noise.noise(c * 3 + off)))
        f.location = dirv * 0.78 + Vector((0, 0, 0.55))
        f.rotation_euler = Vector((0, 0, 1)).rotation_difference(dirv).to_euler()
        florets.append(f)
        br = stem(f'br_b{i}', 0.09, 0.07, 0.0, 1.0, (0, 0), 6)
        br.scale = (1, 1, (dirv * 0.75).length)
        br.location = (0, 0, 0.5)
        br.rotation_euler = Vector((0, 0, 1)).rotation_difference(dirv).to_euler()
        parts.append(br)
    st = revolve('broccoli_stalk', catmull([(0, -0.7), (0.3, -0.7), (0.27, -0.1), (0.3, 0.35), (0.42, 0.6), (0, 0.62)], 2), 12)
    parts.append(st)
    mb = NB('broccoli_crown')
    bud = mb.voronoi(90)
    c = mb.mix(mb.noise(5, 3), '#21481b', '#355f2c')
    c = mb.mix(mb.rng(bud, 0.0, 0.35, 0.75, 0), c, '#0f240c')
    c = mb.mix(mb.rng(mb.noise(2.5, 2), 0.55, 0.75, 0, 0.45), c, '#4c6a40')
    cm = mb.done(c, mb.math('ADD', bud, mb.math('MULTIPLY', mb.voronoi(30), 0.6)), 0.8, 0.02, 0.85)
    for f in florets:
        assign(f, cm)
    sm = NB('broccoli_stalk')
    sc = sm.mix(sm.noise(4, 3, vec=sm.map((3, 3, 0.4))), '#86a955', '#a9c374')
    smat = sm.done(sc, sm.noise(15), 0.1, 0.01, 0.6)
    for p in parts:
        assign(p, smat)
    ob = join(florets + parts, 'broccoli')
    decimate(ob, 3000)
    ship(ob, 'broccoli', (0.2, 0.22, 0.2), 0.8)

# ---------------------------------------------------------------- mini balqabaq


if want('pumpkin-mini'):
    ob = sphere('pumpkin-mini', 40, 18)

    def pk(c):
        th = math.atan2(c.y, c.x)
        rib = 0.88 + 0.12 * abs(math.cos(5 * th)) ** 0.5
        z = c.z * 0.72
        if c.z > 0.75:
            z -= (c.z - 0.75) * 1.0
        if c.z < -0.8:
            z += (-0.8 - c.z) * 0.6
        return Vector((c.x * rib, c.y * rib, z))
    deform(ob, pk)
    mb = NB('pumpkin')
    c = mb.mix(mb.noise(3, 3), '#df6f14', '#f08a22')
    ribs = mb.wave(1, 'X', 0, 0, kind='BANDS')  # yer tutucu
    c = mb.mix(mb.rng(mb.noise(14, 4, vec=mb.map((1, 1, 0.15))), 0.55, 0.75, 0, 0.35), c, '#f6b04a')
    m = mb.done(c, mb.noise(9, 3, vec=mb.map((1, 1, 0.2))), 0.12, 0.01, 0.5)
    assign(ob, m)
    st = revolve('pumpkin_stem', [(0, 0.45), (0.17, 0.45), (0.14, 0.7), (0.12, 0.95), (0.15, 1.02), (0, 1.03)], 6)
    deform(st, lambda c: Vector((c.x + 0.25 * max(0, c.z - 0.5) ** 2, c.y, c.z)))
    assign(st, woody_mat('pumpkin_stem', '#4c5a2a', '#6f7046'))
    ob = join([ob, st], 'pumpkin-mini')
    ship(ob, 'pumpkin-mini', (0.22, 0.17, 0.22), 0.5)

# ---------------------------------------------------------------- uzun tərəvəzlər (y boyunca uzanır)


def lie(ob):
    ob.rotation_euler = (math.pi / 2, 0, 0)


if want('cucumber'):
    prof = catmull([(0, -3.0), (0.55, -2.85), (0.92, -2.2), (1.0, -1.0), (1.0, 1.2), (0.9, 2.4), (0.5, 2.9), (0, 3.0)], 3)
    ob = revolve('cucumber', prof, 18, lambda th, z: 1 + 0.03 * math.cos(6 * th))
    deform(ob, lambda c: Vector((c.x + 0.35 * (c.z / 3) ** 2, c.y, c.z)) + c.normalized() * 0.0)
    mb = NB('cucumber')
    stripes = mb.noise(3, 3, vec=mb.map((5, 5, 0.25)))
    c = mb.mix(mb.rng(stripes, 0.45, 0.65), '#1d4a1f', '#4f8236')
    warts = mb.rng(mb.voronoi(14, vec=mb.map((1, 1, 0.5))), 0, 0.15, 1, 0)
    c = mb.mix(mb.math('MULTIPLY', warts, 0.5), c, '#a7c47a')
    m = mb.done(c, mb.math('ADD', warts, mb.noise(20, 2)), 0.25, 0.02, 0.35)
    assign(ob, m)
    lie(ob)
    ship(ob, 'cucumber', (0.08, 0.08, 0.28), 0.35)

if want('zucchini'):
    prof = catmull([(0, -3.4), (0.6, -3.3), (0.95, -2.8), (1.05, -1.0), (0.95, 1.5), (0.7, 2.9), (0.3, 3.15), (0, 3.2)], 3)
    ob = revolve('zucchini', prof, 18, lambda th, z: 1 + 0.025 * math.cos(5 * th))
    deform(ob, lambda c: Vector((c.x + 0.25 * (c.z / 3.3) ** 2, c.y, c.z)))
    st = revolve('zucchini_stem', [(0, 3.0), (0.32, 3.0), (0.28, 3.45), (0.3, 3.6), (0, 3.62)], 5)
    mb = NB('zucchini')
    spk = mb.rng(mb.voronoi(30, vec=mb.map((1, 1, 0.3))), 0, 0.1, 1, 0)
    c = mb.mix(mb.rng(mb.noise(3, 3, vec=mb.map((5, 5, 0.3))), 0.4, 0.7), '#22421a', '#3c6a2a')
    c = mb.mix(mb.math('MULTIPLY', spk, 0.7), c, '#9fbd78')
    m = mb.done(c, mb.noise(18, 2), 0.06, 0.01, 0.3)
    assign(ob, m)
    assign(st, woody_mat('zucchini_stem', '#5c6b3a', '#8a9358'))
    ob = join([ob, st], 'zucchini')
    lie(ob)
    ship(ob, 'zucchini', (0.09, 0.09, 0.3), 0.3)

if want('carrot'):
    prof = catmull([(0, -3.0), (0.08, -2.9), (0.3, -2.0), (0.6, -0.4), (0.8, 1.2), (0.82, 1.8), (0.6, 2.0), (0, 2.02)], 3)
    ob = revolve('carrot', prof, 16, lambda th, z: 1 + 0.03 * noise.noise(Vector((math.cos(th), math.sin(th), z * 2))))
    deform(ob, lambda c: Vector((c.x + 0.15 * ((c.z - 2) / 5) ** 2, c.y, c.z)))
    tops = [stem(f'carrot_top{i}', 0.07, 0.05, 1.9, 0.5 + rnd.random() * 0.2, (rnd.uniform(-0.25, 0.25), rnd.uniform(-0.25, 0.25)), 6) for i in range(4)]
    for i, t in enumerate(tops):
        t.location = (0.25 * math.cos(i * 1.6), 0.25 * math.sin(i * 1.6), 0)
    mb = NB('carrot')
    rings = mb.wave(9, 'Z', 6, 3)
    c = mb.mix(mb.noise(4, 3), '#e2650f', '#f2852a')
    c = mb.mix(mb.rng(rings, 0.8, 1.0, 0, 0.6), c, '#b8520c')
    m = mb.done(c, rings, 0.25, 0.02, 0.6)
    assign(ob, m)
    lm = leafy_mat('carrot_top', '#3c6b1f', '#567f2c')
    for t in tops:
        assign(t, lm)
    ob = join([ob] + tops, 'carrot')
    lie(ob)
    ship(ob, 'carrot', (0.07, 0.07, 0.26), 0.6)

if want('pepper-carliston'):
    prof = catmull([(0, -3.0), (0.1, -2.85), (0.35, -2.0), (0.7, -0.3), (0.95, 1.2), (1.0, 1.9), (0.7, 2.2), (0.25, 2.25), (0, 2.22)], 3)
    ob = revolve('pepper-carliston', prof, 20, lambda th, z: 1 + 0.06 * math.cos(3 * th) * min(1, (z + 3) / 2))
    deform(ob, lambda c: Vector((c.x + 0.5 * ((c.z - 2.2) / 5.2) ** 2, c.y, c.z)) + Vector((0.04 * noise.noise(c * 1.2), 0, 0)))
    st = stem('pepper', 0.12, 0.08, 2.15, 0.5, (0.15, 0.0), 8)
    mb = NB('pepper')
    c = mb.mix(mb.noise(2, 3, vec=mb.map((1, 1, 0.3))), '#a9c64c', '#cfdb74')
    m = mb.done(c, mb.noise(12, 2), 0.04, 0.01, 0.2)
    assign(ob, m)
    assign(st, leafy_mat('pepper_stem', '#3f6a22', '#577f2c'))
    ob = join([ob, st], 'pepper-carliston')
    lie(ob)
    ship(ob, 'pepper-carliston', (0.075, 0.075, 0.24), 0.22)

if want('greens'):
    # tərxun dəstəsi: sıx, dar uzun yarpaqlar
    parts = []
    for i in range(16):
        a = rnd.uniform(-0.25, 0.25)
        b = rnd.uniform(-0.25, 0.25)
        L = rnd.uniform(2.6, 3.3)
        bx, by = b * 1.6, a * 1.6
        sx, sy = a * 0.35, b * 0.35
        s = stem(f'gr_s{i}', 0.03, 0.02, -1.5, L, (bx, by), 4)
        s.location = (sx, sy, 0)
        parts.append(s)
        for j in range(16):
            t = 0.3 + j * 0.044
            z = -1.5 + L * t
            fx = sx + bx * t ** 2
            fy = sy + by * t ** 2
            th = rnd.uniform(0, 2 * math.pi)
            ll = rnd.uniform(0.5, 0.75) * (1.15 - t * 0.45)
            ww = rnd.uniform(0.035, 0.05)
            d = Vector((math.cos(th), math.sin(th), 1.6)).normalized()
            side = Vector((-math.sin(th), math.cos(th), 0)) * ww
            p0 = Vector((fx, fy, z))
            p1 = p0 + d * ll * 0.45 + side
            p2 = p0 + d * ll + Vector((0, 0, -0.08))
            p3 = p0 + d * ll * 0.45 - side
            parts.append(mesh_obj(f'gr_l{i}_{j}', [p0[:], p1[:], p2[:], p3[:]], [(0, 1, 2, 3)]))
    band = revolve('gr_band', [(0, -1.05), (0.2, -1.05), (0.2, -0.95), (0, -0.95)], 10)
    lm = leafy_mat('greens', '#2c6420', '#4d8a30', 0.55)
    lm.use_backface_culling = False
    for p in parts:
        assign(p, lm)
    bm = NB('greens_band')
    assign(band, bm.done('#c81d25', None, rough=0.4))
    ob = join(parts + [band], 'greens')
    lie(ob)
    ship(ob, 'greens', (0.11, 0.08, 0.3), 0.55, double=True)

# ---------------------------------------------------------------- banan istiqaməti

if 'banana' in DONE:
    ob = DONE['banana']
    fit(ob, 0.36, 0.22, 0.29)
    print('[ok] banana:', tris(ob), 'tris')

# ---------------------------------------------------------------- ixrac

for o in list(SC.objects):
    if o.name not in DONE:
        bpy.data.objects.remove(o)
kw = dict(filepath=OUT, export_format='GLB', use_selection=False, export_apply=True, export_yup=True,
          export_animations=False, export_extras=False, export_cameras=False, export_lights=False)
try:
    bpy.ops.export_scene.gltf(export_image_format='JPEG', export_jpeg_quality=84, **kw)
except TypeError as e:
    print('jpeg opts', e)
    bpy.ops.export_scene.gltf(export_image_format='JPEG', **kw)
print('[export]', OUT)

# ---------------------------------------------------------------- önizləmə
names = sorted(DONE)
cols = 7
for i, n in enumerate(names):
    DONE[n].location = ((i % cols) * 0.36, 0, -(i // cols) * 0.36)
    DONE[n].rotation_euler = (0, 0, 0.5)
rows = (len(names) + cols - 1) // cols
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
SC.collection.objects.link(cam)
cam.data.type = 'ORTHO'
cam.data.ortho_scale = max(cols * 0.36, rows * 0.36 * 1.8) + 0.1
cx, cz = (cols - 1) * 0.36 / 2, -(rows - 1) * 0.36 / 2 + 0.08
cam.location = (cx, -3, cz + 1.2)
cam.rotation_euler = (math.radians(68), 0, 0)
SC.camera = cam
sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN'))
sun.data.energy = 3.5
sun.rotation_euler = (math.radians(50), math.radians(-20), math.radians(-30))
SC.collection.objects.link(sun)
w = bpy.data.worlds.new('w')
w.use_nodes = True
bg = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND')
bg.inputs['Color'].default_value = (0.55, 0.55, 0.58, 1)
bg.inputs['Strength'].default_value = 0.9
SC.world = w
try:
    SC.view_settings.view_transform = 'Standard'
except TypeError as e:
    print(e)
SC.render.resolution_x = 2000
SC.render.resolution_y = int(2000 * rows / cols * 1.0 / 1.0 * 0.62) + 120
SC.cycles.samples = 24
SC.render.filepath = PREVIEW
bpy.ops.render.render(write_still=True)
print('[preview]', PREVIEW)
