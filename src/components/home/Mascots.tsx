'use client';

import Image from 'next/image';
import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from 'react';
import { AR_MODELS, MascotAR } from '@/components/home/MascotAR';
import { CELL } from '@/components/mascot/MartiPlayer';
import { Section } from '@/components/ui/Section';
import { MASCOT_PROFILES, MASCOT_TEXT } from '@/data/mascots';
import { prefersReducedMotion } from '@/hooks/useReducedMotion';
import { getMascot, MASCOT_CHANGE, MASCOT_PICK, MASCOTS, type MascotId } from '@/lib/mascot';

/** kartların sırası: oğlan – solda, robot – ortada, qız – sağda */
const CARDS: MascotId[] = ['oglan', 'robot', 'qiz'];

/** Kartın sakit şəkli: şou yüklənənədək, hərəkət azaldılanda və arxa üzdə; fayl adı dəyişəndə nömrəni artır – keş */
const PHOTOS: Record<MascotId, { src: string; w: number; h: number }> = {
  oglan: { src: '/brand/crew/oglan-1.webp', w: 342, h: 701 },
  robot: { src: '/brand/crew/robot-1.webp', w: 329, h: 618 },
  qiz: { src: '/brand/crew/qiz-1.webp', w: 343, h: 697 },
};

/** yazılmış hissə + (hələ yazılmayan hissənin görünməyən kölgəsi: mətn yazılarkən sətirlər yerindən tərpənmir) */
function Typed({ text, from, typed }: { text: string; from: number; typed: number }) {
  const n = Math.max(0, Math.min(text.length, typed - from));
  return (
    <>
      {text.slice(0, n)}
      {typed >= from && n < text.length && <i className="crew__caret" />}
      <span className="crew__ghost">{text.slice(n)}</span>
    </>
  );
}

/** son kadr bu qədər saniyə saxlanılır, sonra şou təkrarlanır */
const HOLD_S = 1;

/** kartdakı maskot öz şousunu (MASCOTS[id].show) dövrlə oynayır; yalnız kart ekranda olanda yüklənir və oynayır */
function Figure({ id, name }: { id: MascotId; name: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [live, setLive] = useState(false);
  const photo = PHOTOS[id];

  useEffect(() => {
    const canvas = ref.current, ctx = canvas?.getContext('2d');
    const { sheets, show } = MASCOTS[id];
    if (!canvas?.parentElement || !ctx || !show || prefersReducedMotion()) return;
    const img = new window.Image(); // "Image" adı next/image-ə aiddir
    let raf = 0, time = 0, last = 0, drawn = -1;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (!img.complete || !img.naturalWidth) return;
      time += last ? Math.min(100, now - last) : 0;
      last = now;
      const f = Math.min(show.frames - 1, Math.floor((time / 1000) * show.fps) % (show.frames + show.fps * HOLD_S));
      if (f === drawn) return;
      ctx.clearRect(0, 0, CELL.w, CELL.h);
      ctx.drawImage(img, (f % CELL.cols) * CELL.w, Math.floor(f / CELL.cols) * CELL.h, CELL.w, CELL.h, 0, 0, CELL.w, CELL.h);
      if (drawn < 0) setLive(true);
      drawn = f;
    };
    const watch = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(raf);
      last = 0;
      if (!entry.isIntersecting) return;
      if (!img.src) img.src = `${sheets}/${show.file}.webp`;
      raf = requestAnimationFrame(tick);
    }, { rootMargin: '700px 0px' }); // kart görünməzdən xeyli əvvəl yüklənməyə başlasın ki, gəldikdə artıq hazır olsun
    watch.observe(canvas.parentElement);
    return () => { watch.disconnect(); cancelAnimationFrame(raf); };
  }, [id]);

  return (
    <>
      <Image className="crew__photo" src={photo.src} width={photo.w} height={photo.h} alt={name} sizes="(max-width: 899px) 140px, 160px" hidden={live} />
      <canvas ref={ref} className="crew__show" width={CELL.w} height={CELL.h} role="img" aria-label={name} hidden={!live} />
    </>
  );
}

function Card({ id, index, current, onAR }: { id: MascotId; index: number; current: boolean; onAR: (id: MascotId) => void }) {
  const p = MASCOT_PROFILES[id];
  const photo = PHOTOS[id];
  // üzərinə gələndə / seçiləndə kiçik sıçrayış; animasiya bitəndə sıfırlanır
  const [hop, setHop] = useState(false);
  const wave = () => setHop(true);

  // kartın arxa üzü: çevriləndə mətn AI yazısı kimi hərf-hərf yazılır
  const b = p.back;
  const [flipped, setFlipped] = useState(false);
  const [typed, setTyped] = useState(0);
  const total = b.alias.length + b.power.length + b.motto.length + b.story.length;
  const flip = () => {
    const next = !flipped;
    setFlipped(next);
    if (next) setTyped(prefersReducedMotion() ? total : 0);
  };
  useEffect(() => {
    if (!flipped || prefersReducedMotion()) return;
    let n = 0, tick = 0;
    const start = window.setTimeout(() => { // çevrilmə bitəndə başlayır
      tick = window.setInterval(() => {
        n = Math.min(total, n + 3);
        setTyped(n);
        if (n >= total) window.clearInterval(tick);
      }, 28);
    }, 420);
    return () => { window.clearTimeout(start); window.clearInterval(tick); };
  }, [flipped, total]);
  const o1 = b.alias.length, o2 = o1 + b.power.length, o3 = o2 + b.motto.length;

  return (
    <li
      className={`crew__card crew__card--${id}${current ? ' is-current' : ''}${flipped ? ' is-flipped' : ''}`}
      style={{ '--i': index } as CSSProperties}
      onPointerEnter={wave}
      onClick={(e) => { if (!(e.target as HTMLElement).closest('button')) flip(); }}
    >
      <div className="crew__flip">
      <div className="crew__face crew__face--front" inert={flipped}>
      <div className="crew__stage">
        <span className="crew__glow" aria-hidden="true" />
        <span className="crew__podium" aria-hidden="true" />
        <span className={`crew__fig${hop ? ' is-hop' : ''}`} onAnimationEnd={(e) => { if (e.animationName === 'crew-hop') setHop(false); }}>
          <Figure id={id} name={p.name} />
        </span>
        {current && <span className="crew__badge">{MASCOT_TEXT.current}</span>}
      </div>
      <div className="crew__body">
        <span className="crew__role">{p.role}</span>
        <h3 className="crew__name">{p.name}</h3>
        <p className="crew__about">{p.about}</p>
        <ul className="crew__traits" aria-label={`${p.name}: bacarıqlar`}>
          {p.traits.map((t) => <li key={t}>{t}</li>)}
        </ul>
        <button className="crew__more" type="button" aria-expanded={flipped} onClick={flip}>{MASCOT_TEXT.flip} <span aria-hidden="true">↻</span></button>
        {AR_MODELS[id] && (
          <button className="crew__ar" type="button" aria-haspopup="dialog" onClick={() => onAR(id)}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 20 7.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9" /></svg>
            {MASCOT_TEXT.ar.button}
          </button>
        )}
        <button
          className="crew__pick"
          type="button"
          aria-pressed={current}
          aria-label={MASCOT_TEXT.pickLabel(p.name)}
          onClick={() => { wave(); window.dispatchEvent(new CustomEvent(MASCOT_PICK, { detail: id })); }}
        >
          {current ? `✓ ${MASCOT_TEXT.current}` : MASCOT_TEXT.pick}
        </button>
      </div>
      </div>
      <div className="crew__face crew__face--back" style={{ '--pic': `url(${photo.src})` } as CSSProperties} inert={!flipped}>
        <span className="crew__role">{p.name}</span>
        <h4 className="crew__alias"><Typed text={b.alias} from={0} typed={typed} /></h4>
        <div className="crew__sr sr-only">{b.alias}. {MASCOT_TEXT.labels.power}: {b.power}. {MASCOT_TEXT.labels.motto}: {b.motto}. {b.story}</div>
        <dl className="crew__lore" aria-hidden="true">
          <div><dt>{MASCOT_TEXT.labels.power}</dt><dd><Typed text={b.power} from={o1} typed={typed} /></dd></div>
          <div><dt>{MASCOT_TEXT.labels.motto}</dt><dd className="crew__motto"><Typed text={b.motto} from={o2} typed={typed} /></dd></div>
          <div><dt>{MASCOT_TEXT.labels.story}</dt><dd className="crew__story"><Typed text={b.story} from={o3} typed={typed} /></dd></div>
        </dl>
        <button className="crew__more crew__more--back" type="button" onClick={flip}>↻ {MASCOT_TEXT.flipBack}</button>
      </div>
      </div>
    </li>
  );
}

/** küncdəki maskot dəyişəndə bölmə yenilənir */
const subscribe = (cb: () => void) => {
  window.addEventListener(MASCOT_CHANGE, cb);
  return () => window.removeEventListener(MASCOT_CHANGE, cb);
};

/** Ana səhifə: maskotların tanıtımı; seçilən maskot küncdəki köməkçini əvəz edir (bax: Marti) */
export function Mascots() {
  const current = useSyncExternalStore(subscribe, getMascot, () => null);
  const [ar, setAr] = useState<MascotId | null>(null);

  return (
    <Section id="maskotlar" titleId="crewTitle" eyebrow={MASCOT_TEXT.eyebrow} title={MASCOT_TEXT.title} lead={MASCOT_TEXT.lead}>
      <ul className="crew">
        {CARDS.map((id, i) => <Card key={id} id={id} index={i} current={current === id} onAR={setAr} />)}
      </ul>
      <MascotAR id={ar} onClose={() => setAr(null)} />
    </Section>
  );
}
