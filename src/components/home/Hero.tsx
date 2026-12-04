'use client';

import Image from 'next/image';
import { TEXT } from '@/data/text';
import { useActions } from '@/hooks/useActions';

const H = TEXT.hero;

/** Hero: Yeni il banneri. Şəkildəki düymələrin üstündə işlək düymələr durur; telefonda onlar şəklin altında görünür */
export function Hero() {
  const { run } = useActions();
  return (
    <section className="hero" id="top" aria-label={H.label}>
      <div className="container">
        <h1 className="sr-only">{H.title}</h1>
        <div className="banner">
          <Image src="/banners/mega-baba.webp" alt={H.alt} width={2200} height={1184} sizes="100vw" loading="eager" fetchPriority="high" />
          <div className="banner__actions">
            <button className="hero__cta hero__cta--main" type="button" onClick={() => run('sale')}><span>{H.products}</span></button>
            <button className="hero__cta hero__cta--ozio" type="button" onClick={() => run('loyalty')}><span>{H.ozio}</span></button>
          </div>
        </div>
      </div>
    </section>
  );
}
