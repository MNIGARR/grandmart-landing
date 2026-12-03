import Image from 'next/image';
import type { Product } from '@/types';

interface Props {
  product: Pick<Product, 'img' | 'emoji'>;
  /** Şəklin təxmini maksimum eni (px) – düzgün ölçüdə yüklənsin deyə */
  size?: number;
  priority?: boolean;
}

/** Məhsul fotosu. Ölçü CSS-də (em ilə) verilir: .pimg */
export function ProductImage({ product, size = 160, priority = false }: Props) {
  return (
    <Image
      className="pimg"
      src={product.img}
      alt=""
      width={size}
      height={size}
      sizes={`${size}px`}
      priority={priority}
      draggable={false}
    />
  );
}
