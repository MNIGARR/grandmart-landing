'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { GAME_LEVELS } from '@/data/game';
import { PRODUCT_BY_ID } from '@/data/products';
import { useCartActions } from '@/hooks/useCartActions';
import { money } from '@/lib/format';
import { readStorage, writeStorage } from '@/lib/storage';
import type { GameController, Move } from './scene';
import { CartDock } from './hud/CartDock';
import { FailedCard, IntroCard, LoadingCard, PauseCard, WonCard, WrongCard } from './hud/Cards';
import { ControlHints } from './hud/ControlHints';
import { Glyph } from './hud/Glyph';
import { HeldCard } from './hud/HeldCard';
import { ShoppingList } from './hud/ShoppingList';
import { clock, countOf, name, type Picked } from './hud/util';

type Phase = 'loading' | 'intro' | 'play' | 'paused' | 'wrong' | 'won' | 'failed';
const PAD: readonly { move: Move; label: string; glyph: string }[] = [
  { move: 'turnLeft', label: 'Sola dön', glyph: 'turnLeft' },
  { move: 'forward', label: 'İrəli', glyph: 'up' },
  { move: 'turnRight', label: 'Sağa dön', glyph: 'turnRight' },
  { move: 'left', label: 'Sola addım', glyph: 'left' },
  { move: 'back', label: 'Geri', glyph: 'down' },
  { move: 'right', label: 'Sağa addım', glyph: 'right' }
];

/** "Alış-veriş ustası": siyahını dəqiq yığmayınca növbəti mərhələ açılmır */
export function Game() {
  const { commit } = useCartActions();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const ctl = useRef<GameController | null>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const tipNameRef = useRef<HTMLSpanElement>(null);
  const tipPriceRef = useRef<HTMLElement>(null);
  const crossRef = useRef<HTMLSpanElement>(null);
  const [phase, setPhase] = useState<Phase>('loading');
  const [level, setLevel] = useState(0);
  const [basket, setBasket] = useState<Picked[]>([]);
  const [seconds, setSeconds] = useState(0);
  const [atTill, setAtTill] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [locked, setLocked] = useState(false);
  const [message, setMessage] = useState('');
  /** rəfdən çıxarılıb gözün qarşısına gətirilmiş məhsul */
  const [held, setHeld] = useState<string | null>(null);
  const [addedToCart, setAddedToCart] = useState(false);
  /** telefon: hərəkət cövstikasının tərəfi (yadda qalır) */
  const [stickRight, setStickRight] = useState(false);

  const data = GAME_LEVELS[level];
  const need = Object.entries(data.need);
  const missing = need.map(([id, n]) => [id, n - countOf(basket, id)] as const).filter(([, n]) => n > 0);
  const extra = [...new Set(basket.map((b) => b.id))].map((id) => [id, countOf(basket, id) - (data.need[id] ?? 0)] as const).filter(([, n]) => n > 0);
  /** siyahı dəqiq yığılıb: nə çatışan, nə artıq məhsul var (səbət dəyişəndə özü yenidən hesablanır) */
  const ready = basket.length > 0 && missing.length === 0 && extra.length === 0;
  /** ödəniş düyməsi yalnız kassada (və ya barkod oxunarkən) görünür; qalan vaxt yerini səbət siyahısı tutur */
  const showPay = (atTill || scanning) && basket.length > 0;


  // səhnənin callback-ləri həmişə son vəziyyəti görsün
  const latest = useRef({ check: () => {}, undo: () => {}, pause: () => {} });

  const messageTimer = useRef(0);
  const flash = useCallback((text: string) => {
    setMessage(text);
    window.clearTimeout(messageTimer.current);
    messageTimer.current = window.setTimeout(() => setMessage(''), 2200);
  }, []);

  const check = useCallback(() => {
    if (scanning || phase !== 'play') return;
    if (held) { flash('Əvvəlcə məhsulu arabaya atın və ya rəfə qaytarın'); return; }
    if (!atTill) { flash('Ödəniş üçün piştaxtanın qarşısında, sarı zonada dayanın'); return; }
    if (!basket.length) { flash('Səbət boşdur'); return; }
    const ok = Object.entries(GAME_LEVELS[level].need).every(([id, n]) => countOf(basket, id) === n)
      && basket.every((b) => GAME_LEVELS[level].need[b.id]);
    setScanning(true);
    ctl.current?.checkout(
      (id) => flash(`Barkod oxundu: ${name(id)} · ${money(PRODUCT_BY_ID[id].price)}`),
      () => {
        setScanning(false);
        if (ok) writeStorage('game-level', Math.min(level + 1, GAME_LEVELS.length - 1));
        else ctl.current?.unscan();
        ctl.current?.celebrate(ok);
        setPhase(ok ? 'won' : 'wrong');
      }
    );
  }, [basket, level, atTill, scanning, phase, flash, held]);

  useEffect(() => {
    let cancelled = false;
    let game: GameController | null = null;
    Promise.all([
      import('./scene'),
      import('./gfx/produceModels').then((m) => m.loadProduce()),
      import('./gfx/staffModels').then((m) => Promise.all([m.loadStaff(), m.loadShoppers()]))
    ])
      .then(([{ createGame }, produce, [staff, shoppers]]) => {
        if (cancelled || !canvasRef.current) return;
        game = createGame({
          canvas: canvasRef.current,
          produce,
          staff,
          shoppers,
          info: (id) => ({ name: name(id), price: money(PRODUCT_BY_ID[id].price) }),
          onPick: (id, key) => { setBasket((b) => [...b, { id, key }]); flash(`${name(id)} arabaya atıldı`); },
          onTooFar: () => flash('Bir az yaxınlaşın'),
          onHover: (id, x, y) => {
            const tip = tipRef.current;
            if (!tip) return;
            tip.hidden = !id;
            // nişangah məhsulun üstündə "közərir"
            crossRef.current?.classList.toggle('is-hot', !!id);
            if (id) {
              if (tip.dataset.id !== id) {
                tip.dataset.id = id;
                if (tipNameRef.current) tipNameRef.current.textContent = name(id);
                if (tipPriceRef.current) tipPriceRef.current.textContent = money(PRODUCT_BY_ID[id].price);
              }
              tip.style.left = `${x + 22}px`;
              tip.style.top = `${y + 16}px`;
            }
          },
          onZone: setAtTill,
          onLock: setLocked,
          onEscape: () => latest.current.pause(),
          onInspect: (id) => setHeld(id),
          onUndo: () => latest.current.undo(),
          onCheckoutClick: () => latest.current.check()
        });
        ctl.current = game;
        if (process.env.NODE_ENV !== 'production') (window as unknown as { __game?: GameController }).__game = game;
        setLevel(Math.min(Math.max(0, readStorage('game-level', 0)), GAME_LEVELS.length - 1));
        setStickRight(readStorage<string>('game-stick', 'left') === 'right');
        setPhase('intro');
      })
      .catch(() => { if (!cancelled) setPhase('failed'); });
    return () => { cancelled = true; game?.dispose(); ctl.current = null; };
  }, [flash]);

  const swapStick = () => { const next = !stickRight; setStickRight(next); writeStorage('game-stick', next ? 'right' : 'left'); };
  // oyun yalnız "play" vəziyyətində hərəkət edir; sayt arxada sürüşməsin
  useEffect(() => { ctl.current?.setPaused(phase !== 'play', phase === 'paused'); }, [phase]);
  // Esc: siçan kilidli olmayanda düymə buradan tutulur (kilidli olanda brauzer onu özü udur – bax onEscape)
  useEffect(() => {
    if (phase !== 'play') return;
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') latest.current.pause(); };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [phase]);
  useEffect(() => {
    const prev = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    return () => { document.documentElement.style.overflow = prev; };
  }, []);
  // oyun gedərkən təsadüfi "geri" (jest və ya düymə) oyundan atmır: çıxış yalnız "Çıxış" ilə
  const guarded = useRef(false);
  useEffect(() => {
    if (phase === 'loading' || phase === 'failed' || (phase === 'intro' && !guarded.current)) return;
    const push = () => window.history.pushState(window.history.state, '', window.location.href);
    if (!guarded.current) { guarded.current = true; push(); }
    const back = () => { push(); flash('Oyundan çıxmaq üçün “Çıxış” düyməsinə basın'); };
    window.addEventListener('popstate', back);
    return () => window.removeEventListener('popstate', back);
  }, [phase, flash]);

  useEffect(() => {
    if (phase !== 'play') return;
    const id = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [phase]);

  const play = () => {
    setPhase('play');
    ctl.current?.lock();
  };

  const start = (next: number) => {
    ctl.current?.reset();
    setLevel(next);
    setBasket([]);
    setSeconds(0);
    setAddedToCart(false);
    setPhase('intro');
  };
  const putBack = (item: Picked) => {
    ctl.current?.putBack(item.key);
    setBasket((b) => b.filter((x) => x.key !== item.key));
  };
  const undo = () => {
    const last = basket[basket.length - 1];
    if (last) putBack(last);
  };
  /** barkodlar oxunarkən fasilə yoxdur: yoxlama sona çatmalıdır */
  const pause = () => { if (phase === 'play' && !scanning) setPhase('paused'); };
  useEffect(() => { latest.current = { check, undo, pause }; });
  const baseRef = useRef<HTMLDivElement>(null);
  const knobRef = useRef<HTMLElement>(null);
  const stickId = useRef<number | null>(null);
  const aim = (e: React.PointerEvent) => {
    const r = baseRef.current!.getBoundingClientRect();
    const R = r.width / 2;
    let dx = e.clientX - (r.left + R), dy = e.clientY - (r.top + R);
    const len = Math.hypot(dx, dy), max = R * 0.62;
    if (len > max) { dx = (dx / len) * max; dy = (dy / len) * max; }
    knobRef.current!.style.transform = `translate(${dx}px, ${dy}px)`;
    const dead = 0.12, nx = dx / max, ny = -dy / max;
    ctl.current?.setStick(Math.hypot(nx, ny) < dead ? 0 : nx, Math.hypot(nx, ny) < dead ? 0 : ny);
  };
  const stickEnd = (e: React.PointerEvent) => {
    if (e.pointerId !== stickId.current) return;
    stickId.current = null;
    if (knobRef.current) knobRef.current.style.transform = '';
    ctl.current?.setStick(0, 0);
  };
  const stickEvents = {
    onPointerDown: (e: React.PointerEvent) => { if (stickId.current !== null) return; stickId.current = e.pointerId; e.currentTarget.setPointerCapture(e.pointerId); aim(e); },
    onPointerMove: (e: React.PointerEvent) => { if (e.pointerId === stickId.current) aim(e); },
    onPointerUp: stickEnd,
    onPointerCancel: stickEnd
  };
  const hold = (move: Move) => ({
    onPointerDown: (e: React.PointerEvent) => { e.currentTarget.setPointerCapture(e.pointerId); ctl.current?.setMove(move, true); },
    onPointerUp: () => ctl.current?.setMove(move, false),
    onPointerCancel: () => ctl.current?.setMove(move, false),
    onContextMenu: (e: React.MouseEvent) => e.preventDefault()
  });

  const last = level === GAME_LEVELS.length - 1;

  return (
    <div className={`game${showPay ? ' is-till' : ''}${stickRight ? ' is-right' : ''}${phase === 'play' ? ' is-play' : ''}${held ? ' has-held' : ''}`}>
      <canvas ref={canvasRef} aria-label="Virtual supermarket: gəzin və rəflərdən məhsul götürün" />
      <div className="game__vignette" aria-hidden="true" />
      <div className="game__tip" ref={tipRef} hidden>
        <div className="game__tip-row"><span ref={tipNameRef} /><b ref={tipPriceRef} /></div>
        <small><Glyph name="hand" /> Klik – götür</small>
      </div>
      <span className={`game__cross${locked ? ' is-on' : ''}`} ref={crossRef} aria-hidden="true" />
      {phase === 'play' && !locked && <p className="game__resume"><Glyph name="mouse" />Ətrafa baxmaq üçün ekrana klikləyin · Fasilə: <kbd>Esc</kbd></p>}
      {phase === 'play' && seconds < 9 && <ControlHints />}

      {held && <HeldCard id={held} onAdd={() => ctl.current?.confirm()} onBack={() => ctl.current?.release()} />}

      <ShoppingList level={level} levels={GAME_LEVELS.length} title={data.title} need={need} basket={basket} ready={ready} atTill={atTill} />

      <div className="game__top">
        <span className="game__time" aria-label="Vaxt"><Glyph name="clock" /> {clock(seconds)}</span>
        <Link className="game__btn" href="/" replace><Glyph name="exit" /> Çıxış</Link>
      </div>

      <p className="game__msg" role="status">{message && <span className="game__toast" key={message}><Glyph name="info" /><span>{message}</span></span>}</p>

      <CartDock basket={basket} showPay={showPay} ready={ready} scanning={scanning} payDisabled={phase !== 'play' || scanning || !!held} onPutBack={putBack} onPay={check} />

      <div className="game__stick" aria-label="Hərəkət cövstikası" ref={baseRef} {...stickEvents}>
        <i ref={knobRef} />
      </div>

      <button className="game__swap" type="button" onClick={swapStick} aria-label={stickRight ? 'Cövstikanı sola keçir' : 'Cövstikanı sağa keçir'}><Glyph name="swap" /></button>

      <div className="game__pad" aria-label="Hərəkət düymələri">
        {PAD.map((p) => <button key={p.move} type="button" aria-label={p.label} {...hold(p.move)}><Glyph name={p.glyph} /></button>)}
      </div>

      {phase !== 'play' && (
        <div className="game__overlay">
          <div className="game__card" key={phase} role="dialog" aria-modal="true" aria-labelledby="gameCardTitle">
            {phase === 'loading' && <LoadingCard />}
            {phase === 'failed' && <FailedCard />}
            {phase === 'intro' && <IntroCard level={level} data={data} need={need} onPlay={play} onRestart={() => start(0)} />}
            {phase === 'paused' && <PauseCard seconds={seconds} onResume={play} />}
            {phase === 'wrong' && (
              <WrongCard
                missing={missing}
                extra={extra}
                onRetry={() => { play(); flash(missing.length > 0 ? 'Çatışan məhsulları götürüb kassaya qayıdın' : 'Artıq məhsulları rəfə qaytarıb kassaya qayıdın'); }}
              />
            )}
            {phase === 'won' && (
              <WonCard
                last={last}
                seconds={seconds}
                basket={basket}
                addedToCart={addedToCart}
                onNext={() => start(last ? 0 : level + 1)}
                onAddReal={() => { basket.forEach((b) => commit(b.id, true)); setAddedToCart(true); }}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
