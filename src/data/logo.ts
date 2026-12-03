/** Loqonun ləçək qatları (node scripts/split-logo.mjs ilə public/brand/logo-layers/ altında yaranır) */
export const LOGO = {
  src: '/brand/grandmart-logo.png',
  width: 486,
  height: 222,
  /** Ləçəklərin açıldığı nöqtə (loqonun ölçüsünə görə %) */
  origin: { x: 31.58, y: 36.26 },
  /** Yaşıl, narıncı, çəhrayı, firuzəyi – açılma ardıcıllığı və başlanğıc fırlanması */
  petals: [
    { name: 'green', src: '/brand/logo-layers/petal-green.png', rotation: '-32deg' },
    { name: 'orange', src: '/brand/logo-layers/petal-orange.png', rotation: '28deg' },
    { name: 'pink', src: '/brand/logo-layers/petal-pink.png', rotation: '-22deg' },
    { name: 'turquoise', src: '/brand/logo-layers/petal-turquoise.png', rotation: '24deg' }
  ],
  wordmark: '/brand/logo-layers/wordmark.png'
} as const;
