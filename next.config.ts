import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // telefondan yerli şəbəkə ilə yoxlama: əks halda `next dev` bu ünvanlardan gələn sorğuları bloklayır
  allowedDevOrigins: ['10.*.*.*', '192.168.*.*'],
  // animasiya və şəkillər brauzerdə saxlanılır: təkrar açılış sürətli olur
  async headers() {
    return ['brand', 'banners', 'products', 'news', 'jurnal/brands', 'jurnal/hero', 'jurnal/products'].map((folder) => ({
      source: `/${folder}/:path*`,
      headers: [{ key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=604800' }]
    }));
  },
  // oyun public/oyun/ qovluğundakı statik Vite build-idir (npm run game:sync)
  async rewrites() {
    return [{ source: '/oyun', destination: '/oyun/index.html' }];
  },
  images: {
    formats: ['image/avif', 'image/webp']
  }
};

export default nextConfig;
