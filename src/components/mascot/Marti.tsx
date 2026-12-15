'use client';

import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { prefersReducedMotion } from '@/hooks/useReducedMotion';
import { INTRO_CANCEL, INTRO_READY, INTRO_WAIT, PULL_DELAY } from '@/lib/intro';
import { getMascot, MASCOT_PICK, MASCOTS, nextMascot, swapMascot, type MascotId } from '@/lib/mascot';
import { introOpen } from './HeroIntro';
import { MartiPlayer, type MartiAction } from './MartiPlayer';

/** Maskotun "göndərdiyi" keçidlər: menyu, Məhsullar, Partnyorluq, slayd və bölmə düymələri */
const TARGETS = '.nav__links a, .nav__more-list a, .mega-btn, .partner-btn, .hero__cta, .shelf-more a, .quest__play, .deals .btn--dark';
/** Toxunuşda növbə ilə göstərilən hərəkətlər */
const TRICKS: MartiAction[] = ['talk', 'thumbs'];
/** Göz şüasının çəkildiyi və hədəfin "işıqlandığı" vaxt (ms) – qısa saxlanılıb */
const BEAM_MS = 420;
const LETTER_MS = 1000; // loqo daha yavaş uçur ki, görünsün (CSS: marti-m-fly + marti-m-hit)
/** Əvəzlənmə animasiyasının müddəti (mascot.css ilə eyni); maskot ortasında dəyişir */
const SWAP_MS = 1000;
/** Kənara bu qədər yaxın maskot "yanda durur" sayılır (px) */
const SIDE_PX = 48;

/** Maskot ekranın kənarında (sürüşdürmə zolağının yanında) və ya kataloqun yan panelinin yanındadırmı */
function atSide(el: HTMLElement): boolean {
  const r = el.getBoundingClientRect();
  if (r.left <= SIDE_PX || r.right >= document.documentElement.clientWidth - SIDE_PX) return true;
  const panel = document.querySelector('.lsb')?.getBoundingClientRect();
  return !!panel && r.left - panel.right <= SIDE_PX && panel.left - r.right <= SIDE_PX && r.top < panel.bottom && r.bottom > panel.top;
}

/** Toxunuşda göstərilən replikalar (ilk salam maskota görə ayrıca verilir) */
const HELLO = [
  'Endirimləri qaçırmayın – mən gözləyirəm!',
  'Oyunu oynamısınız? Siyahını mənim kimi sürətli yığın!',
  'Megastore-da kartınız Ozio-dur!',
  'Bir şey axtarırsınız? Menyuya klikləyin – yolu göstərim.'
];

/** növbəti jest: danışmaq və "əla" növbə ilə */
const trickOf = (n: number): MartiAction => TRICKS[n % TRICKS.length];

/** x, y – hədəf düymə; from – effektin maskotdan çıxdığı yer (sinəsi); bolts – ildırımın qırıq xətləri (yalnız qızda) */
interface Beam { x: number; y: number; from: [number, number]; bolts: string[] }

/** ildırım: iki nöqtə arasında qırıq xətt; uclar sabitdir, ortası təsadüfi yana sapır */
function bolt(a: [number, number], b: [number, number], spread: number): string {
  const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len, ny = dx / len, n = Math.max(6, Math.round(len / 38));
  let d = `M${a[0].toFixed(1)} ${a[1].toFixed(1)}`;
  for (let i = 1; i < n; i++) {
    const t = i / n, k = (Math.random() * 2 - 1) * spread * Math.sin(Math.PI * t);
    d += ` L${(a[0] + dx * t + nx * k).toFixed(1)} ${(a[1] + dy * t + ny * k).toFixed(1)}`;
  }
  return `${d} L${b[0].toFixed(1)} ${b[1].toFixed(1)}`;
}

/** Ekranda hazırda görünən kadrda gözlərin yeri (px); klip hələ başlamayıbsa ilk kadrınkı */
function eyePoints(view: HTMLCanvasElement): [number, number][] {
  const { clip, eyes } = MASCOTS[getMascot()].beam;
  const f = view.dataset.clip === clip ? Number(view.dataset.frame) / 2 : 0;
  const a = eyes[Math.min(eyes.length - 1, Math.floor(f))], b = eyes[Math.min(eyes.length - 1, Math.ceil(f))];
  const [lx, ly, rx, ry] = a.map((v, i) => v + (b[i] - v) * (f % 1));
  const r = view.getBoundingClientRect();
  const at = (x: number, y: number): [number, number] => [r.left + (x / view.width) * r.width, r.top + (y / view.height) * r.height];
  return [at(lx, ly), at(rx, ry)];
}

/** Effektin maskotdan çıxdığı yer (ekran px): Kapitan M-də sinəsindəki M nişanı, MegaFlash-da sinəsindəki ildırım nişanı (duruş klipinin hər kadrı üçün ölçülüb), başqa hallarda sinənin təxmini yeri */
function chestPoint(view: HTMLCanvasElement): [number, number] {
  const r = view.getBoundingClientRect(), { chest } = MASCOTS[getMascot()];
  if (!chest) return [r.left + r.width / 2, r.top + r.height * 0.4];
  // ölçülər yalnız duruş klipi üçündür; başqa klipdə (uçuş, danışma) onların ortası – nişanın təxmini yeri
  if (view.dataset.clip !== 'idle') {
    const mx = chest.reduce((t, c) => t + c[0], 0) / chest.length, my = chest.reduce((t, c) => t + c[1], 0) / chest.length;
    return [r.left + (mx / view.width) * r.width, r.top + (my / view.height) * r.height];
  }
  const f = Number(view.dataset.frame) / 2, last = chest.length - 1;
  const a = chest[Math.min(last, Math.floor(f))], b = chest[Math.min(last, Math.ceil(f))];
  const x = a[0] + (b[0] - a[0]) * (f % 1), y = a[1] + (b[1] - a[1]) * (f % 1);
  return [r.left + (x / view.width) * r.width, r.top + (y / view.height) * r.height];
}

/**
 * Megastore maskotu "Marti": səhifə ilə birlikdə uçaraq aşağı enir, hover/toxunuşa reaksiya verir,
 * menyu keçidinə klikləyəndə gözlərindən hədəfə işıq göndərir və keçidi açır (~0,4 san).
 */
export function Marti() {
  const pathname = usePathname();
  const rootRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const [bubble, setBubble] = useState<string | null>(null);
  const [move, setMove] = useState<{ action: MartiAction; run: number }>({ action: 'idle', run: 0 });
  const [beam, setBeam] = useState<Beam | null>(null);
  const beamRef = useRef<SVGSVGElement>(null);
  const [swaps, setSwaps] = useState(0);
  const [swapping, setSwapping] = useState(false);
  const swapTimers = useRef<number[]>([]);
  const swapBusy = useRef(false);
  const trick = useRef(0);
  const hello = useRef(0);
  const bubbleTimer = useRef(0);
  /** istifadəçinin sürükləyib qoyduğu yer (ekran px); null – adi uçuş yolu */
  const spot = useRef<{ x: number; y: number } | null>(null);
  const drag = useRef<{ id: number; sx: number; sy: number; x: number; y: number; moved: boolean } | null>(null);
  const dragged = useRef(false);
  /** barmaqla toxunuşun işləndiyi an – ardınca gələn klik təkrar sayılmasın */
  const tappedAt = useRef(0);
  /** giriş videosu yüklənir, maskot "gözləyin" deyir */
  const waiting = useRef(false);

  const say = useCallback((text: string, ms = 2600) => {
    setBubble(text);
    window.clearTimeout(bubbleTimer.current);
    bubbleTimer.current = window.setTimeout(() => setBubble(null), ms);
  }, []);

  const play = useCallback((action: MartiAction) => {
    if (MASCOTS[getMascot()].calm && TRICKS.includes(action)) return; // sakit maskot duruşunu pozmur
    setMove((m) => ({ action, run: m.run + 1 }));
  }, []);

  /* ---------- scroll ilə uçuş: yuxarıdan aşağı enir, sürətə görə əyilir ---------- */
  useEffect(() => {
    const root = rootRef.current, body = bodyRef.current;
    if (!root || !body) return;
    let y = -1, lastScroll = window.scrollY, velocity = 0, raf = 0, flying = false, movedAt = 0, showUntil = 0;
    // başlığın hündürlüyü yalnız ölçü dəyişəndə oxunur: hər kadrda getComputedStyle bütün səhifənin üslubunu yenidən hesablatdırırdı
    let header = 120, shownTf = '', left0 = false;
    const measure = () => { header = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h')) || 120; };
    measure();
    window.addEventListener('resize', measure);
    const frame = () => {
      raf = requestAnimationFrame(frame);
      // giriş videosu ekrandadır: maskot gizlidir, heç nə hesablanmır (video rəvan oynasın)
      // (scrollY da oxunmur: o da brauzeri səhifənin yerləşməsini hesablamağa məcbur edir)
      if (introOpen()) { lastScroll = -1; return; }
      // əvvəlcə bütün ölçülər oxunur, sonra yazılır – brauzer kadr ərzində yerləşməni bir dəfə hesablayır
      const doc = document.documentElement;
      const scrollY = window.scrollY, vh = innerHeight, vw = doc.clientWidth;
      const progress = Math.min(1, scrollY / Math.max(1, doc.scrollHeight - vh));
      const h = root.offsetHeight, w = root.offsetWidth, base = root.offsetLeft;
      const top = document.getElementById('siteHeader')?.getBoundingClientRect().bottom ?? 0;
      const cart = document.querySelector<HTMLElement>('.cartbar');
      const at = spot.current;
      const left = at ? Math.max(0, Math.min(at.x, vw - w)) : base;
      // maskot başlığın və səbət zolağının altına girmir
      let bottom = vh;
      if (cart && !(cart.classList.contains('is-hidden') && !cart.classList.contains('is-receiving'))) {
        const c = cart.getBoundingClientRect();
        if (c.left < left + w && c.right > left && c.top < vh) bottom = c.top;
      }
      // dəstək düyməsinin də üstündə dayanır
      const help = document.querySelector('.help__fab')?.getBoundingClientRect();
      if (help && help.width && help.left < left + w && help.right > left) bottom = Math.min(bottom, help.top);
      const free = vh - header - h - 110;
      const target = header + 14 + free * (0.08 + progress * 0.84);
      const reduced = prefersReducedMotion();
      y = y < 0 || reduced ? target : y + (target - y) * 0.08;
      const d = lastScroll < 0 ? 0 : scrollY - lastScroll; // giriş təzə bağlanıb: sıçrayış uçuş sayılmasın
      lastScroll = scrollY;
      velocity += (Math.max(-60, Math.min(60, d)) - velocity) * 0.15;
      if (at) y = at.y;
      // +10: maskot yerində yuxarı-aşağı yellənir
      y = Math.max(top + 12, Math.min(y, bottom - h - 4));
      // maskot karusel oxunun üstündən keçəndə ox maskotun altında qalır, amma basıla bilir: maskot toxunuşu buraxır
      let overCtl = false;
      if (!drag.current) {
        for (const a of document.querySelectorAll<HTMLElement>('.carousel__arrow:not(:disabled)')) {
          const r = a.getBoundingClientRect();
          if (r.width && r.left < left + w && r.right > left && r.top < y + h && r.bottom > y) { overCtl = true; break; }
        }
      }
      if (overCtl !== root.classList.contains('is-over-ctl')) root.classList.toggle('is-over-ctl', overCtl);
      // yazılar: yalnız dəyişəndə
      const tf = `translate3d(${(left - base).toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      if (tf !== shownTf) root.style.transform = shownTf = tf;
      const isLeft = left + w / 2 < vw / 2;
      if (isLeft !== left0) root.classList.toggle('is-left', (left0 = isLeft));
      const clipNow = body.querySelector<HTMLCanvasElement>('canvas')?.dataset.clip;
      const showing = clipNow === 'show' || clipNow === 'dive'; // şou və dalış uçuşla kəsilmir
      // sürətə görə yana əyilmə/uzanma yoxdur: maskot sürətli sürüşdürmədə də dik qalır
      // sürüşəndə havaya qalxıb uçur, dayananda bir az sonra yerə "qonur"
      const moving = Math.abs(velocity) > 5 && !reduced;
      if (moving) movedAt = performance.now();
      const now = performance.now();
      const mascot = MASCOTS[getMascot()];
      // uçuş klipi duruşla eynidirsə (robot), dəyişmir – yoxsa animasiya əvvəldən başlayıb sıçrayardı
      const hovers = !!mascot.fly && mascot.fly.file === mascot.idle?.file;
      // yuxarı sürüşdürəndə şousu bunun üçün olan maskot (Kapitan M) şousunu, aşağı sürüşdürəndə "dive" klipini oynayır;
      // ardınca 3 san dincəlir (bu müddətdə klip bitəndən sonra adi uçuş davam edir)
      const special = moving && !showing && now > showUntil ? (velocity < 0 ? (mascot.show?.scrollUp ? 'show' : null) : mascot.dive ? 'dive' : null) : null;
      if (special) {
        const cfg = special === 'show' ? mascot.show! : mascot.dive!;
        showUntil = now + (cfg.frames / cfg.fps) * 1000 + 3000;
        if (flying) { flying = false; root.classList.remove('is-flying'); }
        play(special);
      // dalışı olan maskotun köhnə yan uçuşu (fly) yoxdur: dalışlar arasında görünməsin
      } else if (moving && !flying && !showing && !mascot.dive && !hovers && now > showUntil - 3000) { flying = true; play('fly'); root.classList.add('is-flying'); }
      if (flying && performance.now() - movedAt > 500) { flying = false; play('idle'); root.classList.remove('is-flying'); }
    };
    frame();
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', measure); };
  }, [pathname, play]);

  /* ---------- klik: göz şüası hədəfə, sonra keçid ---------- */
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const el = (e.target as Element | null)?.closest<HTMLElement>(TARGETS);
      const view = bodyRef.current?.querySelector('canvas');
      if (!el || !view || prefersReducedMotion()) return;
      if (el.getAttribute('target') === '_blank') return; // yeni pəncərə gecikdirilsə, brauzer onu bloklaya bilər
      if (!view.dataset.frame) return; // maskotun şəkli hələ yüklənməyib
      if (document.querySelector('.intro:not(.is-hidden)')) return; // giriş videosu ekrandadır – maskot görünmür
      if (el.dataset.martiGo) { delete el.dataset.martiGo; return; }
      if (el.getAttribute('aria-expanded') === 'true') return; // açıq menyunu bağlamaq gecikməsin
      e.preventDefault();
      e.stopPropagation();
      const t = el.getBoundingClientRect();
      const tx = t.left + t.width / 2, ty = t.top + t.height / 2;
      const me = MASCOTS[getMascot()];
      const from = chestPoint(view);
      setBeam({ x: tx, y: ty, from, bolts: me.strike === 'lightning' ? [bolt(from, [tx, ty], 34), bolt(from, [tx, ty], 50), bolt(from, [tx, ty], 22)] : [] });
      if (me.beam.clip !== 'idle') play(me.beam.clip); // 'idle' onsuz da oynayır
      say(`${(el.textContent || '').trim() || 'Gedirik'}!`, 1400);
      window.setTimeout(() => {
        setBeam(null);
        el.dataset.martiGo = '1';
        el.click();
      }, me.strike === 'letter' ? LETTER_MS : BEAM_MS);
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, [say, play]);

  // maskot hərəkət etdikcə şüanın başlanğıcı gözlərin üstündə qalır
  useEffect(() => {
    const view = bodyRef.current?.querySelector('canvas');
    if (!beam || !view || MASCOTS[getMascot()].strike !== 'eyes') return; // M və ildırım sinədən çıxır, gözə bağlı deyil
    let raf = 0;
    const follow = () => {
      raf = requestAnimationFrame(follow);
      const eyes = eyePoints(view);
      beamRef.current?.querySelectorAll('line').forEach((line, i) => {
        line.setAttribute('x1', String(eyes[i][0]));
        line.setAttribute('y1', String(eyes[i][1]));
      });
      const g = beamRef.current?.querySelector('linearGradient');
      g?.setAttribute('x1', String(eyes[0][0]));
      g?.setAttribute('y1', String(eyes[0][1]));
    };
    follow();
    return () => cancelAnimationFrame(raf);
  }, [beam]);

  /* ---------- salam: ilk dəfə bir neçə saniyədən sonra; boş qalanda arabir hərəkət edir ---------- */
  useEffect(() => {
    let hi = 0;
    const greet = () => {
      // giriş ekrandadır və ya video yüklənənədək "gözləyin" deyir – salam sonraya qalır
      if (document.querySelector('.intro:not(.is-hidden)') || waiting.current) { hi = window.setTimeout(greet, 500); return; }
      play('talk');
      say(MASCOTS[getMascot()].hello, 3800);
    };
    hi = window.setTimeout(greet, 2600);
    const idle = window.setInterval(() => {
      if (document.hidden || prefersReducedMotion() || rootRef.current?.classList.contains('is-flying')) return;
      const clipNow = bodyRef.current?.querySelector('canvas')?.dataset.clip;
      if (clipNow === 'show' || clipNow === 'dive') return;
      play(trickOf(trick.current += 1));
    }, 14000);
    return () => { window.clearTimeout(hi); window.clearInterval(idle); };
  }, [say, play]);

  useEffect(() => () => swapTimers.current.forEach((t) => window.clearTimeout(t)), []);

  /* ---------- giriş videosu yüklənməmiş səhifə sürüşdürülüb: maskot gözlədir, video hazır olanda aşağı uçub onu gətirir ---------- */
  useEffect(() => {
    let dive = 0;
    const onWait = () => { waiting.current = true; play('talk'); say('Bir az gözləyin… video yüklənir!', 60000); };
    const onReady = () => {
      say('Hazırdır! Gəlin baxaq!', PULL_DELAY + 300);
      play(MASCOTS[getMascot()].dive ? 'dive' : 'fly');
      rootRef.current?.classList.add('is-diving');
      window.clearTimeout(dive);
      // video maskotu örtəndən sonra yerinə qayıdır (giriş açıqkən maskot onsuz da gizlidir)
      // salam isə video bağlanandan sonraya qalır
      dive = window.setTimeout(() => { waiting.current = false; rootRef.current?.classList.remove('is-diving'); }, PULL_DELAY + 900);
    };
    const onCancel = () => { waiting.current = false; window.clearTimeout(bubbleTimer.current); setBubble(null); };
    window.addEventListener(INTRO_WAIT, onWait);
    window.addEventListener(INTRO_READY, onReady);
    window.addEventListener(INTRO_CANCEL, onCancel);
    return () => {
      window.clearTimeout(dive);
      window.removeEventListener(INTRO_WAIT, onWait);
      window.removeEventListener(INTRO_READY, onReady);
      window.removeEventListener(INTRO_CANCEL, onCancel);
    };
  }, [say, play]);

  // "Maskotlarımız" bölməsində seçilən maskot küncdəkini əvəz edir
  const swapRef = useRef<(to?: MascotId) => void>(() => {});
  useEffect(() => {
    const onPick = (e: Event) => swapRef.current((e as CustomEvent<MascotId>).detail);
    window.addEventListener(MASCOT_PICK, onPick);
    return () => window.removeEventListener(MASCOT_PICK, onPick);
  }, []);

  const react = () => {
    if (move.action !== 'idle' && move.action !== 'fly') return; // başlanmış hərəkət yarımçıq kəsilməsin
    play(trickOf(trick.current++));
    hello.current = (hello.current + 1) % HELLO.length;
    say(HELLO[hello.current]);
  };

  /** Fırlanıb yox olur, o biri (və ya seçilən) maskot kimi geri qayıdır */
  const swap = (to: MascotId = nextMascot()) => {
    if (swapping || swapBusy.current) return;
    if (to === getMascot()) { play('thumbs'); say(MASCOTS[to].hello, 3200); return; }
    const arrive = () => { swapMascot(to); setSwaps((n) => n + 1); play(MASCOTS[to].calm ? 'idle' : 'thumbs'); };
    const greet = () => { setSwapping(false); say(MASCOTS[getMascot()].hello, 3200); };
    window.clearTimeout(bubbleTimer.current);
    setBubble(null);
    if (prefersReducedMotion()) { arrive(); greet(); return; }
    // o biri maskot yüklənəndən sonra fırlanır ki, zəif internetdə köhnəsi geri qayıtmasın
    swapBusy.current = true;
    const spin = () => {
      swapBusy.current = false;
      setSwapping(true);
      swapTimers.current = [window.setTimeout(arrive, SWAP_MS / 2), window.setTimeout(greet, SWAP_MS)];
    };
    const other = MASCOTS[to];
    const next = new Image();
    next.src = `${other.sheets}/${other.idle?.file ?? 'idle'}.webp`;
    if (next.complete) { spin(); return; }
    say('Bir saniyə…', 4000);
    next.onload = () => { window.clearTimeout(bubbleTimer.current); setBubble(null); spin(); };
    next.onerror = () => { swapBusy.current = false; };
  };

  useEffect(() => { swapRef.current = swap; });

  /** şousu olan maskot gələndən bəri şousunu göstəribmi (göstəribsə, növbəti toxunuş maskotu dəyişir) */
  const showed = useRef(-1);
  /** toxunuş/klik: kənarda duran maskot dəyişir (şousu olan maskot əvvəlcə bir dəfə şousunu göstərir), ortada olan hərəkət edir */
  const activate = () => {
    if (!atSide(rootRef.current!)) { react(); return; }
    const show = MASCOTS[getMascot()].show;
    if (!show || show.scrollUp || showed.current === swaps) { swap(); return; }
    showed.current = swaps;
    window.clearTimeout(bubbleTimer.current);
    setBubble(null);
    play('show');
  };

  if (pathname === '/oyun') return null;

  return (
    <>
      <div ref={rootRef} className={swapping ? 'marti is-swapping' : 'marti'}>
        {bubble && <p className="marti__bubble" role="status">{bubble}</p>}
        <button
          type="button"
          className="marti__btn"
          aria-label="Megastore maskotu: kənarda toxunanda növbəti maskotla əvəzlənir (sürükləyib yerini dəyişə bilərsiniz)"
          onPointerEnter={(e) => { if (e.pointerType === 'mouse') react(); }}
          onClick={(e) => {
            if (e.timeStamp - tappedAt.current < 700) return;
            if (dragged.current) dragged.current = false;
            else activate();
          }}
          onPointerDown={(e) => {
            const r = rootRef.current!.getBoundingClientRect();
            dragged.current = false;
            e.currentTarget.setPointerCapture(e.pointerId); // sürətli hərəkətdə də hadisələr itməsin
            drag.current = { id: e.pointerId, sx: e.clientX, sy: e.clientY, x: r.left, y: r.top, moved: false };
          }}
          onPointerMove={(e) => {
            const d = drag.current;
            if (!d || d.id !== e.pointerId) return;
            const dx = e.clientX - d.sx, dy = e.clientY - d.sy;
            if (!d.moved && Math.hypot(dx, dy) < (e.pointerType === 'mouse' ? 8 : 22)) return;
            if (!d.moved) { d.moved = true; dragged.current = true; }
            spot.current = { x: d.x + dx, y: d.y + dy };
          }}
          onPointerUp={(e) => {
            // barmaq azacıq sürüşəndə brauzer klik göndərmir – toxunuşu burada tuturuq
            if (e.pointerType !== 'mouse' && drag.current && !drag.current.moved) {
              tappedAt.current = e.timeStamp;
              activate();
            }
            drag.current = null;
          }}
          onPointerCancel={() => { drag.current = null; }}
        >
          {swapping && (
            <span className="marti__burst" aria-hidden="true">
              {Array.from({ length: 12 }, (_, i) => <i key={i} style={{ '--i': i } as CSSProperties} />)}
            </span>
          )}
          <div ref={bodyRef} className="marti__body">
            <div className="marti__bob">
              <MartiPlayer action={move.action} run={move.run} who={swaps} onDone={() => play('idle')} />
            </div>
          </div>
        </button>
      </div>
      {beam && MASCOTS[getMascot()].strike === 'eyes' && (
        <svg ref={beamRef} className="marti-beam" aria-hidden="true">
          <defs>
            <linearGradient id="martiBeam" gradientUnits="userSpaceOnUse" x2={beam.x} y2={beam.y}>
              <stop offset="0" stopColor="#fff6bd" />
              <stop offset="1" stopColor="#ffd400" />
            </linearGradient>
          </defs>
          {[0, 1].map((i) => (
            <line key={i} x2={beam.x} y2={beam.y} pathLength={1} />
          ))}
          <circle cx={beam.x} cy={beam.y} r="10" />
        </svg>
      )}
      {beam && MASCOTS[getMascot()].strike === 'lightning' && (
        <svg className="marti-beam marti-beam--bolt" aria-hidden="true">
          {beam.bolts.map((d, i) => <path key={i} d={d} pathLength={1} style={{ animationDelay: `${i * 0.03}s` }} />)}
          <circle cx={beam.x} cy={beam.y} r="10" />
        </svg>
      )}
      {beam && MASCOTS[getMascot()].strike === 'letter' && (
        <div className="marti-m" aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="marti-m__l" src="/brand/megastore-logo.png" alt="" width={269} height={326} style={{ left: beam.from[0], top: beam.from[1], '--dx': `${beam.x - beam.from[0]}px`, '--dy': `${beam.y - beam.from[1]}px` } as CSSProperties} />
          <i className="marti-m__ring" style={{ left: beam.x, top: beam.y }} />
        </div>
      )}
    </>
  );
}
