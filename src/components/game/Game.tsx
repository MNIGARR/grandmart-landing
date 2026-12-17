'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { CameraButton } from '@/components/camera/CameraButton';
import { ProductImage } from '@/components/ui/ProductImage';
import { CAMERA_TEXT } from '@/data/camera';
import { GAME_LEVELS, SHELF_FACES } from '@/data/game';
import { PRODUCT_BY_ID } from '@/data/products';
import { useCartActions } from '@/hooks/useCartActions';
import { money } from '@/lib/format';
import { readStorage, writeStorage } from '@/lib/storage';
import type { GameController, Move } from './scene';

type Phase = 'loading' | 'intro' | 'play' | 'paused' | 'wrong' | 'won' | 'failed';
interface Picked { id: string; key: number }

const name = (id: string) => PRODUCT_BY_ID[id].name;
/** məhsulun durduğu rəfin lövhə adı */
const aisle = (id: string) => SHELF_FACES.find((f) => f.ids.includes(id))?.sign ?? 'MEGASTORE';
const countOf = (basket: Picked[], id: string) => basket.filter((b) => b.id === id).length;
const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const starsFor = (sec: number) => (sec <= 75 ? 3 : sec <= 150 ? 2 : 1);

const PAD: readonly { move: Move; label: string; icon: string }[] = [
  { move: 'turnLeft', label: 'Sola dön', icon: '⟲' },
  { move: 'forward', label: 'İrəli', icon: '▲' },
  { move: 'turnRight', label: 'Sağa dön', icon: '⟳' },
  { move: 'left', label: 'Sola addım', icon: '◀' },
  { move: 'back', label: 'Geri', icon: '▼' },
  { move: 'right', label: 'Sağa addım', icon: '▶' }
];

/** "Alış-veriş ustası": siyahını dəqiq yığmayınca növbəti mərhələ açılmır */
export function Game() {
  const { commit } = useCartActions();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const ctl = useRef<GameController | null>(null);
  const tipRef = useRef<HTMLDivElement>(null);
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
        setPhase(ok ? 'won' : 'wrong');
      }
    );
  }, [basket, level, atTill, scanning, phase, flash, held]);

  useEffect(() => {
    let cancelled = false;
    let game: GameController | null = null;
    import('./scene')
      .then(({ createGame }) => {
        if (cancelled || !canvasRef.current) return;
        game = createGame({
          canvas: canvasRef.current,
          info: (id) => ({ name: name(id), price: money(PRODUCT_BY_ID[id].price) }),
          onPick: (id, key) => { setBasket((b) => [...b, { id, key }]); flash(`${name(id)} arabaya atıldı`); },
          onTooFar: () => flash('Bir az yaxınlaşın'),
          onHover: (id, x, y) => {
            const tip = tipRef.current;
            if (!tip) return;
            tip.hidden = !id;
            if (id) { tip.textContent = `${name(id)} · ${money(PRODUCT_BY_ID[id].price)}`; tip.style.left = `${x + 14}px`; tip.style.top = `${y + 14}px`; }
          },
          onZone: setAtTill,
          onLock: setLocked,
          onEscape: () => latest.current.pause(),
          onInspect: (id) => setHeld(id),
          onUndo: () => latest.current.undo(),
          onCheckoutClick: () => latest.current.check()
        });
        ctl.current = game;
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
    <div className={`game${showPay ? ' is-till' : ''}${stickRight ? ' is-right' : ''}`}>
      <canvas ref={canvasRef} aria-label="Virtual supermarket: gəzin və rəflərdən məhsul götürün" />
      <div className="game__tip" ref={tipRef} hidden />
      {locked && <span className="game__cross" aria-hidden="true" />}
      {phase === 'play' && !locked && <p className="game__resume">Ətrafa baxmaq üçün ekrana klikləyin · Fasilə: Esc</p>}

      {held && (
        <aside className="game__item" aria-label="Məhsula baxış">
          <ProductImage product={PRODUCT_BY_ID[held]} size={96} priority />
          <small>{aisle(held)}</small>
          <h2>{name(held)}</h2>
          <b>{money(PRODUCT_BY_ID[held].price)}</b>
          <button className="game__add" type="button" onClick={() => ctl.current?.confirm()}>Arabaya at <kbd>Enter</kbd></button>
          <button className="game__back" type="button" onClick={() => ctl.current?.release()}>Rəfə qaytar <kbd>Backspace</kbd></button>
          <p>Klik – arabaya, sağ klik – rəfə qaytarmaq</p>
        </aside>
      )}

      <aside className={`game__list${ready ? ' is-ready' : ''}`} aria-label="Alış-veriş siyahısı">
        <p>Mərhələ {level + 1} / {GAME_LEVELS.length}</p>
        <h1>{data.title}</h1>
        {ready ? (
          <div className="game__done" role="status">
            <span aria-hidden="true">✓</span>
            <strong>{atTill ? 'Siyahı tamamdır – “Kassada yoxlat” düyməsinə basın' : 'Siyahını tamamladınız, kassaya yaxınlaşın'}</strong>
          </div>
        ) : (
          <ul>
            {need.map(([id, n]) => {
              const have = countOf(basket, id);
              return (
                <li key={id} className={have === n ? 'is-ok' : have > n ? 'is-over' : undefined}>
                  <span>{name(id)}</span><b>{have}/{n}</b>
                </li>
              );
            })}
          </ul>
        )}
      </aside>

      <div className="game__top">
        <span className="game__time" aria-label="Vaxt">⏱ {clock(seconds)}</span>
        <Link className="game__btn" href="/" replace>Çıxış</Link>
      </div>

      <p className="game__msg" role="status">{message}</p>

      <div className="game__bottom">
        <div className="game__sum" aria-live="polite">
          <span>Səbət</span>
          <b>{basket.length} məhsul</b>
          <strong>{money(basket.reduce((t, b) => t + PRODUCT_BY_ID[b.id].price, 0))}</strong>
        </div>
        <ul className="game__basket" aria-label="Oyun səbəti (geri qoymaq üçün klikləyin)">
          {basket.map((b) => (
            <li key={b.key}>
              <button type="button" onClick={() => putBack(b)} aria-label={`${name(b.id)} – rəfə qaytar`}>
                <ProductImage product={PRODUCT_BY_ID[b.id]} size={64} priority /><i aria-hidden="true">×</i>
              </button>
            </li>
          ))}
          {!basket.length && <li className="game__empty">Səbət boşdur – rəfdəki məhsula klikləyin</li>}
          {basket.length > 0 && <li className="game__empty game__undo">Backspace / sağ klik – sonuncunu rəfə qaytar</li>}
        </ul>
        {showPay && (
          <button className="game__pay" type="button" disabled={phase !== 'play' || scanning || !!held} onClick={check}>
            {scanning ? 'Barkodlar oxunur…' : 'Kassada yoxlat'}
          </button>
        )}
      </div>

      <div className="game__stick" aria-label="Hərəkət cövstikası" ref={baseRef} {...stickEvents}>
        <i ref={knobRef} />
      </div>

      <button className="game__swap" type="button" onClick={swapStick} aria-label={stickRight ? 'Cövstikanı sola keçir' : 'Cövstikanı sağa keçir'}>⇄</button>

      <div className="game__pad" aria-label="Hərəkət düymələri">
        {PAD.map((p) => <button key={p.move} type="button" aria-label={p.label} {...hold(p.move)}>{p.icon}</button>)}
      </div>

      {phase !== 'play' && (
        <div className="game__overlay">
          <div className="game__card" role="dialog" aria-modal="true" aria-labelledby="gameCardTitle">
            {phase === 'loading' && <h2 id="gameCardTitle">Mağaza açılır…</h2>}
            {phase === 'failed' && (<><h2 id="gameCardTitle">Oyun bu cihazda açılmadı</h2><Link className="btn btn--primary" href="/">Ana səhifəyə qayıt</Link></>)}
            {phase === 'intro' && (
              <>
                <small>Mərhələ {level + 1}</small>
                <h2 id="gameCardTitle">{data.title}</h2>
                <p>{data.story}</p>
                <ul className="game__need">{need.map(([id, n]) => <li key={id}>{n} × {name(id)}</li>)}</ul>
                <ul className="game__how game__how--touch">
                  <li><b>Gəzmək:</b> cövstika (⇄ düyməsi ilə sağa/sola keçirin)</li>
                  <li><b>Baxmaq:</b> ekranı barmaqla çəkin</li>
                  <li><b>Götürmək:</b> məhsula toxunun, sonra “Arabaya at”</li>
                  <li><b>Geri qaytarmaq:</b> səbətdəki şəklə toxunun</li>
                  <li><b>Ödəniş:</b> sarı zonada dayanıb “Kassada yoxlat” düyməsinə basın</li>
                </ul>
                <p className="game__how game__how--kbd"><b>Gəzmək:</b> W A S D (telefonda sol alt küncdəki cövstika: yumrunu tutub istiqamətə sürüşdürün) · <b>Baxmaq:</b> siçanı tərpədin (telefonda ekranı barmaqla çəkin), <b>Fasilə:</b> Esc · <b>Götürmək:</b> nişangahı məhsula tuşlayıb klikləyin – məhsul gözünüzün qarşısına gəlir; klik / Enter – arabaya atır, sağ klik / Backspace – rəfə qaytarır · Arabadakı sonuncunu da Backspace və ya sağ klik rəfə qaytarır · Sonda piştaxtanın qarşısındakı sarı zonada dayanın – kassir barkodları oxudur.</p>
                <button className="btn btn--primary" type="button" onClick={play}>Başla</button>
                {level > 0 && <button className="btn btn--ghost" type="button" onClick={() => start(0)}>Birinci mərhələdən</button>}
                <CameraButton className="btn btn--ghost" />
              </>
            )}
            {phase === 'paused' && (
              <>
                <h2 id="gameCardTitle">Oyun dayandırıldı</h2>
                <p>Vaxt: <b>{clock(seconds)}</b></p>
                <button className="btn btn--primary" type="button" onClick={play}>Davam et</button>
                <Link className="btn btn--ghost" href="/" replace>Çıxış</Link>
              </>
            )}
            {phase === 'wrong' && (
              <>
                <span className="game__check game__check--warn" aria-hidden="true">!</span>
                <h2 id="gameCardTitle">{missing.length > 0 ? 'Bəzi məhsullar çatışmır' : 'Səbətdə artıq məhsul var'}</h2>
                <p>{missing.length > 0
                  ? 'Siyahıdakı hər şey səbətdə olmadan ödəniş tamamlanmır. Rəflərə qayıdıb çatışanları götürün və yenidən cəhd edin.'
                  : 'Siyahıda olmayan məhsullar səbətdədir. Onları rəfə qaytarın və yenidən cəhd edin.'}</p>
                {missing.length > 0 && <><h3>Çatışmır</h3><ul className="game__need">{missing.map(([id, n]) => <li key={id}>{n} × {name(id)}</li>)}</ul></>}
                {extra.length > 0 && <><h3>Artıqdır (səbətdə üstünə klikləyib qaytarın)</h3><ul className="game__need is-bad">{extra.map(([id, n]) => <li key={id}>{n} × {name(id)}</li>)}</ul></>}
                <button className="btn btn--primary" type="button" onClick={() => { play(); flash(missing.length > 0 ? 'Çatışan məhsulları götürüb kassaya qayıdın' : 'Artıq məhsulları rəfə qaytarıb kassaya qayıdın'); }}>Yenidən cəhd et</button>
              </>
            )}
            {phase === 'won' && (
              <>
                <span className="game__check" aria-hidden="true">✓</span>
                <h2 id="gameCardTitle">{last ? 'Siz alış-veriş ustasısınız!' : 'Ödənişiniz qəbul olundu!'}</h2>
                <p className="game__stars" aria-label={`${starsFor(seconds)} ulduz`}>{'★'.repeat(starsFor(seconds))}<span>{'★'.repeat(3 - starsFor(seconds))}</span></p>
                <p>Vaxt: <b>{clock(seconds)}</b> · Səbətin dəyəri: <b>{money(basket.reduce((s, b) => s + PRODUCT_BY_ID[b.id].price, 0))}</b></p>
                <button className="btn btn--primary" type="button" onClick={() => start(last ? 0 : level + 1)}>{last ? 'Yenidən oyna' : 'Növbəti mərhələ'}</button>
                <button className="btn btn--ghost" type="button" disabled={addedToCart} onClick={() => { basket.forEach((b) => commit(b.id, true)); setAddedToCart(true); }}>
                  {addedToCart ? '✓ Saytın səbətinə əlavə olundu' : 'Bu məhsulları real səbətə at'}
                </button>
                <p className="game__cam">{CAMERA_TEXT.gameText}</p>
                <CameraButton className="btn btn--ghost" />
                <Link className="btn btn--ghost" href="/" replace>Sayta geri dön</Link>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
