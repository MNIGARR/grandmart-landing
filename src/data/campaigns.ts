import { PRODUCTS, productsOf } from '@/data/products';
import { discountPct } from '@/lib/format';
import { weekRange } from '@/lib/week';
import type { ActionId, Product } from '@/types';

export type CampaignKind = 'discount' | 'seasonal' | 'card';

export interface Campaign {
  id: string;
  kind: CampaignKind;
  /** Kartın və dialoqun əsas rəngi */
  tone: string;
  badge: string;
  title: string;
  text: string;
  /** Örtük şəklinin məhsul id-si */
  cover: string;
  /** Endirim faizi əvəzinə göstərilən böyük yazı (endirim olmayan kampaniyalar üçün) */
  big?: string;
  period: () => string;
  products: () => Product[];
  terms: readonly string[];
  cta: { label: string; action: ActionId };
}

export const CAMPAIGN_FILTERS: readonly { kind: CampaignKind | 'all'; label: string }[] = [
  { kind: 'all', label: 'Hamısı' },
  { kind: 'discount', label: 'Endirimlər' },
  { kind: 'seasonal', label: 'Mövsümi' },
  { kind: 'card', label: 'Kart və biznes' }
];

export const CAMPAIGNS: readonly Campaign[] = [
  {
    id: 'weekly', kind: 'discount', tone: '#c2410c', badge: 'Həftəlik', cover: 'coffee',
    title: 'Həftənin endirimləri',
    text: 'Hər həftə yenilənən qiymətlər: seçilmiş məhsullarda 21%-dək endirim.',
    period: weekRange,
    products: () => PRODUCTS.filter((p) => p.old).sort((a, b) => discountPct(b) - discountPct(a)),
    terms: [
      'Endirimli qiymətlər həftənin son günü, bazar günü saat 23:59-dək keçərlidir.',
      'Qiymət həm filialda, həm də onlayn sifarişdə eyni tətbiq olunur.',
      'Məhsul qalığı filiallara görə fərqlənə bilər; kampaniya qalıq bitənədək davam edir.',
      'Endirimlər Megastore Kart keşbeki ilə birləşir.'
    ],
    cta: { label: 'Bütün endirimli məhsullar', action: 'sale' }
  },
  {
    id: 'newyear', kind: 'seasonal', tone: '#a50f15', badge: 'Mövsümi', cover: 'orange',
    title: 'Bayram süfrəsi',
    text: 'Meyvə, şirniyyat, bal və içkilərdə bayram qiymətləri.',
    period: () => '1 – 31 dekabr',
    products: () => productsOf(['orange', 'chocolate', 'honey', 'juice', 'cheese', 'coffee']),
    terms: [
      'Kampaniya 31 dekabr 23:59-dək keçərlidir.',
      'Bir çeşiddən 1 müştəriyə 10 ədədədək məhdudiyyət tətbiq oluna bilər.',
      'Qablaşdırma və görünüş şəkildən fərqlənə bilər.'
    ],
    cta: { label: 'Bayram məhsullarına bax', action: 'cat:grocery' }
  },
  {
    id: 'card', kind: 'card', tone: '#1d4ed8', badge: 'Kart sahiblərinə', cover: 'tea', big: '3% keşbek',
    title: 'Hər alışdan 3% keşbek',
    text: 'Megastore Kartı ilə hər ödənişdən bonus qazanın, növbəti alışda xərcləyin.',
    period: () => 'Daimi',
    products: () => productsOf(['coffee', 'tea', 'honey', 'chocolate']),
    terms: [
      'Keşbek ödənişdən dərhal sonra bonus balansına yazılır.',
      '1 bonus = 1 qəpik; balans kassada ödənişin istənilən hissəsinə sərf edilə bilər.',
      'Siqaret, alkoqol və kampaniyadan kənar məhsullarda keşbek verilmir.',
      'Kart pulsuzdur və istənilən kassada şəxsiyyət vəsiqəsi ilə verilir.'
    ],
    cta: { label: 'Kart haqqında', action: 'loyalty' }
  },
  {
    id: 'fresh', kind: 'seasonal', tone: '#c8161d', badge: 'Hər gün', cover: 'tomato', big: 'Hər gün təzə',
    title: 'Təzə meyvə və tərəvəz',
    text: 'Qış vitaminləri: Lənkəran portağalı, Quba alması və istixana tərəvəzləri hər gün təzə partiya ilə.',
    period: () => 'Dekabr boyu',
    products: () => PRODUCTS.filter((p) => p.cat === 'produce'),
    terms: [
      'Təzə məhsullar hər səhər filiallara çatdırılır.',
      'Çəkili məhsulların qiyməti 1 kq üzrə göstərilir; kassada faktiki çəkiyə görə hesablanır.',
      'Keyfiyyətə narazılıq olarsa, qəbzlə dəyişdirilir.'
    ],
    cta: { label: 'Meyvə-Tərəvəz rəfinə keç', action: 'cat:produce' }
  },
  {
    id: 'home', kind: 'discount', tone: '#0e7490', badge: 'Ev qayğısı', cover: 'sponge',
    title: 'Ev və şəxsi baxım',
    text: 'Təmizlik və gigiyena məhsullarında həftəlik endirimlər.',
    period: () => 'Dekabr boyu',
    products: () => PRODUCTS.filter((p) => p.cat === 'home' || p.cat === 'care'),
    terms: [
      'Endirim işarəsi olan məhsullara tətbiq olunur.',
      '2 və daha çox ədəd alışda əlavə endirim yoxdur; qiymət artıq endirimlidir.',
      'Dəstlər və ədədlə satılan məhsullar qablaşdırma vahidinə görə qiymətləndirilir.'
    ],
    cta: { label: 'Ev və Təmizlik rəfinə keç', action: 'cat:home' }
  },
  {
    id: 'b2b', kind: 'card', tone: '#7c2d12', badge: 'Biznes üçün', cover: 'rice', big: 'Topdan qiymət',
    title: 'Topdan alışda pilləli endirim',
    text: 'Restoran, kafe və ofislər üçün həcmə görə endirim və çatdırılma.',
    period: () => 'Daimi',
    products: () => productsOf(['rice', 'pasta', 'water', 'juice']),
    terms: [
      'Endirim dərəcəsi sifariş həcminə görə menecerlə razılaşdırılır.',
      'Çatdırılma Bakı, Sumqayıt və Gəncədə obyektə qədər həyata keçirilir.',
      'Rəsmi müqavilə, elektron qaimə və ƏDV hesab-fakturası verilir.'
    ],
    cta: { label: 'Əməkdaşlıq sorğusu göndər', action: 'b2b' }
  }
];

/** Kartdakı böyük yazı: "−21%-dək" və ya kampaniyanın öz yazısı */
export function campaignHeadline(c: Campaign, products: Product[]): string | null {
  if (c.big) return c.big;
  const d = products.filter((p) => p.old).map(discountPct);
  return d.length ? `−${Math.max(...d)}%-dək` : null;
}
