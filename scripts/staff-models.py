"""
Kassir NPC-lərini MPFB (MakeHuman, CC0 asset-lər) ilə yaradır, pozaya qoyur və GLB-yə ixrac edir.
İşlətmə: blender -b --python scripts/staff-models.py -- public/models/staff.glb <önizləmə qovluğu>
Tələb: Blender 5.x, MPFB əlavəsi və MakeHuman CC0 asset paketi (Library Settings → Load pack).
"""
import sys, os, math
import bpy
from mathutils import Vector, Euler

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = argv[0] if argv else os.path.join(os.path.dirname(__file__), 'staff.glb')
PREV = argv[1] if len(argv) > 1 else os.path.dirname(__file__)

from bl_ext.blender_org.mpfb.services.humanservice import HumanService
from bl_ext.blender_org.mpfb.services.objectservice import ObjectService

# boş səhnə
for o in list(bpy.data.objects):
    bpy.data.objects.remove(o, do_unlink=True)

BRAND_RED = (0.68, 0.012, 0.016, 1)  # #d71920 xətti
BRAND_YEL = (1.0, 0.64, 0.05, 1)     # #ffd23f xətti

CHARS = [
    dict(
        name='CashierF',
        phenotype=dict(gender=0.0, age=0.42, muscle=0.5, weight=0.52, proportions=0.6, height=0.62, cupsize=0.5, firmness=0.5,
                       race=dict(asian=0.15, caucasian=0.75, african=0.1)),
        proxy='female_generic/female_generic.proxy',
        skin='young_caucasian_female/young_caucasian_female.mhmat',
        hair='ponytail01/ponytail01.mhclo',
        eyebrows='eyebrow010/eyebrow010.mhclo',
        eyes_mat='brown',
        clothes=['namuhekam_male_polo_shirt/namuhekam_male_polo_shirt.mhclo',
                 'mindfront_male_trousers_1/mindfront_male_trousers_1.mhclo',
                 'shoes01/shoes01.mhclo'],
        x=-0.6,
    ),
    dict(
        name='WorkerM',
        phenotype=dict(gender=1.0, age=0.45, muscle=0.55, weight=0.55, proportions=0.6, height=0.55, cupsize=0.5, firmness=0.5,
                       race=dict(asian=0.15, caucasian=0.75, african=0.1)),
        proxy='male_generic/male_generic.proxy',
        skin='young_caucasian_male/young_caucasian_male.mhmat',
        hair='short02/short02.mhclo',
        eyebrows='eyebrow001/eyebrow001.mhclo',
        eyes_mat='brownlight',
        clothes=['namuhekam_male_polo_shirt/namuhekam_male_polo_shirt.mhclo',
                 'mindfront_male_trousers_1/mindfront_male_trousers_1.mhclo',
                 'shoes01/shoes01.mhclo'],
        x=0.6,
    ),
    dict(
        name='CashierF2',
        phenotype=dict(gender=0.0, age=0.36, muscle=0.45, weight=0.58, proportions=0.55, height=0.55, cupsize=0.55, firmness=0.5,
                       race=dict(asian=0.1, caucasian=0.8, african=0.1)),
        proxy='female_generic/female_generic.proxy',
        skin='young_caucasian_female2/young_caucasian_female2.mhmat',
        hair='rehmanpolanski_hair_bun_brown/rehmanpolanski_hair_bun_brown.mhclo',
        eyebrows='eyebrow004/eyebrow004.mhclo',
        clothes=['namuhekam_male_polo_shirt/namuhekam_male_polo_shirt.mhclo',
                 'mindfront_male_trousers_1/mindfront_male_trousers_1.mhclo',
                 'shoes01/shoes01.mhclo'],
        x=-1.8,
    ),
    dict(
        name='CashierM',
        phenotype=dict(gender=1.0, age=0.62, muscle=0.5, weight=0.66, proportions=0.5, height=0.5, cupsize=0.5, firmness=0.5,
                       race=dict(asian=0.1, caucasian=0.8, african=0.1)),
        proxy='male_generic/male_generic.proxy',
        skin='middleage_caucasian_male/middleage_caucasian_male.mhmat',
        hair='short04/short04.mhclo',
        eyebrows='eyebrow001/eyebrow001.mhclo',
        clothes=['namuhekam_male_polo_shirt/namuhekam_male_polo_shirt.mhclo',
                 'mindfront_male_trousers_1/mindfront_male_trousers_1.mhclo',
                 'shoes01/shoes01.mhclo'],
        x=1.8,
    ),
]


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


exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "staff-models-pose-export.py"), encoding="utf-8").read())
