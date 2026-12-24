import { OZIO } from '@/data/brand';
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
  /** Verilərsə, örtük şəkli əvəzinə bu şəkil (məs. ağ loqo) göstərilir: public/ altında ünvan */
  logo?: string;
  /** Endirim faizi əvəzinə göstərilən böyük yazı (endirim olmayan kampaniyalar üçün); boş sətir – heç nə göstərmə */
  big?: string;
  period: () => string;
  products: () => Product[];
  terms: readonly string[];
  /** Dialoqun əsas düyməsi: saytdakı əməliyyat (action) və ya xarici sayt (href – yeni pəncərədə açılır) */
  cta: { label: string; action: ActionId } | { label: string; href: string };
}

export const CAMPAIGN_FILTERS: readonly { kind: CampaignKind | 'all'; label: string }[] = [
  { kind: 'all', label: 'Hamısı' },
  { kind: 'discount', label: 'Endirimlər' },
  { kind: 'seasonal', label: 'Mövsümi təkliflər' },
  { kind: 'card', label: 'Ozio və biznes' }
];

/** Həftəlik kampaniyanın ən böyük faizi: mətndə və kartdakı "−N%-dək" yazısında eyni rəqəm görünsün */
const WEEKLY_MAX = Math.max(...PRODUCTS.filter((p) => p.old).map(discountPct));

export const CAMPAIGNS: readonly Campaign[] = [
  {
    id: 'weekly', kind: 'discount', tone: '#d71920', badge: 'Həftəlik təklif', cover: 'nescafe-classic-jar',
    title: 'Həftənin endirimləri',
    text: `Hər həftə yenilənən təkliflər: seçilmiş məhsullara ${WEEKLY_MAX}%-dək endirim!`,
    period: weekRange,
    products: () => PRODUCTS.filter((p) => p.old).sort((a, b) => discountPct(b) - discountPct(a)),
    terms: [
      'Endirimli qiymətlər həftənin son günü, bazar günü saat 23:59-dək keçərlidir.',
      'Qiymət həm filialda, həm də onlayn sifarişdə eyni tətbiq olunur.',
      'Məhsul qalığı filiallara görə fərqlənə bilər; kampaniya qalıq bitənədək davam edir.'
    ],
    cta: { label: 'Bütün endirimli məhsullar', action: 'sale' }
  },
  {
    id: 'newyear', kind: 'seasonal', tone: '#8f0f1c', badge: 'Mövsümi təkliflər', cover: 'orange',
    title: 'Bayram süfrəsi',
    text: 'Bayram süfrəsi üçün meyvə, şirniyyat, bal və içkilər sərfəli qiymətlərlə!',
    period: () => '1 – 31 dekabr',
    products: () => productsOf(['orange', 'merci', 'zira-fig', 'natura-pomegranate', 'atena-light', 'nescafe-classic-jar']),
    terms: [
      'Kampaniya 31 dekabr 23:59-dək keçərlidir.',
      'Bir çeşiddən 1 müştəriyə 10 ədədədək məhdudiyyət tətbiq oluna bilər.',
      'Qablaşdırma və görünüş şəkildən fərqlənə bilər.'
    ],
    cta: { label: 'Bayram məhsullarına bax', action: 'cat:grocery' }
  },
  {
    id: 'card', kind: 'card', tone: '#ee2562', badge: 'Ozio ilə bonuslar', cover: 'final-tea', logo: '/brand/ozio-wordmark.png', big: '',
    title: 'Kartınız – Ozio',
    text: 'Megastore-da kart kimi Ozio tətbiqi işləyir.',
    period: () => 'Daimi',
    // Ozio kampaniyasında məhsul təklif olunmur: dialoqda tətbiqin necə istifadə olunduğu göstərilir
    products: () => [],
    terms: [
      'Megastore-un ayrıca mağaza kartı yoxdur.',
      'Kassada Ozio tətbiqini təqdim edin.',
      'Keşbek şərtləri Ozio tətbiqində göstərilir.'
    ],
    cta: { label: 'Ozio haqqında', href: OZIO.site }
  },
  {
    id: 'fresh', kind: 'seasonal', tone: '#d71920', badge: 'Hər gün', cover: 'tomato', big: 'Hər gün təzə',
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
    id: 'home', kind: 'discount', tone: '#a80f16', badge: 'Ev qayğısı', cover: 'sun-dispenser',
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
    id: 'b2b', kind: 'card', tone: '#8f0f1c', badge: 'Biznes üçün', cover: 'petrovskie-flour', big: 'Topdan qiymət',
    title: 'Topdan alışda pilləli endirim',
    text: 'Restoran, kafe və ofislər üçün həcmə görə endirim və çatdırılma.',
    period: () => 'Daimi',
    products: () => productsOf(['petrovskie-flour', 'ankara-spaghetti', 'borjomi', 'natura-pomegranate']),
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
  if (c.big !== undefined) return c.big || null;
  const d = products.filter((p) => p.old).map(discountPct);
  return d.length ? `−${Math.max(...d)}%-dək` : null;
}
