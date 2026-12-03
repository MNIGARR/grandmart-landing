import type { Slide } from '@/types';

export const SLIDES: readonly Slide[] = [
  {
    tag: 'Yeni il kampaniyası',
    title: 'Bayram süfrəsi Grandmart-dan',
    text: 'Meyvə, şirniyyat, bal və içkilərdə 21%-dək endirim. Təklif 31 dekabradək keçərlidir.',
    photos: ['orange', 'chocolate', 'honey'],
    cta: { label: 'Kampaniyalara bax', action: 'deals' },
    cta2: { label: 'Oyun oyna', action: 'virtual' },
    gradient: 'linear-gradient(120deg, #145c2b 0%, #1c7c3b 45%, #2f9e44 100%)'
  },
  {
    tag: 'Qış vitaminləri',
    title: 'Hər səhər təzə sitrus və tərəvəz',
    text: 'Lənkəran portağalı, Quba alması və istixana tərəvəzləri hər gün yeni partiya ilə rəflərdə.',
    photos: ['apple', 'tomato', 'banana'],
    cta: { label: 'Meyvə-Tərəvəz rəfi', action: 'cat:produce' },
    cta2: { label: 'Kampaniyalara bax', action: 'deals' },
    gradient: 'linear-gradient(120deg, #9c3a0a 0%, #d9480f 50%, #f08c00 100%)'
  },
  {
    tag: 'Ev qayğısı',
    title: 'Evdə isti, təmiz və rahat qış',
    text: 'Ev və təmizlik məhsullarında həftəlik endirimlər. Grandmart Kart ilə hər alışdan 3% keşbek qazanın.',
    photos: ['towel', 'sponge', 'detergent'],
    cta: { label: 'Ev və Təmizlik', action: 'cat:home' },
    cta2: { label: 'Grandmart Kart', action: 'loyalty' },
    gradient: 'linear-gradient(120deg, #0b4f6c 0%, #0b6e75 50%, #1d5fae 100%)'
  }
];
