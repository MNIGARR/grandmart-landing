export const BRAND = {
  id: 'grandmart',
  name: 'Megastore',
  currency: '₼',
  contacts: [
    { icon: 'phone', label: 'Qaynar xətt: *0000', href: 'tel:*0000' },
    { icon: 'mail', label: 'info@megastore.az', href: 'mailto:info@megastore.az' },
    { icon: 'building', label: 'Korporativ satış: b2b@megastore.az', href: 'mailto:b2b@megastore.az' }
  ],
  socials: [
    { icon: 'linkedin', label: 'LinkedIn', href: 'https://www.linkedin.com/company/megastoresupermarket/posts/' },
    { icon: 'instagram', label: 'Instagram', href: 'https://www.instagram.com/megastore.market/?hl=en' }
  ],
  hours: ['Hər gün: 08:00 – 23:00', 'Qaynar xətt: 09:00 – 21:00']
} as const;

/** Megastore-da kart kimi işləyən tətbiq */
export const OZIO = {
  site: 'https://ozio.az/',
  android: 'https://play.google.com/store/apps/details?id=com.cinbala',
  ios: 'https://apps.apple.com/az/app/ozio-market-cashback-card/id1490864879'
} as const;

/** Rəqəmsal broşur (endirim flayeri) səhifəsi – hazırda demo */
export const FLYER_URL = 'https://reqemsal-flayer-demo.vercel.app/f/ms-nerimanov';
