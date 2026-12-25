import { HOME } from '@/lib/nav';

/**
 * Qarşılama səhifəsindəki (/) brendlər – ekranda bu sıra ilə, bir-birinin ardınca açılır.
 * href: Megastore bu saytın öz ana səhifəsidir, qalanları öz saytlarında yeni vərəqdə açılır.
 * color: kartın rəngi (brendin öz rəngi); ink: üstündəki yazının rəngi.
 * kind: adın üstündəki qısa təsvir (kartda kiçik yazı ilə).
 * plate: loqonun lövhəsi – rəngli loqo ağ lövhədə ('white'), ağ loqo kartın rəngində şüşə lövhədə ('glass').
 * Loqo faylı yoxdursa lövhədə adın baş hərfi göstərilir.
 */
export type PortalBrand = {
  id: string;
  name: string;
  href: string;
  /** ekranda göstərilən ünvan */
  site: string;
  /** brendin nə olduğunu bir sözlə izah edir */
  kind: string;
  color: string;
  ink: string;
  plate: 'white' | 'glass';
  logo?: { src: string; w: number; h: number };
};

/** Qarşılama səhifəsi Grandmart MMC-nin giriş səhifəsidir */
export const PORTAL_BRANDS: PortalBrand[] = [
  { id: 'megastore', name: 'Megastore', href: HOME, site: 'megastore.az', kind: 'Onlayn supermarket', color: '#d71920', ink: '#ffffff', plate: 'white', logo: { src: '/brand/megastore-wordmark.png', w: 922, h: 275 } },
  { id: 'bolmart', name: 'Bolmart', href: 'https://bolmart.az', site: 'bolmart.az', kind: 'Supermarket', color: '#2f9a47', ink: '#ffffff', plate: 'white', logo: { src: '/brand/bolmart-logo.png', w: 840, h: 182 } },
  { id: 'grandmart', name: 'Grandmart', href: 'https://grandmartsupermarket.com', site: 'grandmartsupermarket.com', kind: 'Supermarket', color: '#0091d2', ink: '#ffffff', plate: 'white', logo: { src: '/brand/grandmart-logo.png', w: 650, h: 294 } },
  { id: 'novashome', name: 'Novas Home', href: 'https://novashome.az', site: 'novashome.az', kind: 'Ev üçün məhsullar', color: '#255a9e', ink: '#ffffff', plate: 'glass', logo: { src: '/brand/novashome-logo.png', w: 977, h: 262 } },
  // Ozio həmişə öz çəhrayı rəngindədir
  { id: 'ozio', name: 'Ozio', href: 'https://ozio.az/', site: 'ozio.az', kind: 'Keşbek kartı', color: '#ee2562', ink: '#ffffff', plate: 'glass', logo: { src: '/brand/ozio-wordmark.png', w: 462, h: 200 } }
];
