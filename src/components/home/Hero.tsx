'use client';

import Image from 'next/image';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { TEXT } from '@/data/text';
import { useActions } from '@/hooks/useActions';
import { prefersReducedMotion } from '@/hooks/useReducedMotion';

const H = TEXT.hero;
/** Avtomatik növbəti karta keçid (ms) */
const AUTO_MS = 6000;

/** buttons – şəkildə çəkilmiş düymələrin yeri (%): üst, hündürlük, [sol, en] × 2 */
const SLIDES = [
  { image: '/banners/mega-baba.webp', alt: H.alt, buttons: { top: 88.3, height: 5.5, main: [4.15, 9.7], ozio: [14.55, 4.75] } },
  { image: '/banners/mega-endirim.webp', alt: H.saleAlt, buttons: { top: 90.3, height: 6.1, main: [4.4, 11], ozio: [16.25, 5.4] } }
];
const COUNT = SLIDES.length;

/* banner 1.96:1 nisbətində göstərilir (hero.css): şəklin yuxarısından və aşağısından bir az kəsilir,
   ona görə düymələrin şaquli yeri də yenidən hesablanır */
const SHOWN = (2200 / 1184) / 1.96;
const CUT_TOP = (1 - SHOWN) * 0.6 * 100;

const place = (b: (typeof SLIDES)[number]['buttons']) => ({
  '--t': `${(b.top - CUT_TOP) / SHOWN}%`, '--h': `${b.height / SHOWN}%`,
  '--ml': `${b.main[0]}%`, '--mw': `${b.main[1]}%`,
  '--ol': `${b.ozio[0]}%`, '--ow': `${b.ozio[1]}%`
}) as CSSProperties;

/**
 * Hero: kampaniya bannerləri kart dəstəsi kimi – öndəki kart solda durur, qalanları sağda arxasından görünür; seçilən kart önə keçir.
 * Şəkildəki düymələrin üstündə işlək düymələr durur; telefonda onlar şəklin altında görünür.
 */
export function Hero() {
  const { run } = useActions();
  const [front, setFront] = useState(0);
  const [paused, setPaused] = useState(false);
  const swipe = useRef<number | null>(null);

  const go = (next: number) => {
    const to = (next + COUNT) % COUNT;
    setFront(to);
  };

  // üzərində siçan və ya fokus olanda, giriş animasiyası gedəndə kartlar dəyişmir
  useEffect(() => {
    if (paused || prefersReducedMotion()) return;
    const timer = window.setInterval(() => {
      if (document.hidden || document.querySelector('.intro:not(.is-hidden)')) return;
      setFront((front + 1) % COUNT);
    }, AUTO_MS);
    return () => window.clearInterval(timer);
  }, [front, paused]);

  return (
    <section className="hero" id="top" aria-label={H.label} aria-roledescription="carousel">
      <div className="container">
        <h1 className="sr-only">{H.title}</h1>
        <div
          className="banner"
          onPointerEnter={(e) => { if (e.pointerType === 'mouse') setPaused(true); }}
          onPointerLeave={() => setPaused(false)}
          onFocus={() => setPaused(true)}
          onBlur={() => setPaused(false)}
          onTouchStart={(e) => { swipe.current = e.touches[0].clientX; }}
          onTouchEnd={(e) => {
            const dx = swipe.current === null ? 0 : e.changedTouches[0].clientX - swipe.current;
            swipe.current = null;
            if (Math.abs(dx) > 50) go(front + (dx < 0 ? 1 : -1));
          }}
        >
          <div className="deck" style={{ '--back': COUNT - 1 } as CSSProperties}>
            {SLIDES.map((s, i) => (
              <div key={s.image} className={`deck__card${i === front ? ' is-front' : ''}`} style={{ ...place(s.buttons), '--pos': (i - front + COUNT) % COUNT } as CSSProperties}>
                {/* arxadakı kartın görünən kənarına klik onu önə çəkir */}
                <div className="deck__face" inert={i !== front}>
                  <Image src={s.image} alt={s.alt} width={2200} height={1184} sizes="100vw" loading="eager" fetchPriority={i === 0 ? 'high' : 'auto'} />
                  <div className="banner__actions">
                    <button className="hero__cta hero__cta--main" type="button" onClick={() => run('sale')}><span>{H.products}</span></button>
                    <button className="hero__cta hero__cta--ozio" type="button" onClick={() => run('loyalty')}><span>{H.ozio}</span></button>
                  </div>
                </div>
                {i !== front && <button className="deck__pick" type="button" aria-label={H.slide(i + 1)} onClick={() => go(i)} />}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
