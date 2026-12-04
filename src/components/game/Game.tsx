'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ProductImage } from '@/components/ui/ProductImage';
import { GAME_LEVELS } from '@/data/game';
import { PRODUCT_BY_ID } from '@/data/products';
import { useCartActions } from '@/hooks/useCartActions';
import { money } from '@/lib/format';
import { readStorage, writeStorage } from '@/lib/storage';
import type { GameController, Move } from './scene';

type Phase = 'loading' | 'intro' | 'play' | 'wrong' | 'won' | 'failed';
interface Picked { id: string; key: number }

const name = (id: string) => PRODUCT_BY_ID[id].name;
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
  const [locked, setLocked] = useState(false);
  const [message, setMessage] = useState('');
  const [addedToCart, setAddedToCart] = useState(false);

  const data = GAME_LEVELS[level];
  const need = Object.entries(data.need);
  const missing = need.map(([id, n]) => [id, n - countOf(basket, id)] as const).filter(([, n]) => n > 0);
  const extra = [...new Set(basket.map((b) => b.id))].map((id) => [id, countOf(basket, id) - (data.need[id] ?? 0)] as const).filter(([, n]) => n > 0);

  const check = useCallback(() => {
    const ok = Object.entries(GAME_LEVELS[level].need).every(([id, n]) => countOf(basket, id) === n)
      && basket.every((b) => GAME_LEVELS[level].need[b.id]);
    if (ok) writeStorage('game-level', Math.min(level + 1, GAME_LEVELS.length - 1));
    setPhase(ok ? 'won' : 'wrong');
  }, [basket, level]);

  // səhnənin callback-ləri həmişə son vəziyyəti görsün
  const latest = useRef({ check });
  useEffect(() => { latest.current = { check }; });

  const messageTimer = useRef(0);
  const flash = useCallback((text: string) => {
    setMessage(text);
    window.clearTimeout(messageTimer.current);
    messageTimer.current = window.setTimeout(() => setMessage(''), 2200);
  }, []);

  useEffect(() => {
    let cancelled = false;
    let game: GameController | null = null;
    import('./scene')
      .then(({ createGame }) => {
        if (cancelled || !canvasRef.current) return;
        game = createGame({
          canvas: canvasRef.current,
          info: (id) => ({ name: name(id), price: money(PRODUCT_BY_ID[id].price) }),
          onPick: (id, key) => { setBasket((b) => [...b, { id, key }]); flash(`${name(id)} səbətə qoyuldu`); },
          onTooFar: () => flash('Bir az yaxınlaşın'),
          onHover: (id, x, y) => {
            const tip = tipRef.current;
            if (!tip) return;
            tip.hidden = !id;
            if (id) { tip.textContent = `${name(id)} · ${money(PRODUCT_BY_ID[id].price)}`; tip.style.left = `${x + 14}px`; tip.style.top = `${y + 14}px`; }
          },
          onZone: setAtTill,
          onLock: setLocked,
          onCheckoutClick: () => latest.current.check()
        });
        ctl.current = game;
        setLevel(Math.min(Math.max(0, readStorage('game-level', 0)), GAME_LEVELS.length - 1));
        setPhase('intro');
      })
      .catch(() => { if (!cancelled) setPhase('failed'); });
    return () => { cancelled = true; game?.dispose(); ctl.current = null; };
  }, [flash]);

  // oyun yalnız "play" vəziyyətində hərəkət edir; sayt arxada sürüşməsin
  useEffect(() => { ctl.current?.setPaused(phase !== 'play'); }, [phase]);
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
  const hold = (move: Move) => ({
    onPointerDown: (e: React.PointerEvent) => { e.currentTarget.setPointerCapture(e.pointerId); ctl.current?.setMove(move, true); },
    onPointerUp: () => ctl.current?.setMove(move, false),
    onPointerCancel: () => ctl.current?.setMove(move, false),
    onContextMenu: (e: React.MouseEvent) => e.preventDefault()
  });

  const last = level === GAME_LEVELS.length - 1;

  return (
    <div className="game">
      <canvas ref={canvasRef} aria-label="Virtual supermarket: gəzin və rəflərdən məhsul götürün" />
      <div className="game__tip" ref={tipRef} hidden />
      {locked && <span className="game__cross" aria-hidden="true" />}
      {phase === 'play' && !locked && <p className="game__resume">Ətrafa baxmaq üçün ekrana klikləyin · Siçanı buraxmaq: Esc</p>}

      <aside className="game__list" aria-label="Alış-veriş siyahısı">
        <p>Mərhələ {level + 1} / {GAME_LEVELS.length}</p>
        <h1>{data.title}</h1>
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
      </aside>

      <div className="game__top">
        <span className="game__time" aria-label="Vaxt">⏱ {clock(seconds)}</span>
        <Link className="game__btn" href="/" replace>Çıxış</Link>
      </div>

      <p className="game__msg" role="status">{message}</p>

      <div className="game__bottom">
        <ul className="game__basket" aria-label="Oyun səbəti (geri qoymaq üçün klikləyin)">
          {basket.map((b) => (
            <li key={b.key}>
              <button type="button" onClick={() => putBack(b)} aria-label={`${name(b.id)} – rəfə qaytar`}>
                <ProductImage product={PRODUCT_BY_ID[b.id]} size={64} priority /><i aria-hidden="true">×</i>
              </button>
            </li>
          ))}
          {!basket.length && <li className="game__empty">Səbət boşdur – rəfdəki məhsula klikləyin</li>}
        </ul>
        <button className="game__pay" type="button" disabled={!atTill || !basket.length || phase !== 'play'} onClick={check}>
          {atTill ? 'Kassada yoxlat' : 'Kassaya yaxınlaşın'}
        </button>
      </div>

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
                <p className="game__how"><b>Gəzmək:</b> W A S D və ya ekran düymələri · <b>Baxmaq:</b> siçanı tərpədin (telefonda barmaqla çəkin), Esc – siçanı buraxır · <b>Götürmək:</b> nişangahı məhsula tuşlayıb klikləyin · Sonda kassaya gedin.</p>
                <button className="btn btn--primary" type="button" onClick={play}>Başla</button>
                {level > 0 && <button className="btn btn--ghost" type="button" onClick={() => start(0)}>Birinci mərhələdən</button>}
              </>
            )}
            {phase === 'wrong' && (
              <>
                <h2 id="gameCardTitle">Siyahı düz deyil</h2>
                <p>Növbəti mərhələyə keçmək üçün səbət siyahı ilə tam eyni olmalıdır.</p>
                {missing.length > 0 && <><h3>Çatışmır</h3><ul className="game__need">{missing.map(([id, n]) => <li key={id}>{n} × {name(id)}</li>)}</ul></>}
                {extra.length > 0 && <><h3>Artıqdır (səbətdə üstünə klikləyib qaytarın)</h3><ul className="game__need is-bad">{extra.map(([id, n]) => <li key={id}>{n} × {name(id)}</li>)}</ul></>}
                <button className="btn btn--primary" type="button" onClick={play}>Davam et</button>
              </>
            )}
            {phase === 'won' && (
              <>
                <h2 id="gameCardTitle">{last ? 'Siz alış-veriş ustasısınız!' : 'Düzgün yığdınız!'}</h2>
                <p className="game__stars" aria-label={`${starsFor(seconds)} ulduz`}>{'★'.repeat(starsFor(seconds))}<span>{'★'.repeat(3 - starsFor(seconds))}</span></p>
                <p>Vaxt: <b>{clock(seconds)}</b> · Səbətin dəyəri: <b>{money(basket.reduce((s, b) => s + PRODUCT_BY_ID[b.id].price, 0))}</b></p>
                <button className="btn btn--primary" type="button" onClick={() => start(last ? 0 : level + 1)}>{last ? 'Yenidən oyna' : 'Növbəti mərhələ'}</button>
                <button className="btn btn--ghost" type="button" disabled={addedToCart} onClick={() => { basket.forEach((b) => commit(b.id, true)); setAddedToCart(true); }}>
                  {addedToCart ? '✓ Saytın səbətinə əlavə olundu' : 'Bu məhsulları real səbətə at'}
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
