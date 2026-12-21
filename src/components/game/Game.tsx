'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { byWeight, kgPrice, sizeKg } from '@/data/game';
import { PRODUCT_BY_ID } from '@/data/products';
import { useCartActions } from '@/hooks/useCartActions';
import { money } from '@/lib/format';
import { readStorage, writeStorage } from '@/lib/storage';
import type { GameController, Move, ScanLine } from './scene';
import { CartDock, type DockAction } from './hud/CartDock';
import { FailedCard, IntroCard, LoadingCard, PauseCard, UnweighedCard, WonCard } from './hud/Cards';
import { ControlHints } from './hud/ControlHints';
import { Glyph } from './hud/Glyph';
import { HeldCard } from './hud/HeldCard';
import type { ReceiptData, ReceiptLine } from './hud/PaperReceipt';
import { LANES, TILL_X } from './gfx/layout';
import { ProduceBags } from './hud/ProduceBags';
import { clock, name, unitPrice, type Picked } from './hud/util';
import { bagsOf, kgText, labelled, weigh as weighBag, type Label } from './weigh';

type Phase = 'loading' | 'intro' | 'play' | 'paused' | 'unweighed' | 'won' | 'failed';
const PAD: readonly { move: Move; label: string; glyph: string }[] = [
  { move: 'turnLeft', label: 'Sola dön', glyph: 'turnLeft' },
  { move: 'forward', label: 'İrəli', glyph: 'up' },
  { move: 'turnRight', label: 'Sağa dön', glyph: 'turnRight' },
  { move: 'left', label: 'Sola addım', glyph: 'left' },
  { move: 'back', label: 'Geri', glyph: 'down' },
  { move: 'right', label: 'Sağa addım', glyph: 'right' }
];

/** etiketin məlumatı (tərəzinin ekranı, etiket teksturası, kassa sətri) */
const labelInfo = (id: string, l: Label) => ({ name: name(id), kg: l.kg, unit: money(kgPrice(id)), total: money(l.total), code: l.code });

/**
 * Virtual market: siyahı və mərhələ yoxdur, oyunçu istədiyini alır.
 * Meyvə-tərəvəz real marketdəki kimi kisəyə yığılır, tərəzidə çəkilib barkodlu etiketlə kassada ödənilir.
 */
export function Game() {
  const { commit } = useCartActions();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const ctl = useRef<GameController | null>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const tipNameRef = useRef<HTMLSpanElement>(null);
  const tipPriceRef = useRef<HTMLElement>(null);
  const crossRef = useRef<HTMLSpanElement>(null);
  const [phase, setPhase] = useState<Phase>('loading');
  const [basket, setBasket] = useState<Picked[]>([]);
  /** məhsul id → tərəzinin çap etdiyi etiket (kisə dəyişəndə keçərsiz olur) */
  const [labels, setLabels] = useState<Record<string, Label>>({});
  const [seconds, setSeconds] = useState(0);
  const [atTill, setAtTill] = useState(false);
  const [atScale, setAtScale] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [weighing, setWeighing] = useState(false);
  /** kassa aparatının çap etdiyi çek */
  const [receipt, setReceipt] = useState<ReceiptData | null>(null);
  const [locked, setLocked] = useState(false);
  const [message, setMessage] = useState('');
  /** rəfdən çıxarılıb gözün qarşısına gətirilmiş məhsul */
  const [held, setHeld] = useState<string | null>(null);
  const [addedToCart, setAddedToCart] = useState(false);
  /** telefon: hərəkət cövstikasının tərəfi (yadda qalır) */
  const [stickRight, setStickRight] = useState(false);

  const bags = bagsOf(basket);
  const unweighed = bags.filter((b) => !labelled(b, labels));
  /** ödəniləcək məbləğ: adi məhsullar + etiketli kisələr (çəkilməmiş kisənin qiyməti hələ bilinmir) */
  const total = basket.reduce((s, b) => s + (byWeight(b.id) ? 0 : PRODUCT_BY_ID[b.id].price), 0)
    + bags.reduce((s, b) => s + (labelled(b, labels) ? labels[b.id].total : 0), 0);
  const ready = basket.length > 0 && unweighed.length === 0;
  const busy = scanning || weighing;
  /** əsas düymə yalnız kassada (sarı zona) və ya tərəzidə (yaşıl zona) görünür */
  const showPay = (atTill || scanning) && basket.length > 0;
  const showWeigh = !showPay && (atScale || weighing) && (unweighed.length > 0 || weighing);
  const basketRef = useRef(basket);
  useEffect(() => { basketRef.current = basket; });

  // səhnənin callback-ləri həmişə son vəziyyəti görsün
  const latest = useRef({ check: () => {}, weigh: () => {}, undo: () => {}, pause: () => {} });

  const messageTimer = useRef(0);
  const flash = useCallback((text: string) => {
    setMessage(text);
    window.clearTimeout(messageTimer.current);
    messageTimer.current = window.setTimeout(() => setMessage(''), 2200);
  }, []);

  /** Kassa: çəkilməmiş kisə varsa kassir qəbul etmir; yoxsa sətirlər (tək məhsul və ya etiketli kisə) oxunur */
  const check = useCallback(() => {
    if (busy || phase !== 'play') return;
    if (held) { flash('Əvvəlcə məhsulu arabaya atın və ya rəfə qaytarın'); return; }
    if (!atTill) { flash('Ödəniş üçün piştaxtanın qarşısında, sarı zonada dayanın'); return; }
    if (!basket.length) { flash('Səbət boşdur'); return; }
    if (unweighed.length) { ctl.current?.celebrate(false); setPhase('unweighed'); return; }
    const lines: ScanLine[] = [];
    const seen = new Set<string>();
    for (const b of basket) {
      if (!byWeight(b.id)) { lines.push({ id: b.id, keys: [b.key], name: name(b.id), price: money(PRODUCT_BY_ID[b.id].price) }); continue; }
      if (seen.has(b.id)) continue;
      seen.add(b.id);
      const bag = bags.find((x) => x.id === b.id)!, l = labels[b.id];
      lines.push({ id: b.id, keys: bag.keys, name: `${name(b.id)} · ${kgText(l.kg)}`, price: money(l.total), label: labelInfo(b.id, l) });
    }
    // çek: eyni məhsulun ədədləri bir sətirdə ("2 x 5,49"), kisə çəkisi ilə ("0,736 kq x 1,30/kq")
    const rows = new Map<string, ReceiptLine>();
    for (const line of lines) {
      if (line.label) {
        const l = labels[line.id];
        rows.set(line.id, { id: line.id, name: name(line.id), qty: 1, unit: kgPrice(line.id), kg: l.kg, sum: l.total });
        continue;
      }
      const price = PRODUCT_BY_ID[line.id].price;
      const row = rows.get(line.id) ?? { id: line.id, name: name(line.id), qty: 0, unit: price, sum: 0 };
      row.qty++;
      row.sum = Math.round(row.qty * price * 100) / 100;
      rows.set(line.id, row);
    }
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    const items = [...rows.values()];
    setReceipt({
      no: 100000 + (now.getTime() % 900000),
      date: `${pad(now.getDate())}.${pad(now.getMonth() + 1)}.${now.getFullYear()}`,
      time: `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`,
      lane: LANES.indexOf(TILL_X) + 1,
      lines: items,
      total: Math.round(items.reduce((s, l) => s + l.sum, 0) * 100) / 100
    });
    setScanning(true);
    ctl.current?.checkout(
      lines,
      (i) => flash(`Barkod oxundu: ${lines[i].name} · ${lines[i].price}`),
      () => {
        setScanning(false);
        ctl.current?.celebrate(true);
        setPhase('won');
      }
    );
  }, [basket, bags, labels, unweighed.length, atTill, busy, phase, flash, held]);

  /** Tərəzi: işçi çəkilməmiş kisələri bir-bir çəkir, etiket çap edib yapışdırır */
  const weigh = useCallback(() => {
    if (busy || phase !== 'play') return;
    if (held) { flash('Əvvəlcə məhsulu kisəyə qoyun və ya rəfə qaytarın'); return; }
    if (!atScale) { flash('Tərəzinin qarşısında, yaşıl zonada dayanın'); return; }
    if (!unweighed.length) { flash(bags.length ? 'Bütün kisələr artıq çəkilib' : 'Arabada çəkiləcək meyvə-tərəvəz yoxdur'); return; }
    const list = unweighed.map((b) => ({ b, l: weighBag(b) }));
    setWeighing(true);
    ctl.current?.weigh(
      list.map(({ b, l }) => ({ id: b.id, keys: b.keys, ...labelInfo(b.id, l) })),
      (i) => {
        const { b, l } = list[i];
        setLabels((x) => ({ ...x, [b.id]: l }));
        flash(`Etiket yapışdırıldı: ${name(b.id)} · ${kgText(l.kg)} · ${money(l.total)}`);
      },
      () => setWeighing(false)
    );
  }, [busy, phase, held, atScale, unweighed, bags.length, flash]);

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
          info: (id) => ({ name: name(id), price: unitPrice(id) }),
          onPick: (id, key) => {
            setBasket((b) => [...b, { id, key }]);
            if (!byWeight(id)) { flash(`${name(id)} arabaya atıldı`); return; }
            const n = basketRef.current.filter((b) => b.id === id).length + 1;
            flash(n === 1 ? `${name(id)} kisəyə qoyuldu – tərəzidə çəkdirməyi unutmayın` : `${name(id)} kisəyə əlavə olundu · ${n} ədəd`);
          },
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
                if (tipPriceRef.current) tipPriceRef.current.textContent = unitPrice(id);
              }
              tip.style.left = `${x + 22}px`;
              tip.style.top = `${y + 16}px`;
            }
          },
          onZone: setAtTill,
          onScaleZone: setAtScale,
          onScaleClick: () => latest.current.weigh(),
          onLock: setLocked,
          onEscape: () => latest.current.pause(),
          onInspect: (id) => setHeld(id),
          onUndo: () => latest.current.undo(),
          onCheckoutClick: () => latest.current.check()
        });
        ctl.current = game;
        if (process.env.NODE_ENV !== 'production') (window as unknown as { __game?: GameController }).__game = game;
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

  const start = () => {
    ctl.current?.reset();
    setBasket([]);
    setLabels({});
    setReceipt(null);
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
  /** barkodlar oxunarkən və tərəzi işləyərkən fasilə yoxdur: iş sona çatmalıdır */
  const pause = () => { if (phase === 'play' && !busy) setPhase('paused'); };
  useEffect(() => { latest.current = { check, weigh, undo, pause }; });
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

  const action: DockAction | null = showPay
    ? { label: scanning ? 'Barkodlar oxunur…' : 'Ödəniş et', glyph: scanning ? 'clock' : 'barcode', ready: ready && !scanning, disabled: phase !== 'play' || busy || !!held, onClick: check }
    : showWeigh
      ? { label: weighing ? 'Çəkilir…' : `Tərəzidə çəkdir · ${unweighed.length} kisə`, glyph: weighing ? 'clock' : 'scale', ready: !weighing, disabled: phase !== 'play' || busy || !!held, onClick: weigh }
      : null;

  return (
    <div className={`game${showPay || showWeigh ? ' is-till' : ''}${stickRight ? ' is-right' : ''}${phase === 'play' ? ' is-play' : ''}${held ? ' has-held' : ''}`}>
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

      {bags.length > 0 && <ProduceBags bags={bags} labels={labels} atScale={atScale} />}

      <div className="game__top">
        <span className="game__time" aria-label="Vaxt"><Glyph name="clock" /> {clock(seconds)}</span>
        <Link className="game__btn" href="/" replace><Glyph name="exit" /> Çıxış</Link>
      </div>

      <p className="game__msg" role="status">{message && <span className="game__toast" key={message}><Glyph name="info" /><span>{message}</span></span>}</p>

      <CartDock basket={basket} total={total} pending={unweighed.length} busy={busy} action={action} onPutBack={putBack} />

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
            {phase === 'intro' && <IntroCard onPlay={play} />}
            {phase === 'paused' && <PauseCard seconds={seconds} onResume={play} />}
            {phase === 'unweighed' && (
              <UnweighedCard bags={unweighed} onBack={() => { play(); flash('Tərəzi meyvə-tərəvəz bölməsindədir – yaşıl “TƏRƏZİ” zonasında dayanın'); }} />
            )}
            {phase === 'won' && receipt && (
              <WonCard
                receipt={receipt}
                addedToCart={addedToCart}
                onNext={start}
                onAddReal={() => {
                  // kisə saytın səbətinə kataloq vahidi ilə düşür ("1 kq", "1,5 kq"): çəki vahidə bölünür
                  receipt.lines.forEach((l) => {
                    const n = l.kg ? Math.max(1, Math.round(l.kg / (sizeKg(PRODUCT_BY_ID[l.id].size) || 1))) : l.qty;
                    for (let i = 0; i < n; i++) commit(l.id, true);
                  });
                  setAddedToCart(true);
                }}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
