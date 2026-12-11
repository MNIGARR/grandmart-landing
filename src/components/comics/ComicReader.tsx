'use client';

import Image from 'next/image';
import { useEffect, useRef, useState, type PointerEvent as RPointerEvent } from 'react';
import { createPortal, flushSync } from 'react-dom';
import { COMICS_TEXT as C, comicPage, type Comic } from '@/data/comics';
import { prefersReducedMotion } from '@/hooks/useReducedMotion';
import { playPageTurn, setSoundEnabled, soundEnabled, unlockSound } from '@/lib/pageSound';
import { curlAt, gradient, poly } from './curl';

const TURN_MS = 950;
const FLY_MS = 800;
/** dar və ya hündür ekranda bir səhifə göstərilir (telefon), enlidə iki səhifəlik kitab */
const SINGLE = '(max-width: 720px), (max-aspect-ratio: 4/5)';
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const inOut = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2);
const out = (k: number) => 1 - (1 - k) ** 3;

interface Props {
  comic: Comic;
  /** rəfdəki üz qabığının ekrandakı yeri: kitab oradan ortaya uçur və geri qayıdır */
  getFrom: () => DOMRect | null;
  onClose: () => void;
}

/** bir qatlanmanın DOM-da iştirakçıları */
interface Turn {
  kind: 'fwd' | 'back';
  /** həndəsə: 1 – sağ vərəq (künc sağ-aşağı), -1 – sol vərəq (künc sol-aşağı) */
  dir: 1 | -1;
  base: HTMLElement;
  flap: HTMLElement;
  shade: HTMLElement;
  /** qatlanmanın dərəcəsi (0 düz, 1 tam çevrilib): commitT-yə çatanda səhifə dəyişir, startT – başlanğıc */
  commitT: 0 | 1;
  startT: 0 | 1;
  /** z-indekslər: qanadın kölgəsi altda açılan səhifənin üstündə, qatlanan vərəqin altındadır */
  shadeZ: number;
  baseZ: number;
  /** qatlanma bitəndə yeni f */
  to: number;
}

/**
 * Real kitab kimi oxuyucu: üz qabığı ekranın ortasına gəlir və açılır; vərəq küncdən qatlanıb çevrilir (page curl):
 * künc qalxır, vərəq diaqonal xətt boyu bükülür, arxası görünür, altında növbəti səhifə açılır, kölgə düşür.
 * Enli ekranda iki səhifə (vərəqin iki üzü), telefonda hər səhifə ayrıca vərəqdir. Həndəsə curl.ts-dədir.
 * Başlıq (header) görünməkdə qalır: oxuyucu onun altında, qalan sahədə açılır.
 */
export function ComicReader({ comic, getFrom, onClose }: Props) {
  const [single, setSingle] = useState(() => window.matchMedia(SINGLE).matches);
  /** tək səhifədə: səhifə nömrəsi - 1; iki səhifədə: neçə vərəq çevrilib (0 – üz qabığı bağlı) */
  const [f, setF] = useState(0);
  /** qatlanma gedərkən kitabın yeri (mərkəzləşmə) hədəf vəziyyətə görə dəyişir */
  const [toward, setToward] = useState<number | null>(null);
  /** yüklənmiş səhifə sayı: yalnız yaxın səhifələr yüklənir, oxudıqca artır */
  const [peak, setPeak] = useState(0);
  const [closing, setClosing] = useState(false);
  const [sound, setSound] = useState(soundEnabled);
  const flyRef = useRef<HTMLDivElement>(null);
  const coverRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const bookRef = useRef<HTMLDivElement>(null);
  const flapRef = useRef<Record<'fwd' | 'back', HTMLDivElement | null>>({ fwd: null, back: null });
  const shadeRef = useRef<Record<'fwd' | 'back', HTMLElement | null>>({ fwd: null, back: null });
  const timers = useRef<number[]>([]);
  const down = useRef<{ x: number; y: number; at: number } | null>(null);
  const busy = useRef(false);
  const singleRef = useRef(single);
  const raf = useRef(0);
  /** gedən qatlanma animasiyası (kliklə/düymə ilə) – bitənə qədər yenisi başlamır */
  const animating = useRef(false);
  const drag = useRef<{ turn: Turn; prog: number; w: number } | null>(null);
  const peek = useRef<{ turn: Turn; kind: 'fwd' | 'back'; t: number } | null>(null);

  const pages = comic.pages;
  const leaves = pages / 2;
  const maxF = single ? pages - 1 : leaves;
  const ft = toward ?? f;
  const pos = ft === 0 ? 'closed' : ft === maxF && !single ? 'end' : 'open';
  const want = (single ? f : 2 * f) + 8;
  if (want > peak) setPeak(want);
  const reach = Math.max(8, peak);

  const later = (fn: () => void, ms: number) => { timers.current.push(window.setTimeout(fn, ms)); };

  /** səhifənin ekrandakı yeri: R/L – görünən sağ/sol, UR/UL – onların altında (qatlananda açılır), P – tək səhifədə çevrilmiş əvvəlki */
  const roleOf = (n: number) => {
    if (single) return n === f + 1 ? 'R' : n === f + 2 ? 'UR' : n === f ? 'P' : 'x';
    return n === 2 * f ? 'L' : n === 2 * f + 1 ? 'R' : n === 2 * f + 3 ? 'UR' : n === 2 * f - 2 ? 'UL' : 'x';
  };
  const lo = single ? f : 2 * f - 3, hi = single ? f + 6 : 2 * f + 8;
  const shown = Array.from({ length: Math.max(0, hi - lo + 1) }, (_, i) => lo + i).filter((n) => n >= 1 && n <= pages);

  /* ---------- qatlanmanın çəkilməsi ---------- */
  const geo = () => ({ pw: bookRef.current?.offsetWidth ?? 0, ph: bookRef.current?.offsetHeight ?? 0 });
  const find = (role: string) => bookRef.current?.querySelector<HTMLElement>(`.pg[data-role="${role}"]`) ?? null;

  /** mümkün qatlanmanın iştirakçıları (yoxdursa null: son/ilk səhifə) */
  const buildTurn = (kind: 'fwd' | 'back'): Turn | null => {
    const flap = flapRef.current[kind], shade = shadeRef.current[kind];
    if (!flap || !shade) return null;
    if (kind === 'fwd') {
      const base = find('R');
      return f < maxF && base ? { kind, dir: 1, base, flap, shade, commitT: 1, startT: 0, shadeZ: 2, baseZ: 3, to: f + 1 } : null;
    }
    if (f <= 0) return null;
    if (single) { // əvvəlki vərəq geri qayıdır: tam çevrilmişdən (1) düzə (0) doğru
      const base = find('P');
      return base ? { kind, dir: 1, base, flap, shade, commitT: 0, startT: 1, shadeZ: 3, baseZ: 4, to: f - 1 } : null;
    }
    const base = find('L');
    return base ? { kind, dir: -1, base, flap, shade, commitT: 1, startT: 0, shadeZ: 2, baseZ: 3, to: f - 1 } : null;
  };

  /** bütün inline qatlanma üslublarını silir: səhifələr, qanadlar, kölgələr öz vəziyyətinə qayıdır */
  const clean = () => {
    bookRef.current?.querySelectorAll<HTMLElement>('.pg').forEach((p) => { p.style.clipPath = ''; p.style.visibility = ''; p.style.zIndex = ''; });
    (['fwd', 'back'] as const).forEach((k) => {
      const fl = flapRef.current[k], sh = shadeRef.current[k];
      if (fl) fl.style.display = 'none';
      if (sh) sh.style.display = 'none';
    });
  };

  const render = (turn: Turn, t: number, dy = 0) => {
    const { pw, ph } = geo();
    const c = pw ? curlAt(pw, ph, turn.dir, t, dy) : null;
    if (!c) {
      turn.base.style.clipPath = ''; turn.base.style.visibility = turn.startT === 1 ? 'hidden' : ''; turn.base.style.zIndex = '';
      turn.flap.style.display = 'none'; turn.shade.style.display = 'none';
      return;
    }
    turn.base.style.visibility = 'visible';
    turn.base.style.zIndex = String(turn.baseZ);
    turn.base.style.clipPath = poly(c.base);
    const flap = turn.flap.firstElementChild as HTMLElement;
    turn.flap.style.display = 'block';
    flap.style.clipPath = poly(c.flap);
    flap.style.transform = `matrix(${c.m.map((v) => v.toFixed(5)).join(',')})`;
    // qanadın üstündə: qatlanma xəttində tünd qırış, sonra parıltı (kağızın əyriliyi)
    (flap.lastElementChild as HTMLElement).style.background = gradient(c, pw, ph, (s0) =>
      `transparent ${(s0 - 1).toFixed(1)}px, rgb(0 0 0 / .32) ${s0.toFixed(1)}px, rgb(255 255 255 / .2) ${(s0 + pw * 0.1).toFixed(1)}px, rgb(0 0 0 / .1) ${(s0 + pw * 0.3).toFixed(1)}px, transparent ${(s0 + pw * 0.6).toFixed(1)}px`);
    // qanadın altında açılan səhifəyə düşən kölgə
    turn.shade.style.display = 'block';
    turn.shade.style.zIndex = String(turn.shadeZ);
    turn.shade.style.background = gradient(c, pw, ph, (s0) =>
      `transparent ${(s0 - 1).toFixed(1)}px, rgb(0 0 0 / .42) ${s0.toFixed(1)}px, rgb(0 0 0 / .14) ${(s0 + pw * 0.08).toFixed(1)}px, transparent ${(s0 + pw * 0.3).toFixed(1)}px`);
  };

  const tween = (turn: Turn, from: number, to: number, ms: number, ease: (k: number) => number, done: () => void, dy = 0) => {
    cancelAnimationFrame(raf.current);
    const t0 = performance.now();
    const step = (now: number) => {
      const k = clamp((now - t0) / ms, 0, 1);
      render(turn, from + (to - from) * ease(k), dy * (1 - k));
      if (k < 1) raf.current = requestAnimationFrame(step); else done();
    };
    raf.current = requestAnimationFrame(step);
  };

  /** qatlanma bitdi: səhifə dəyişir, inline üsullar silinir (yeni vəziyyət eyni görünür, titrəmə olmur) */
  const commit = (turn: Turn) => {
    flushSync(() => { setF(turn.to); setToward(null); });
    clean();
    animating.current = false;
  };
  const abort = () => { clean(); animating.current = false; setToward(null); };

  /* ---------- künc yüngül qalxır: siçan kitabın aşağı küncünə yaxınlaşanda ---------- */
  const stopPeek = () => {
    if (!peek.current) return;
    peek.current = null;
    cancelAnimationFrame(raf.current);
    if (!animating.current && !drag.current) clean();
  };
  const peekTo = (kind: 'fwd' | 'back' | null) => {
    const cur = peek.current;
    if (cur?.kind === kind || animating.current || drag.current) return;
    if (cur) {
      peek.current = null;
      if (!kind) { tween(cur.turn, cur.t, 0, 180, out, () => { if (!peek.current && !animating.current && !drag.current) clean(); }); return; }
      cancelAnimationFrame(raf.current);
      clean();
    }
    if (!kind) return;
    const turn = buildTurn(kind);
    if (!turn || turn.startT !== 0) return;
    const p = { turn, kind, t: 0.07 };
    peek.current = p;
    tween(turn, 0, 0.07, 220, out, () => undefined);
  };

  /** kliklə/düymə ilə: vərəq özü qatlanır */
  const animateTurn = (kind: 'fwd' | 'back') => {
    if (animating.current || closing) return;
    stopPeek();
    const turn = buildTurn(kind);
    if (!turn) return;
    playPageTurn(kind === 'fwd' ? 1 : -1);
    if (prefersReducedMotion()) { setF(turn.to); return; }
    animating.current = true;
    setToward(turn.to);
    tween(turn, turn.startT, turn.commitT, TURN_MS, inOut, () => commit(turn));
  };

  const goTo = (to: number) => {
    const n = clamp(to, 0, maxF);
    if (n === f || closing || animating.current) return;
    if (Math.abs(n - f) === 1) { animateTurn(n > f ? 'fwd' : 'back'); return; }
    stopPeek();
    playPageTurn(n > f ? 1 : -1);
    setF(n);
  };
  const latest = useRef({ animateTurn });
  useEffect(() => { latest.current = { animateTurn }; });

  /** kitab bağlanır: səhifə üz qabığına qayıdır, sonra rəfə uçub qayıdır */
  const close = () => {
    if (busy.current) return;
    busy.current = true;
    cancelAnimationFrame(raf.current);
    animating.current = false; drag.current = null; peek.current = null;
    clean();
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
    setToward(null);
    if (f > 0 && !reduced) { setF(0); playPageTurn(-1); later(fly, 450); } else { setF(0); fly(); }
  };

  // ekran ölçüsü dəyişəndə (telefonu çevirəndə) eyni səhifədə qalır
  useEffect(() => {
    const mq = window.matchMedia(SINGLE);
    const on = () => {
      const was = singleRef.current, now = mq.matches;
      if (was === now) return;
      singleRef.current = now;
      cancelAnimationFrame(raf.current);
      animating.current = false; drag.current = null; peek.current = null;
      clean();
      setToward(null);
      setSingle(now);
      setF((cur) => (was ? Math.floor((cur + 1) / 2) : Math.min(cur * 2, pages - 1)));
    };
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [pages]);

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
      later(() => latest.current.animateTurn('fwd'), FLY_MS + 60);
    } else {
      later(() => { setF(1); playPageTurn(1); }, 60);
    }
    const ts = timers.current;
    return () => {
      ts.forEach(window.clearTimeout);
      cancelAnimationFrame(raf.current);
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

  /* ---------- toxunuş: vərəq barmağa yapışır, sürüşdürdükcə qatlanır ---------- */
  const onDown = (e: RPointerEvent) => {
    down.current = { x: e.clientX, y: e.clientY, at: performance.now() };
    unlockSound();
    stopPeek();
  };

  const onMove = (e: RPointerEvent) => {
    const d = down.current;
    if (!d) {
      // düymə basılmayıb: siçan aşağı küncə yaxınlaşanda künc yüngül qalxır
      if (e.pointerType !== 'mouse' || closing || animating.current) return;
      const b = bookRef.current?.getBoundingClientRect();
      if (!b) return;
      const near = 90;
      const lowY = e.clientY > b.bottom - near && e.clientY < b.bottom + 12;
      const right = lowY && e.clientX > b.right - near && e.clientX < b.right + 12;
      const left = lowY && !singleRef.current && e.clientX < b.left + near && e.clientX > b.left - 12;
      peekTo(right ? 'fwd' : left ? 'back' : null);
      return;
    }
    if (closing || animating.current) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    let g = drag.current;
    if (!g) {
      if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
      const turn = buildTurn(dx < 0 ? 'fwd' : 'back');
      if (!turn) return;
      e.currentTarget.setPointerCapture?.(e.pointerId);
      g = drag.current = { turn, prog: 0, w: geo().pw * (singleRef.current ? 0.85 : 1.25) };
    }
    g = drag.current = { ...g, prog: clamp((g.turn.kind === 'fwd' ? -dx : dx) / g.w, 0, 1) };
    const t = g.turn.startT === 0 ? g.prog : 1 - g.prog;
    render(g.turn, t, clamp(dy * 0.5, -0.2 * geo().ph, 0.08 * geo().ph));
  };

  /** barmaq qalxdı: yetərincə çəkilibsə qatlanma tamamlanır, yoxsa vərəq yerinə qayıdır */
  const finishDrag = (e: RPointerEvent | null) => {
    const g = drag.current; drag.current = null;
    const d = down.current; down.current = null;
    if (!g) return;
    const flick = !!e && !!d && Math.abs(e.clientX - d.x) > 45 && performance.now() - d.at < 280;
    const ok = !!e && (g.prog > 0.3 || flick);
    const turn = g.turn;
    const cur = turn.startT === 0 ? g.prog : 1 - g.prog;
    animating.current = true;
    if (ok) {
      playPageTurn(turn.kind === 'fwd' ? 1 : -1);
      setToward(turn.to);
      tween(turn, cur, turn.commitT, 260 + Math.abs(turn.commitT - cur) * 560, out, () => commit(turn));
    } else {
      tween(turn, cur, turn.startT, 220 + Math.abs(cur - turn.startT) * 420, out, abort);
    }
  };

  // klik: səhifənin yarısı – çevir; kitabdan kənar – bağla. Sürüşdürmə: yana çəkmək – çevirmək
  const onUp = (e: RPointerEvent) => {
    if (drag.current) { finishDrag(e); return; }
    const d = down.current; down.current = null;
    if (!d || closing) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.3) { goTo(f + (dx < 0 ? 1 : -1)); return; }
    if (Math.abs(dx) > 8 || Math.abs(dy) > 8) return;
    const t = e.target as Element;
    const face = t.closest('.pg') as HTMLElement | null;
    if (!face) { if (!t.closest('.reader__bar, .reader__close')) close(); return; }
    if (single) {
      const r = face.getBoundingClientRect();
      goTo(f + (e.clientX < r.left + r.width * 0.35 ? -1 : 1));
    } else goTo(f + (face.dataset.role === 'L' || face.dataset.role === 'UL' ? -1 : 1));
  };

  const label = f === 0 ? C.cover : f === maxF && !single ? C.back : single ? `${f + 1} / ${pages}` : `${2 * f}–${2 * f + 1} / ${pages}`;

  const page = (n: number) => (n <= reach
    ? <Image src={comicPage(comic, n)} alt={C.pageAlt(n, comic.title)} fill sizes="(max-width: 720px) 92vw, 45vw" unoptimized draggable={false} priority={n <= 4} />
    : <span className="pg__blank" />);

  /** qopan hissənin (qanadın) arxası: iki səhifədə – kitabda vərəqin arxasındakı səhifə, telefonda – nazik kağızdan görünən öz rəsmi */
  const flapOf = (kind: 'fwd' | 'back') => {
    const n = single ? (kind === 'fwd' ? f + 1 : f) : kind === 'fwd' ? 2 * f + 2 : 2 * f - 1;
    return (
      <div ref={(el) => { flapRef.current[kind] = el; }} className={`curl curl--${kind}`} aria-hidden="true">
        <div className="curl__flap" data-ghost={single ? '' : undefined}>
          {n >= 1 && n <= pages && n <= reach ? <Image src={comicPage(comic, n)} alt="" fill sizes="(max-width: 720px) 92vw, 45vw" unoptimized draggable={false} /> : null}
          <i className="curl__sheen" />
        </div>
      </div>
    );
  };

  const toggleSound = () => { const on = !sound; setSound(on); setSoundEnabled(on); if (on) { unlockSound(); playPageTurn(1); } };

  return createPortal(
    <div className={`reader${single ? ' reader--single' : ''}${closing ? ' is-closing' : ''}`} role="dialog" aria-modal="true" aria-label={C.dialog(`${comic.series} ${comic.issue}: ${comic.title}`)}>
      <button ref={closeRef} type="button" className="reader__close" onClick={close} aria-label={C.close}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
      </button>
      <button type="button" className="reader__close reader__sound" onClick={toggleSound} aria-pressed={sound} aria-label={sound ? C.soundOff : C.soundOn}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor" />
          {sound ? <path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11" /> : <path d="m16 9.5 5 5m0-5-5 5" />}
        </svg>
      </button>
      <div className="reader__stage" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={() => finishDrag(null)} onPointerLeave={() => peekTo(null)}>
        <div ref={flyRef} className="reader__fly">
          <div className="reader__shift" data-pos={single ? 'open' : pos}>
            <div ref={coverRef} className="reader__cover-rect" aria-hidden="true" />
            <div ref={bookRef} className="book" data-pos={pos}>
              {shown.map((n) => <div key={n} className="pg" data-role={roleOf(n)} data-cover={n === 1 ? '' : undefined}>{page(n)}</div>)}
              <i ref={(el) => { shadeRef.current.fwd = el; }} className="curl__shade" aria-hidden="true" />
              <i ref={(el) => { shadeRef.current.back = el; }} className="curl__shade curl__shade--back" aria-hidden="true" />
              {flapOf('fwd')}
              {flapOf('back')}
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
