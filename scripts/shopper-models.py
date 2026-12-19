"""
Marketdə alış-veriş edən NPC-ləri (alıcıları) MPFB (MakeHuman, CC0 asset-lər) ilə yaradır və GLB-yə ixrac edir.
İşlətmə: blender -b --python scripts/shopper-models.py -- public/models/shoppers.glb <önizləmə qovluğu>
Tələb: Blender 5.x, MPFB əlavəsi və MakeHuman CC0 asset paketi (Library Settings → Load pack).
Geyimlər işçi formasından (qırmızı polo) seçilərək fərqlənir; loqolu köynəklərdən istifadə olunmur.
"""
import sys, os, math
import bpy

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = argv[0] if argv else os.path.join(os.path.dirname(__file__), 'shoppers.glb')
PREV = argv[1] if len(argv) > 1 else os.path.dirname(__file__)

RACE = dict(asian=0.1, caucasian=0.8, african=0.1)

CHARS = [
    dict(
        name='ShopperF1',  # gənc qadın: firuzəyi sviter, göy cins, balet ayaqqabısı
        phenotype=dict(gender=0.0, age=0.32, muscle=0.45, weight=0.45, proportions=0.65, height=0.6, cupsize=0.5, firmness=0.55, race=RACE),
        proxy='female_generic/female_generic.proxy',
        skin='young_caucasian_female/young_caucasian_female.mhmat',
        hair='long01/long01.mhclo',
        eyebrows='eyebrow010/eyebrow010.mhclo',
        clothes=['toigo_fisherman_sweater/toigo_fisherman_sweater.mhclo',
                 'mindfront_male_trousers_1/mindfront_male_trousers_1.mhclo',
                 'toigo_ballet_flats/toigo_ballet_flats.mhclo'],
        x=-1.8,
    ),
    dict(
        name='ShopperM1',  # gənc kişi: zolaqlı köynək, cins
        phenotype=dict(gender=1.0, age=0.38, muscle=0.55, weight=0.5, proportions=0.6, height=0.6, cupsize=0.5, firmness=0.5, race=RACE),
        proxy='male_generic/male_generic.proxy',
        skin='young_caucasian_male2/young_caucasian_male2.mhmat',
        hair='short02/short02.mhclo',
        eyebrows='eyebrow001/eyebrow001.mhclo',
        clothes=['male_casualsuit03/male_casualsuit03.mhclo', 'shoes03/shoes03.mhclo'],
        x=-0.6,
    ),
    dict(
        name='ShopperF2',  # orta yaşlı qadın: açıq qəhvəyi palto, botilyon
        phenotype=dict(gender=0.0, age=0.62, muscle=0.4, weight=0.66, proportions=0.5, height=0.5, cupsize=0.6, firmness=0.4, race=RACE),
        proxy='female_generic/female_generic.proxy',
        skin='middleage_caucasian_female/middleage_caucasian_female.mhmat',
        hair='toigo_curled_under_bob/toigo_curled_under_bob.mhclo',
        eyebrows='eyebrow004/eyebrow004.mhclo',
        clothes=['punkduck_female_tight_jeans/punkduck_female_tight_jeans.mhclo',
                 'punkduck_winter_coat/punkduck_winter_coat.mhclo',
                 'toigo_ankle_boots_female/toigo_ankle_boots_female.mhclo'],
        x=0.6,
    ),
    dict(
        name='ShopperM2',  # yaşlı kişi: ağarmış saç, pencək, cins
        phenotype=dict(gender=1.0, age=0.85, muscle=0.4, weight=0.62, proportions=0.45, height=0.45, cupsize=0.5, firmness=0.4, race=RACE),
        proxy='male_generic/male_generic.proxy',
        skin='old_caucasian_male/old_caucasian_male.mhmat',
        hair='short01/short01.mhclo',
        eyebrows='eyebrow001/eyebrow001.mhclo',
        clothes=['male_casualsuit05/male_casualsuit05.mhclo', 'shoes05/shoes05.mhclo'],
        x=1.8,
    ),
]

# geyim rəngləri (xətti RGB): sviter firuzəyi, palto açıq qəhvəyi (dəvə yunu)
TINTS = {
    'fisherman_sweater': ((0.03, 0.2, 0.19), 512),
    'winter_coat': ((0.42, 0.24, 0.1), 512),
    'male_trousers': ((0.07, 0.12, 0.24), 512),
    'ankle_boots': ((0.06, 0.03, 0.02), 256),
}
# saç tonu: tünd şabalıdı; yaşlı kişidə ağarmış (boz) saç
HAIR_TINTS = {
    'long01_diffuse': (0.3, 0.22, 0.18),
    'GingerHair': (0.55, 0.5, 0.5),
    'short02_diffuse': (0.5, 0.38, 0.3),
    'short01_diffuse': (0.62, 0.61, 0.6, 'grey'),
}

exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "mpfb-characters.py"), encoding="utf-8").read())
