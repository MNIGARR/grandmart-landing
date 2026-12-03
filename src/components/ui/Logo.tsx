import Image from 'next/image';
import { BRAND } from '@/data/brand';

/** Loqo: nişan + marka adı */
export function Logo() {
  return (
    <span className="logo" role="img" aria-label={`${BRAND.name} loqosu`}>
      <Image className="logo__mark" src="/brand/megastore-logo.png" alt="" width={269} height={326} unoptimized priority />
      <span className="logo__name" aria-hidden="true">{BRAND.name}</span>
    </span>
  );
}
