"""
MPFB (MakeHuman, CC0 asset-lər) ilə personaj qurur, qolları təbii pozaya salıb rest-pose kimi bişirir,
teksturaları kiçildir, önizləmə çəkir və Draco ilə GLB-yə ixrac edir.
Birbaşa işlədilmir: staff-models.py və shopper-models.py bu faylı CHARS, OUT, PREV (və istəyə görə TINTS, HAIR_TINTS) ilə çağırır.
"""
import numpy as np
from mathutils import Matrix, Vector, Quaternion
from bl_ext.blender_org.mpfb.services.humanservice import HumanService
from bl_ext.blender_org.mpfb.services.objectservice import ObjectService

# boş səhnə
for o in list(bpy.data.objects):
    bpy.data.objects.remove(o, do_unlink=True)

def human_info(c):
    return {
        'name': c['name'],
        'phenotype': c['phenotype'],
        'rig': 'game_engine',
        'eyes': 'low-poly/low-poly.mhclo',
        'eyebrows': c['eyebrows'],
        'eyelashes': 'eyelashes01/eyelashes01.mhclo',
        'tongue': '',
        'teeth': '',
        'hair': c['hair'],
        'proxy': c['proxy'],
        'targets': [],
        'clothes': c['clothes'],
        'clothes_material_type': 'GAMEENGINE',
        'skin_mhmat': c['skin'],
        'skin_material_type': 'GAMEENGINE',
        'eyes_material_type': 'GAMEENGINE',
        'eyes_material_settings': {},
        'skin_material_settings': {},
        'expressions': [],
    }


settings = HumanService.get_default_deserialization_settings()
settings['subdiv_levels'] = 0
settings['override_clothes_model'] = 'GAMEENGINE'
settings['override_eyes_model'] = 'GAMEENGINE'

built = []
for c in CHARS:
    bm = HumanService.deserialize_from_dict(human_info(c), settings)
    rig = ObjectService.find_object_of_type_amongst_nearest_relatives(bm, 'Skeleton')
    print('BUILT', c['name'], bm.name, rig.name if rig else None)
    built.append((c, bm, rig))


view = bpy.context.view_layer


def select_only(objs, active=None):
    for o in bpy.context.selected_objects:
        o.select_set(False)
    for o in objs:
        o.select_set(True)
    view.objects.active = active or (objs[0] if objs else None)


# ---------- 1. əsas bədən meşi silinir (proksi qalır), obyekt adları sadələşir ----------
for c, bm, rig in built:
    bpy.data.objects.remove(bm, do_unlink=True)
for o in list(bpy.data.objects):
    if o.type == 'MESH' and o.parent is None:
        bpy.data.objects.remove(o, do_unlink=True)  # başlanğıc kub və s.

# ---------- 2. poza: A-pozadan qollar aşağı, dirsək bir az bükülü ----------
def aim(rig, name, direction):
    pb = rig.pose.bones[name]
    view.update()
    head = pb.head.copy()
    cur = (pb.tail - pb.head).normalized()
    q = cur.rotation_difference(Vector(direction).normalized())
    pb.matrix = Matrix.Translation(head) @ q.to_matrix().to_4x4() @ Matrix.Translation(-head) @ pb.matrix
    view.update()


def turn(rig, name, axis, angle):
    """sümüyü armatur fəzasındakı ox ətrafında öz başı üzərində fırladır"""
    pb = rig.pose.bones[name]
    view.update()
    head = pb.head.copy()
    q = Quaternion(Vector(axis).normalized(), angle)
    pb.matrix = Matrix.Translation(head) @ q.to_matrix().to_4x4() @ Matrix.Translation(-head) @ pb.matrix
    view.update()


for c, bm, rig in built:
    select_only([rig])
    bpy.ops.object.mode_set(mode='POSE')
    for s in (1, -1):  # l: +x, r: -x ; irəli: -y
        side = 'l' if s == 1 else 'r'
        aim(rig, f'upperarm_{side}', (s * 0.14, -0.04, -1.0))
        aim(rig, f'lowerarm_{side}', (s * 0.10, -0.42, -1.0))
        # ovuc bud tərəfə baxsın
        aim(rig, f'hand_{side}', (s * 0.08, -0.25, -1.0))
        # barmaqlar: təbii, azca bükülü
        for f in ('index', 'middle', 'ring', 'pinky'):
            for j, ang in ((1, 0.18), (2, 0.32), (3, 0.22)):
                pb = rig.pose.bones[f'{f}_0{j}_{side}']
                view.update()
                d = (pb.tail - pb.head).normalized()
                # bükülmə oxu: barmaq istiqaməti × çiyin oxu (x)
                ax = d.cross(Vector((s, 0, 0)))
                if ax.length > 1e-4:
                    turn(rig, pb.name, ax, ang)
    bpy.ops.object.mode_set(mode='OBJECT')

    # pozanı meşlərə bişir və rest-pose et
    kids = [o for o in rig.children if o.type == 'MESH']
    for o in kids:
        select_only([o])
        for m in list(o.modifiers):
            if m.type in ('ARMATURE', 'MASK'):
                bpy.ops.object.modifier_apply(modifier=m.name)
    select_only([rig])
    bpy.ops.object.mode_set(mode='POSE')
    bpy.ops.pose.armature_apply(selected=False)
    bpy.ops.object.mode_set(mode='OBJECT')
    for o in kids:
        mod = o.modifiers.new('Armature', 'ARMATURE')
        mod.object = rig
        # armatur birinci olsun (mask-lardan əvvəl)
        select_only([o])
        bpy.ops.object.modifier_move_to_index(modifier=mod.name, index=0)

# ---------- 3. mask modifikatorları tətbiq olunur (paltarın altında qalan dəri silinir) ----------
for o in list(bpy.data.objects):
    if o.type != 'MESH':
        continue
    select_only([o])
    for m in list(o.modifiers):
        if m.type == 'MASK':
            bpy.ops.object.modifier_apply(modifier=m.name)
    # lazımsız vertex qrupları: yalnız deform sümüklər qalır
    rig = o.parent
    bones = set(b.name for b in rig.data.bones) if rig and rig.type == 'ARMATURE' else set()
    for vg in list(o.vertex_groups):
        if vg.name not in bones:
            o.vertex_groups.remove(vg)

# ---------- 4. polo brend rənginə boyanır, teksturalar kiçildilir ----------
def recolor(img, rgb):
    w, h = img.size
    px = np.array(img.pixels[:], dtype=np.float32).reshape(-1, 4)
    lum = px[:, 0] * 0.2126 + px[:, 1] * 0.7152 + px[:, 2] * 0.0722
    ref = np.percentile(lum[px[:, 3] > 0.5], 70) if (px[:, 3] > 0.5).any() else lum.mean()
    k = np.clip(lum / max(ref, 1e-3), 0, 1.25)
    for i in range(3):
        px[:, i] = np.clip(rgb[i] * k, 0, 1)
    img.pixels[:] = px.ravel()
    img.update()


# geyim rəngləri: material adındakı açar → (rəng, tekstura ölçüsü). Çağıran skript TINTS verə bilər.
# standart – işçi forması: qırmızı polo, tünd göy-qara şalvar, qara ayaqqabı (eyni tekstura bütün personajlarda paylaşılır)
if 'TINTS' not in globals():
    TINTS = {'polo_shirt': (BRAND_RED, 1024), 'trousers': ((0.022, 0.026, 0.04), 1024), 'shoes': ((0.02, 0.02, 0.022), 512)}
recolored = {}
for mat in bpy.data.materials:
    if not mat.node_tree:
        continue
    key = next((k for k in TINTS if k in mat.name), None)
    if not key:
        continue
    tint, size = TINTS[key]
    for n in mat.node_tree.nodes:
        if n.type != 'TEX_IMAGE' or not n.image or 'nrm' in n.image.name.lower() or 'norm' in n.image.name.lower():
            continue
        src = n.image.name
        if src not in recolored:
            img = n.image.copy()
            img.name = key + '_col'
            img.scale(size, size)
            recolor(img, tint)
            recolored[src] = img
        n.image = recolored[src]

# saç tonu: tekstura adındakı açar → rəng vurğusu (alfa toxunulmaz qalır). Standart – tünd şabalıdı.
if 'HAIR_TINTS' not in globals():
    HAIR_TINTS = {k: (0.30, 0.24, 0.21) for k in ('ponytail01_diffuse', 'short02_diffuse', 'short04_diffuse', 'Hair_bun_brown')}
for img in bpy.data.images:
    key = next((k for k in HAIR_TINTS if k in img.name), None)
    if key:
        if img.size[0] > 1024:
            img.scale(1024, 1024)
        px = np.array(img.pixels[:], dtype=np.float32).reshape(-1, 4)
        m = HAIR_TINTS[key]
        if len(m) == 4:  # (r, g, b, 'grey'): ağarmış saç – əvvəl boz tona salınır
            g = px[:, 0] * 0.3 + px[:, 1] * 0.59 + px[:, 2] * 0.11
            g = np.clip(g / max(np.percentile(g[px[:, 3] > 0.5], 85), 1e-3), 0.25, 1.3)
            px[:, 0] = g; px[:, 1] = g; px[:, 2] = g
        px[:, 0] *= m[0]; px[:, 1] *= m[1]; px[:, 2] *= m[2]
        px = np.clip(px, 0, 1)
        img.pixels[:] = px.ravel()
        img.update()

LIMIT = {'skin': 1024, 'default': 512}
for img in bpy.data.images:
    if img.size[0] == 0:
        continue
    lim = LIMIT['skin'] if ('diffuse' in img.name and ('lightskinned' in img.name)) else 1024 if img.name.endswith('_col') else LIMIT['default']
    if 'eye.png' in img.name:
        lim = 256
    if img.size[0] > lim:
        img.scale(lim, lim)

# materiallar: hashed → glTF-də alpha clip/blend; dəri və paltarlar opaq olsun
for mat in bpy.data.materials:
    hair_names = [os.path.basename(c['hair']).split('.')[0] for c in CHARS]
    opaque = not any(k in mat.name for k in ('eyebrow', 'eyelashes', 'hair', *hair_names))
    if hasattr(mat, 'surface_render_method'):
        mat.surface_render_method = 'DITHERED'
    if opaque and mat.node_tree:
        for n in mat.node_tree.nodes:
            if n.type == 'BSDF_PRINCIPLED':
                a = n.inputs.get('Alpha')
                for l in list(a.links):
                    mat.node_tree.links.remove(l)
                a.default_value = 1.0
    if mat.node_tree:
        for n in mat.node_tree.nodes:
            if n.type == 'BSDF_PRINCIPLED':
                n.inputs['Roughness'].default_value = 0.62 if 'body' in mat.name else 0.8
                sp = n.inputs.get('Specular IOR Level')
                if sp: sp.default_value = 0.35

# ---------- 5. personajlar yan-yana: önizləmə üçün; ixracda hər biri mərkəzdə ----------
for c, _, rig in built:
    rig.location.x = c['x']

# ---------- 6. önizləmə renderi ----------
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 48
scene.cycles.device = 'CPU'
scene.render.resolution_x, scene.render.resolution_y = 900, 1000
scene.render.film_transparent = False
world = bpy.data.worlds.new('W'); scene.world = world
world.use_nodes = True
world.node_tree.nodes['Background'].inputs[0].default_value = (0.8, 0.82, 0.86, 1)
world.node_tree.nodes['Background'].inputs[1].default_value = 0.6
ld = bpy.data.lights.new('key', 'AREA'); ld.energy = 600; ld.size = 3
lo = bpy.data.objects.new('key', ld); scene.collection.objects.link(lo)
lo.location = (1.5, -3, 3.2); lo.rotation_euler = (math.radians(50), 0, math.radians(25))
cam_d = bpy.data.cameras.new('cam'); cam_d.lens = 50
cam = bpy.data.objects.new('cam', cam_d); scene.collection.objects.link(cam)
scene.camera = cam


def shot(name, loc, target):
    cam.location = loc
    d = Vector(target) - Vector(loc)
    cam.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    scene.render.filepath = os.path.join(PREV, name)
    bpy.ops.render.render(write_still=True)


scene.render.resolution_x = 1500; shot('prev_full.png', (0, -7.2, 1.0), (0, 0, 0.88))
scene.render.resolution_x, scene.render.resolution_y = 1000, 600
for c, _, rig in built:
    hz = rig.pose.bones['head'].tail.z if False else (rig.matrix_world @ rig.data.bones['head'].head_local).z + 0.08
    shot(f"prev_face_{c['name']}.png", (c['x'] + 0.25, -1.1, hz + 0.05), (c['x'], 0, hz - 0.1))

# ---------- 7. ixrac ----------
for c, _, rig in built:
    rig.location.x = 0
    rig.name = c['name']
    for o in rig.children:
        if o.type == 'MESH':
            part = o.name.split('.')[-1]
            o.name = f"{c['name']}_{part}"
for o in [o for o in bpy.data.objects if o.type in ('LIGHT', 'CAMERA')]:
    bpy.data.objects.remove(o, do_unlink=True)

select_only([o for o in bpy.data.objects if o.type in ('MESH', 'ARMATURE')])
bpy.ops.export_scene.gltf(
    filepath=OUT, export_format='GLB', use_selection=True, export_apply=True,
    export_skins=True, export_animations=False, export_morph=False,
    export_image_format='WEBP', export_image_quality=82,
    export_yup=True, export_texcoords=True, export_normals=True,
    export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=7,
    export_draco_position_quantization=14, export_draco_normal_quantization=10, export_draco_texcoord_quantization=12,
)
print('EXPORTED', OUT, os.path.getsize(OUT))

