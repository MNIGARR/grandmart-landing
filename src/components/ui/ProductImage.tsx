'use client';

import { useState } from 'react';
import Image from 'next/image';
import type { Product } from '@/types';

interface Props {
  product: Pick<Product, 'img'>;
  /** Şəklin təxmini maksimum eni (px) – düzgün ölçüdə yüklənsin deyə */
  size?: number;
  priority?: boolean;
}

/**
 * Məhsul fotosu. Ölçü CSS-də (em ilə) verilir: .pimg
 * Səhifə ilk dəfə açılanda çoxlu sorğu (video, kadr dəstləri) eyni anda getdiyindən optimallaşdırıcı bəzən
 * vaxtında cavab vermir və şəkil sınıq qalır. Belə olanda eyni fayl birbaşa (optimallaşdırmadan) yenidən istənir.
 */
export function ProductImage({ product, size = 160, priority = false }: Props) {
  const [raw, setRaw] = useState(false);
  return (
    <Image
      className="pimg"
      src={product.img}
      alt=""
      width={size}
      height={size}
      sizes={`${size}px`}
      priority={priority}
      unoptimized={raw}
      onError={() => setRaw(true)}
      draggable={false}
    />
  );
}
