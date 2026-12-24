import { HOME } from '@/lib/nav';

/**
 * Qarşılama səhifəsindəki (/) brendlər – ekranda bu sıra ilə, bir-birinin ardınca açılır.
 * href: Megastore bu saytın öz ana səhifəsidir, qalanları öz saytlarında yeni vərəqdə açılır.
 * color: kartın rəngi; ink: üstündəki yazının rəngi. Loqo faylı yoxdursa ad yazı ilə göstərilir.
 */
export type PortalBrand = {
  id: string;
  name: string;
  href: string;
  /** ekranda göstərilən ünvan */
  site: string;
  color: string;
  ink: string;
  logo?: { src: string; w: number; h: number };
};

export const PORTAL_BRANDS: PortalBrand[] = [
  { id: 'megastore', name: 'Megastore', href: HOME, site: 'megastore.az', color: '#d71920', ink: '#ffffff', logo: { src: '/brand/megastore-logo.png', w: 269, h: 326 } },
  { id: 'bolmart', name: 'Bolmart', href: 'https://bolmart.az', site: 'bolmart.az', color: '#1f8f4e', ink: '#ffffff' },
  { id: 'grandmart', name: 'Grandmart', href: 'https://grandmart.az', site: 'grandmart.az', color: '#1d3a8a', ink: '#ffffff' },
  { id: 'novashome', name: 'Novashome', href: 'https://novashome.az', site: 'novashome.az', color: '#f2ece4', ink: '#2b211c' },
  // Ozio həmişə öz çəhrayı rəngindədir
  { id: 'ozio', name: 'Ozio', href: 'https://ozio.az/', site: 'ozio.az', color: '#ee2562', ink: '#ffffff', logo: { src: '/brand/ozio-wordmark.png', w: 462, h: 200 } }
];
