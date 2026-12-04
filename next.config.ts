import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // telefondan yerli şəbəkə ilə yoxlama: əks halda `next dev` bu ünvanlardan gələn sorğuları bloklayır
  allowedDevOrigins: ['10.*.*.*', '192.168.*.*'],
  images: {
    formats: ['image/avif', 'image/webp']
  }
};

export default nextConfig;
