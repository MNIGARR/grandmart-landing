import type { MetadataRoute } from 'next';
import { BRAND } from '@/data/brand';
import { HOME } from '@/lib/nav';

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: `${BRAND.name} — onlayn supermarket`,
    short_name: BRAND.name,
    description: `${BRAND.name}: onlayn kataloq, həftəlik kampaniyalar, Ozio və virtual mağaza.`,
    lang: 'az',
    start_url: HOME,
    scope: '/',
    display: 'standalone',
    orientation: 'any',
    background_color: '#fffaf5',
    theme_color: '#fffaf5',
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
    ]
  };
}
