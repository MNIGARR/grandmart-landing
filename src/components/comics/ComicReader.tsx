'use client';

import Image from 'next/image';
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as RPointerEvent } from 'react';
import { createPortal } from 'react-dom';
import { COMICS_TEXT as C, comicPage, type Comic } from '@/data/comics';
import { prefersReducedMotion } from '@/hooks/useReducedMotion';

const TURN_MS = 900;
const FLY_MS = 800;
/** dar və ya hündür ekranda bir səhifə göstərilir (telefon), enlidə iki səhifəlik kitab */
const SINGLE = '(max-width: 720px), (max-aspect-ratio: 4/5)';
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

interface Props {
  comic: Comic;
  /** rəfdəki üz qabığının ekrandakı yeri: kitab oradan ortaya uçur və geri qayıdır */
  getFrom: () => DOMRect | null;
  onClose: () => void;
}

/**
 * Real kitab kimi oxuyucu: üz qabığı ekranın ortasına gəlir, açılır, vərəqlər 3D çevrilir.
 * Enli ekranda iki səhifə (vərəqin iki üzü), telefonda hər səhifə ayrıca vərəqdir.
 * Başlıq (header) görünməkdə qalır: oxuyucu onun altında, qalan sahədə açılır.
 */
export function ComicReader({ comic, getFrom, onClose }: Props) {
  const [single, setSingle] = useState(() => window.matchMedia(SINGLE).matches);
  /** neçə vərəq çevrilib: 0 – üz qabığı bağlı */
  const [f, setF] = useState(0);
  /** yüklənmiş səhifə sayı (yalnız yaxın səhifələr yüklənir) */
  const [reach, setReach] = useState(6);
  const [turning, setTurning] = useState<number | null>(null);
  const [closing, setClosing] = useState(false);
  const flyRef = useRef<HTMLDivElement>(null);
  const coverRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const timers = useRef<number[]>([]);
  const down = useRef<{ x: number; y: number } | null>(null);
  const busy = useRef(false);
  const singleRef = useRef(single);

  const perLeaf = single ? 1 : 2;
  const leaves = comic.pages / perLeaf;
  const maxF = single ? comic.pages - 1 : leaves;
  const pos = f === 0 ? 'closed' : f === maxF ? 'end' : 'open';

  const later = (fn: () => void, ms: number) => { timers.current.push(window.setTimeout(fn, ms)); };

  const goTo = (to: number) => {
    const n = clamp(to, 0, maxF);
    if (n === f || closing) return;
    setTurning(n > f ? f : n);
    later(() => setTurning(null), TURN_MS);
    setReach((r) => Math.max(r, n * perLeaf + 6));
    setF(n);
  };

  /** kitab bağlanır: vərəqlər geri çevrilir, sonra rəfə uçub qayıdır */
  const close = () => {
    if (busy.current) return;
    busy.current = true;
    setClosing(true);
    const reduced = prefersReducedMotion();
    const fly = () => {
      const el = flyRef.current, cover = coverRef.current, from = getFrom();
      if (!el || !cover || !from || reduced) { onClose(); return; }
      const to = cover.getBoundingClientRect();
      const a = el.animate(
        [{ transform: 'none' }, { transform: `translate(${from.left + from.width / 2 - (to.left + to.width / 2)}px, ${from.top + from.height / 2 - (to.top + to.height / 2)}px) scale(${from.width / to.width})` }],
        { duration: FLY_MS, easing: 'cubic-bezier(.5, 0, .3, 1)', fill: 'forwards' }
      );
      a.onfinish = onClose;
    };
    if (f > 0 && !reduced) { setF(0); later(fly, TURN_MS - 100); } else { setF(0); fly(); }
  };

  // ekran ölçüsü dəyişəndə (telefonu çevirəndə) eyni səhifədə qalır
  useEffect(() => {
    const mq = window.matchMedia(SINGLE);
    const on = () => {
      const was = singleRef.current, now = mq.matches;
      if (was === now) return;
      singleRef.current = now;
      setSingle(now);
      setF((cur) => (was ? Math.floor((cur + 1) / 2) : Math.min(cur * 2, comic.pages - 1)));
    };
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [comic.pages]);

  // açılış: rəfdəki yerdən ortaya uçur, sonra üz qabığı açılır
  useEffect(() => {
    const el = flyRef.current, cover = coverRef.current, from = getFrom();
    document.body.style.overflow = 'hidden';
    document.getElementById('main')?.setAttribute('inert', '');
    document.querySelector('.site-footer, footer')?.setAttribute('inert', '');
    closeRef.current?.focus({ preventScroll: true });
    if (el && cover && from && !prefersReducedMotion()) {
      const to = cover.getBoundingClientRect();
      el.animate(
        [{ transform: `translate(${from.left + from.width / 2 - (to.left + to.width / 2)}px, ${from.top + from.height / 2 - (to.top + to.height / 2)}px) scale(${from.width / to.width})` }, { transform: 'none' }],
        { duration: FLY_MS, easing: 'cubic-bezier(.3, .7, .2, 1)', fill: 'backwards' }
      );
      later(() => { setF(1); setTurning(0); later(() => setTurning(null), TURN_MS); }, FLY_MS + 60);
    } else {
      later(() => setF(1), 60);
    }
    const ts = timers.current;
    return () => {
      ts.forEach(window.clearTimeout);
      document.body.style.overflow = '';
      document.getElementById('main')?.removeAttribute('inert');
      document.querySelector('.site-footer, footer')?.removeAttribute('inert');
    };
    // yalnız quraşdırılanda işləyir
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowRight' || e.key === 'PageDown') goTo(f + 1);
      else if (e.key === 'ArrowLeft' || e.key === 'PageUp') goTo(f - 1);
      else if (e.key === 'Home') goTo(0);
      else if (e.key === 'End') goTo(maxF);
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  });

  // klik: səhifənin yarısı – çevir; kitabdan kənar – bağla. Sürüşdürmə: yana çəkmək – çevirmək
  const onDown = (e: RPointerEvent) => { down.current = { x: e.clientX, y: e.clientY }; };
  const onUp = (e: RPointerEvent) => {
    const d = down.current; down.current = null;
    if (!d || closing) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.3) { goTo(f + (dx < 0 ? 1 : -1)); return; }
    if (Math.abs(dx) > 8 || Math.abs(dy) > 8) return;
    const t = e.target as Element;
    const face = t.closest('.leaf__face') as HTMLElement | null;
    if (!face) { if (!t.closest('.reader__bar, .reader__close')) close(); return; }
    if (single) {
      const r = face.getBoundingClientRect();
      goTo(f + (e.clientX < r.left + r.width * 0.35 ? -1 : 1));
    } else goTo(f + (face.classList.contains('leaf__back') ? -1 : 1));
  };

  const label = f === 0 ? C.cover : f === maxF && !single ? C.back : single ? `${f + 1} / ${comic.pages}` : `${2 * f}–${2 * f + 1} / ${comic.pages}`;
  const page = (n: number | null, side: 'front' | 'back') => {
    if (n === null || n > comic.pages) return <span className="leaf__blank" />;
    return n <= reach
      ? <Image src={comicPage(comic, n)} alt={C.pageAlt(n, comic.title)} fill sizes="(max-width: 720px) 92vw, 45vw" unoptimized draggable={false} priority={n <= 4} />
      : <span className="leaf__blank" data-side={side} />;
  };

  return createPortal(
    <div className={`reader${single ? ' reader--single' : ''}${closing ? ' is-closing' : ''}`} role="dialog" aria-modal="true" aria-label={C.dialog(`${comic.series} ${comic.issue}: ${comic.title}`)}>
      <button ref={closeRef} type="button" className="reader__close" onClick={close} aria-label={C.close}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
      </button>
      <div className="reader__stage" onPointerDown={onDown} onPointerUp={onUp} onPointerCancel={() => { down.current = null; }}>
        <div ref={flyRef} className="reader__fly">
          <div className="reader__shift" data-pos={single ? 'open' : pos}>
            <div ref={coverRef} className="reader__cover-rect" aria-hidden="true" />
            <div className="book" data-pos={pos}>
              {Array.from({ length: leaves }, (_, i) => {
                const flipped = i < f;
                const front = single ? i + 1 : 2 * i + 1;
                const back = single ? null : 2 * i + 2;
                return (
                  <div key={i} className={`leaf${i === 0 ? ' leaf--cover' : ''}${turning === i ? ' is-turning' : ''}`} data-flipped={flipped}
                    style={{ '--z': `${(flipped ? i : leaves - i)}px` } as CSSProperties}>
                    <div className="leaf__face leaf__front">{page(front, 'front')}</div>
                    <div className="leaf__face leaf__back">{page(back, 'back')}</div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
      <div className="reader__bar">
        <button type="button" className="reader__nav" onClick={() => goTo(f - 1)} disabled={f === 0 || closing} aria-label={C.prev}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m15 5-7 7 7 7" /></svg>
        </button>
        <span className="reader__count" aria-live="polite">{label}</span>
        <button type="button" className="reader__nav" onClick={() => goTo(f + 1)} disabled={f === maxF || closing} aria-label={C.next}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 5 7 7-7 7" /></svg>
        </button>
      </div>
    </div>,
    document.body
  );
}
