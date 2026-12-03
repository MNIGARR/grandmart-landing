'use client';

import Image from 'next/image';
import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { PRODUCT_BY_ID } from '@/data/products';
import { SLIDES } from '@/data/slides';
import { TEXT } from '@/data/text';
import { useActions } from '@/hooks/useActions';
import { useReducedMotion } from '@/hooks/useReducedMotion';

const AUTO_MS = 6000;
const DEPTH = [0.05, 0.1, 0.07] as const;
const AREA = ['a', 'b', 'c'] as const;

/** Hero: 3 slayd, 6 san-lik avtomatik keçid, foto mozaikası üzərində yüngül paralaks */
export function Hero() {
  const { run } = useActions();
  const reduced = useReducedMotion();
  const sliderRef = useRef<HTMLDivElement>(null);
  const [cur, setCur] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hover, setHover] = useState(false);
  const n = SLIDES.length;

  const show = useCallback((i: number) => setCur((i + n) % n), [n]);

  // Avtomatik keçid: pauza, hover/fokus və gizli tab zamanı dayanır
  useEffect(() => {
    if (paused || hover) return;
    const id = window.setInterval(() => setCur((c) => (c + 1) % n), AUTO_MS);
    return () => window.clearInterval(id);
  }, [paused, hover, n]);

  // Paralaks: scroll zamanı fotolar fərqli sürətlə sürüşür
  useEffect(() => {
    const slider = sliderRef.current;
    if (!slider) return;
    const photos = [...slider.querySelectorAll<HTMLElement>('.hp')];
    if (reduced) { photos.forEach((el) => { el.style.translate = ''; }); return; }
    let ticking = false;
    const update = () => {
      ticking = false;
      const y = window.scrollY;
      if (y > slider.offsetTop + slider.offsetHeight + 200) return;
      photos.forEach((el) => { el.style.translate = `0 ${(y * Number(el.dataset.depth)).toFixed(1)}px`; });
    };
    const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [reduced]);

  return (
    <section className="hero" id="top" aria-label={TEXT.hero.label}>
      <div className="container">
        <div
          className="hero__slider"
          ref={sliderRef}
          aria-roledescription="karusel"
          aria-label={TEXT.hero.label}
          onPointerEnter={(e) => { if (e.pointerType === 'mouse') setHover(true); }}
          onPointerLeave={() => setHover(false)}
          onFocus={() => setHover(true)}
          onBlur={() => setHover(false)}
        >
          {SLIDES.map((s, i) => {
            const active = i === cur;
            const Title = i === 0 ? 'h1' : 'h2';
            return (
              <article
                key={s.title}
                className={`slide${active ? ' is-active' : ''}`}
                style={{ '--g': s.gradient } as CSSProperties}
                role="group"
                aria-roledescription="slayd"
                aria-label={`${TEXT.hero.slideOf(i + 1, n)}: ${s.title}`}
                aria-hidden={!active}
                inert={!active}
              >
                <div className="slide__text">
                  <span className="slide__tag">{s.tag}</span>
                  <Title>{s.title}</Title>
                  <p>{s.text}</p>
                  <div className="slide__actions">
                    <button className="btn btn--light" type="button" onClick={() => run(s.cta.action)}>{s.cta.label}</button>
                    <button className="btn btn--ghost" style={{ color: '#fff', borderColor: 'rgb(255 255 255 / .55)' }} type="button" onClick={() => run(s.cta2.action)}>{s.cta2.label}</button>
                  </div>
                </div>
                <div className="slide__art" aria-hidden="true">
                  {s.photos.map((id, k) => (
                    <figure key={id} className={`hp hp--${AREA[k]}`} data-depth={DEPTH[k]}>
                      <Image src={PRODUCT_BY_ID[id].img} alt="" fill sizes="(max-width: 899px) 40vw, 280px" priority={i === 0} />
                    </figure>
                  ))}
                </div>
              </article>
            );
          })}

          <div className="hero__controls">
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              {SLIDES.map((s, i) => (
                <button key={s.title} className="hero__dot" type="button" aria-label={TEXT.hero.dot(i + 1, s.title)} aria-current={i === cur} onClick={() => show(i)} />
              ))}
            </div>
            <button className="hero__pause" type="button" aria-pressed={paused} aria-label={paused ? TEXT.hero.play : TEXT.hero.pause} onClick={() => setPaused((p) => !p)}>
              {paused ? (
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4l13 8-13 8z" /></svg>
              ) : (
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="4" width="4" height="16" rx="1" /><rect x="14" y="4" width="4" height="16" rx="1" /></svg>
              )}
            </button>
          </div>
        </div>

        <nav className="quick" aria-label={TEXT.hero.quickLabel}>
          {TEXT.hero.quick.map((q) => (
            <button key={q.action} className="quick__btn" type="button" onClick={() => run(q.action)}>{q.label}</button>
          ))}
        </nav>
      </div>
    </section>
  );
}
