'use client';

import Image from 'next/image';
import { useEffect, useState, type CSSProperties } from 'react';
import { BRAND } from '@/data/brand';
import { LOGO } from '@/data/logo';

const LAYER_COUNT = LOGO.petals.length + 1;

/**
 * Rəsmi loqo: ləçəklər bir-bir (yaşıl → narıncı → çəhrayı → firuzəyi) açılır, sonra yazı gəlir.
 * Animasiya CSS-dədir (header.css); "hərəkəti azalt" rejimində loqo dərhal tam görünür.
 * Şəkillər yüklənməsə, tam loqo göstərilir.
 */
export function Logo() {
  const [loaded, setLoaded] = useState(0);
  const [failed, setFailed] = useState(false);
  const [timedOut, setTimedOut] = useState(false);

  // Təhlükəsizlik: şəkil gecikərsə də loqo görünsün
  useEffect(() => {
    const t = window.setTimeout(() => setTimedOut(true), 2500);
    return () => window.clearTimeout(t);
  }, []);

  const ready = failed || loaded >= LAYER_COUNT || timedOut;
  const onLoad = () => setLoaded((n) => n + 1);

  const style = {
    '--logo-ar': LOGO.width / LOGO.height,
    '--ox': `${LOGO.origin.x}%`,
    '--oy': `${LOGO.origin.y}%`
  } as CSSProperties;

  return (
    <span className={`logo${ready ? ' is-ready' : ''}`} style={style} role="img" aria-label={`${BRAND.name} loqosu`}>
      {failed ? (
        <Image className="logo__full" src={LOGO.src} alt="" fill sizes="160px" unoptimized priority />
      ) : (
        <>
          {LOGO.petals.map((p, i) => (
            <Image
              key={p.name}
              className="logo__petal"
              src={p.src}
              alt=""
              fill
              sizes="160px"
              unoptimized
              priority
              draggable={false}
              style={{ '--i': i, '--rot': p.rotation } as CSSProperties}
              onLoad={onLoad}
              onError={() => setFailed(true)}
            />
          ))}
          <Image className="logo__word" src={LOGO.wordmark} alt="" fill sizes="160px" unoptimized priority draggable={false} onLoad={onLoad} onError={() => setFailed(true)} />
        </>
      )}
    </span>
  );
}
