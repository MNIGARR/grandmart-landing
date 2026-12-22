'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { GuideScreen } from './GuideScreen';
import { localVector, toggleTurn, type Turn } from './orientation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { GAME_LEVELS } from '@/data/game';
import { PRODUCT_BY_ID, isBake, CASHIERS, BAKES } from '@/data/market';
import { useCartActions } from '@/hooks/useCartActions';
import { readStorage, writeStorage } from '@/lib/storage';
import { name, clock, aisle } from './hud/util';
import { Glyph } from './hud/Glyph';
import { FloorMap } from './hud/FloorMap';
import type { GameController, View, Focus, Pose, Stage } from './scene';
import type { Stop } from './navigation';
import {
  addPiece,
  attach,
  azn,
  canAdd,
  emptySale,
  grams,
  kg,
  large,
  loose,
  pay,
  plu,
  portion,
  price,
  printTicket,
  progress,
  removePiece,
  scan,
  titleFor,
  total,
  TRIAL,
  FREE,
  valid,
  value,
  weighted,
  type Sale,
  type Carrier,
  type Line,
  type Ticket,
} from './shopping';

type Screen =
  | 'loading'
  | 'error'
  | 'intro'
  | 'walk'
  | 'inventory'
  | 'map'
  | 'oven'
  | 'info'
  | 'scale'
  | 'checkout'
  | 'receipt'
  | 'leaving'
  | 'won';
type Save = { sale: Sale; level: number; carrier: Carrier; pose: Pose; time: number };
const trail: Record<Stop, string> = {
  info: 'MegaDost · Məlumat',
  bay: 'Səbət və araba',
  oven: 'Təndir və şirniyyat',
  roll: 'Torba rulonu',
  t1: 'T1 · İşçi ilə',
  t2: 'T2 · Özün çək',
  k1: `K1 · ${CASHIERS[1]}`,
  k2: `K2 · ${CASHIERS[2]}`,
  k3: 'K3 · Bağlıdır',
  exit: 'Çıxış',
};
const carriers = { cart: 'Araba', basket: 'Əl səbəti', hands: 'Əldə' };
const describe = (l: Line) =>
  loose(l.id) ? (valid(l) ? kg(grams(l)) : l.items.length + ' ədəd · Çəkilməyib') : '1 ədəd';
const savedKey = 'market-v4';
// Do not inherit the previous low-resolution preset on the first visit.
// Keep the new default separate from the player's shopping progress.
const qualityKey = 'market-quality-v2';
function usable(save: Save | null, c: GameController): save is Save {
  if (!save) return false;
  try {
    const { sale, level, carrier, pose } = save;
    const keys = new Set<number>();
    return (
      Number.isInteger(level) &&
      level >= FREE &&
      level < GAME_LEVELS.length &&
      Object.hasOwn(carriers, carrier) &&
      [pose.x, pose.z, pose.yaw, pose.pitch, save.time].every(Number.isFinite) &&
      Math.abs(pose.x) < 20 &&
      Math.abs(pose.z) < 17.5 &&
      Array.isArray(sale.scanned) &&
      sale.nextSerial > 0 &&
      sale.lines.every(
        (l) =>
          !!PRODUCT_BY_ID[l.id] &&
          l.items.length &&
          l.items.every((p) => {
            if (keys.has(p.key) || p.id !== l.id || c.item(p.key) !== p.id || !Number.isInteger(p.g)) return false;
            keys.add(p.key);
            return true;
          }),
      ) &&
      (!sale.payment || sale.payment.total === total(sale))
    );
  } catch {
    return false;
  }
}
export function Game() {
  const router = useRouter();
  const [turn, setTurn] = useState<Turn>(0);
  const [landscape, setLandscape] = useState(false);
  useEffect(() => {
    const orientation = window.matchMedia('(orientation: landscape)');
    function followDevice() {
      setLandscape(orientation.matches);
      // Resume natural orientation when the device catches up with a manual rotation.
      setTurn(0);
    }
    followDevice();
    orientation.addEventListener('change', followDevice);
    return () => orientation.removeEventListener('change', followDevice);
  }, []);
  const { commit } = useCartActions();
  const canvas = useRef<HTMLCanvasElement>(null),
    ctl = useRef<GameController | null>(null);
  const [guideItem, setGuideItem] = useState<string | null>(null);
  const [screen, setScreen] = useState<Screen>('loading'),
    [pause, setPause] = useState(false);
  const [level, setLevel] = useState(0),
    [seconds, setSeconds] = useState(0);
  const [sale, setSale] = useState<Sale>(emptySale),
    [save, setSave] = useState<Save | null>(null);
  const [carrier, setCarrier] = useState<Carrier>('hands'),
    [parked, setParked] = useState(false);
  const [spot, setSpot] = useState<Stop | null>(null),
    [focus, setFocus] = useState<Focus>(null);
  // back: the piece was taken out of the basket to be returned; the player confirms on the shelf.
  const [plan, setPlan] = useState<'map' | 'list'>('list');
  const [held, setHeld] = useState<{ id: string; key: number; back?: boolean } | null>(null);
  const returning = useRef<{ key: number; walked: boolean } | null>(null);
  const [walkingTo, setWalkingTo] = useState('');
  const [metres, setMetres] = useState(0);
  const [afterBag, setAfterBag] = useState<string>();
  const [walking, setWalking] = useState(false),
    [locked, setLocked] = useState(false);
  const [note, setNote] = useState(''),
    [compact, setCompact] = useState(false);
  const [scale, setScale] = useState<1 | 2>(2),
    [stage, setStage] = useState<Stage>('idle');
  const [uid, setUid] = useState<number | null>(null),
    [ticket, setTicket] = useState<Ticket | null>(null),
    [code, setCode] = useState('');
  const [lane, setLane] = useState<1 | 2>(1),
    [busy, setBusy] = useState(false),
    [cash, setCash] = useState(false);
  const [transferred, setTransferred] = useState(false),
    [quality, setQuality] = useState<View['quality']>('high');
  const [music, setMusic] = useState(true);
  const [reduce, setReduce] = useState(false),
    [stickRight, setStickRight] = useState(false);
  const [report, setReport] = useState<ReturnType<GameController['report']>>();
  const [loadingHint, setLoadingHint] = useState('Marketin 3D modelləri yüklənir…');
  const [storageOK, setStorageOK] = useState(true);
  const timer = useRef(0);
  const flash = useCallback((s: string) => {
    setNote(s);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setNote(''), 2600);
  }, []);
  const latest = useRef<{
    cross: () => void;
    action: () => void;
    back: () => void;
    key: (key: string) => void;
    pick: (id: string, key: number) => void;
    restore: (key: number) => void;
  }>({
    cross: () => {},
    action: () => {},
    back: () => {},
    key: () => {},
    pick: () => {},
    restore: () => {},
  });
  const { list, extra, ready } = progress(sale, level);
  const unweighed = sale.lines.filter((l) => !valid(l));
  const current = sale.lines.find((l) => l.uid === uid);
  const filling = sale.lines.find((l) => l.uid === sale.filling);
  const nextGoal = list.find((a) => !a.done);
  const needed = nextGoal?.id;
  const needRoll = needed && loose(needed) && !large(needed) && !filling && !sale.roll && !unweighed.length;
  const pending = sale.lines.find((l) => !sale.scanned.includes(l.uid));
  const title = titleFor(level);
  const heldPiece = held
    ? portion(
        held.id,
        held.key,
        sale.lines.filter((l) => l.id === held.id).reduce((s, l) => s + l.items.length, 0),
      )
    : null;
  const canPlay = !pause && screen === 'walk';
  const leaving = screen === 'leaving';
  // The hall map stays open while walking: the 3D view behind it keeps taking input.
  const roam = screen === 'map' && !pause && !leaving;
  const access = !leaving && screen !== 'loading' && screen !== 'intro' && screen !== 'error' && screen !== 'won';
  useEffect(() => {
    let disposed = false;
    document.documentElement.style.overflow = 'hidden';
    import('./scene')
      .then(async (m) => {
        const assets = await m.loadPeople();
        if (disposed || !canvas.current) return;
        setLoadingHint('Rəflər və işıqlandırma hazırlanır…');
        await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
        if (disposed || !canvas.current) return;
        const c = m.createGame(
          {
            canvas: canvas.current,
            focus: setFocus,
            pick: (id, key) => latest.current.pick(id, key),
            restore: (key) => latest.current.restore(key),
            stop: setSpot,
            locked: setLocked,
            walk: (walking, where) => {
              setWalking(walking);
              setWalkingTo(where ? (trail[where as Stop] ?? PRODUCT_BY_ID[where]?.name ?? '') : '');
            },
            distance: setMetres,
            parked: setParked,
            action: () => latest.current.action(),
            cross: () => latest.current.cross(),
            home: () => router.replace('/'),
            pause: () => latest.current.back(),
            message: flash,
          },
          assets,
        );
        ctl.current = c;
        setLoadingHint('Kassalar, tərəzilər və məhsullar hazırlanır…');
        await c.prepare();
        if (disposed) return;
        if (process.env.NODE_ENV === 'development') Object.assign(window, { __game: c });
        const s = readStorage<Save | null>(savedKey, null);
        if (usable(s, c)) setSave(s);
        setLevel(Math.max(0, Math.min(GAME_LEVELS.length - 1, readStorage('game-level', 0))));
        setStickRight(readStorage('game-stick', 'left' as string) === 'right');
        setReduce(readStorage('market-motion', matchMedia('(prefers-reduced-motion: reduce)').matches));
        setMusic(readStorage('market-music', true));
        setQuality(readStorage<View['quality']>(qualityKey, 'high'));
        setScreen('intro');
      })
      .catch((e) => {
        console.error(e);
        if (!disposed) setScreen('error');
      });
    return () => {
      disposed = true;
      document.documentElement.style.overflow = '';
      window.clearTimeout(timer.current);
      ctl.current?.dispose();
      ctl.current = null;
      if (process.env.NODE_ENV === 'development') Reflect.deleteProperty(window, '__game');
    };
  }, [flash, router]);
  useEffect(() => {
    ctl.current?.update({
      turn,
      sale,
      carrier,
      held: held?.key ?? null,
      station: screen === 'scale' ? scale : null,
      scaleLine: screen === 'scale' ? uid : null,
      stage,
      leaving,
      paused: pause || (!access && !leaving),
      panel: screen !== 'walk',
      roam: screen === 'map' && !pause,
      guide: screen === 'info',
      guideItem,
      sidePanel: screen === 'info' || screen === 'scale' || screen === 'checkout' || screen === 'receipt',
      reduce,
      quality,
      music,
    });
  }, [sale, carrier, held, screen, scale, stage, uid, pause, access, leaving, reduce, quality, music, guideItem, turn]);
  useEffect(() => {
    if (!canPlay || sale.payment) return;
    const id = window.setInterval(() => setSeconds((t) => t + 1), 1000);
    return () => clearInterval(id);
  }, [canPlay, sale.payment]);
  useEffect(() => {
    if (!access) return;
    const persist = () => {
      const pose = ctl.current?.pose();
      if (!pose) return;
      const record = { pose, time: seconds, level, sale, carrier };
      writeStorage(savedKey, record);
      if (readStorage<Save | null>(savedKey, null)?.sale?.nextSerial !== sale.nextSerial) setStorageOK(false);
    };
    const id = window.setTimeout(persist, 160);
    window.addEventListener('pagehide', persist);
    return () => {
      clearTimeout(id);
      window.removeEventListener('pagehide', persist);
    };
  }, [sale, seconds, level, carrier, access, screen]);
  useEffect(() => {
    if (!access) return;
    const key = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.altKey || e.metaKey) return;
      if (e.code === 'Escape') {
        latest.current.back();
        return;
      }
      if (e.target instanceof HTMLInputElement) return;
      if (['Backspace', 'KeyG', 'KeyI', 'KeyL', 'KeyM', 'Enter', 'Space'].includes(e.code)) {
        if ((e.code === 'Enter' || e.code === 'Space') && e.target instanceof HTMLButtonElement) return;
        e.preventDefault();
        latest.current.key(e.code);
      }
    };
    const back = () => {
      history.pushState(history.state, '', location.href);
      latest.current.back();
    };
    const hidden = () => {
      if (document.hidden) setPause(true);
    };
    history.pushState(history.state, '', location.href);
    window.addEventListener('popstate', back);
    window.addEventListener('keydown', key);
    document.addEventListener('visibilitychange', hidden);
    return () => {
      window.removeEventListener('popstate', back);
      window.removeEventListener('keydown', key);
      document.removeEventListener('visibilitychange', hidden);
    };
  }, [access]);
  function start(n: number, existing?: Save) {
    ctl.current?.enableSound();
    setAfterBag(undefined);
    ctl.current?.reset(existing?.pose);
    setSale(existing?.sale ?? emptySale());
    setCarrier(existing?.carrier ?? 'hands');
    setLevel(n);
    setSeconds(existing?.time ?? 0);
    setScreen('walk');
    setPause(false);
    setHeld(null);
    setUid(null);
    setStage('idle');
    setBusy(false);
    setCash(false);
    setTicket(null);
    setCompact(false);
    setTransferred(false);
    setNote('');
  }
  function showPause() {
    setReport(ctl.current?.report());
    setPause(true);
  }
  /** The plan opens on its text overview; the round map inside it opens the full hall map. */
  function openPlan() {
    setPlan('list');
    setScreen('map');
  }
  function togglePlan() {
    if (screen === 'map') close();
    else openPlan();
  }
  function close() {
    if (busy) return;
    setStage('idle');
    setTicket(null);
    setUid(null);
    setCode('');
    setCash(false);
    setScreen('walk');
  }
  function back() {
    if (!access) return;
    if (pause) setPause(false);
    else if (held) setHeld(null);
    else if (screen !== 'walk' && !busy && screen !== 'receipt') close();
    else showPause();
  }
  function go(where: Stop | string | number, after?: string) {
    if (busy) return;
    setHeld(null);
    close();
    setAfterBag(after);
    ctl.current?.go(where);
  }
  function openScale(st: 1 | 2, l?: Line) {
    ctl.current?.face(st === 1 ? 't1' : 't2');
    setSale((s) => ({ ...s, roll: null, filling: null }));
    setScale(st);
    setScreen('scale');
    setStage(l ? 'settle' : 'idle');
    setUid(l?.uid ?? null);
    setTicket(null);
    setCode('');
  }
  function choose(code: string) {
    if (!current || code !== plu(current.id)) {
      flash('Kod uyğun gəlmir. Torbanı saxlayıb yenidən seçin.');
      return;
    }
    setCode(code);
    setStage('price');
  }
  function stick() {
    if (!ticket || !uid) return;
    const result = attach(sale, uid, ticket);
    if (result === sale) {
      flash('Yenidən çəkin');
      return;
    }
    setSale(result);
    flash('Etiket yapışdırıldı · ' + azn(ticket.cents));
    close();
  }
  useEffect(() => {
    if (pause || screen !== 'scale' || !current) return;
    const t = window.setTimeout(
      () => {
        if (stage === 'settle') {
          if (scale === 1) {
            setCode(plu(current.id));
            setStage('price');
          } else setStage('select');
        } else if (stage === 'price' && scale === 1) setStage('print');
        else if (stage === 'print') {
          const tag = printTicket(sale, current, code, scale);
          if (!tag) {
            setStage('select');
            return;
          }
          setTicket(tag);
          setStage('stick');
        } else if (stage === 'stick' && ticket && scale === 1) {
          setSale((s) => attach(s, current.uid, ticket));
          flash('Hazırdır · ' + azn(ticket.cents));
          setStage('idle');
          setUid(null);
          setTicket(null);
          setScreen('walk');
        }
      },
      stage === 'print' ? 950 : 680,
    );
    return () => clearTimeout(t);
  }, [pause, screen, current, scale, stage, ticket, sale, code, flash]);
  function inspect(id: string, key: number) {
    if (!canPlay || sale.payment || held || !ctl.current?.nearItem(key)) return;
    setHeld({ id, key });
  }
  function add() {
    if (!heldPiece || !held) return;
    if (held.back) {
      setSale((s) => removePiece(s, held.key));
      setHeld(null);
      return;
    }
    if (carrier === 'cart' && !ctl.current?.nearCart()) {
      flash('Araba uzaqdadır. Məhsulu geri qoyub G ilə arabaya qayıdın.');
      return;
    }
    const error = canAdd(sale, heldPiece, carrier);
    if (error) {
      flash(error);
      return;
    }
    setSale(addPiece(sale, heldPiece, carrier));
    setHeld(null);
  }
  function openCheckout(n: 1 | 2) {
    if (carrier === 'cart' && !ctl.current?.nearCart()) {
      flash('G ilə arabanıza qayıdın');
      return;
    }
    if (!sale.lines.length) {
      flash('Əvvəl məhsul seçin');
      return;
    }
    if (sale.lane && sale.lane !== n) {
      flash('Saxlanmış alış K' + sale.lane + ' kassasındadır');
      return;
    }
    ctl.current?.face(n === 1 ? 'k1' : 'k2');
    setSale((s) => ({ ...s, filling: null, roll: null }));
    setLane(n);
    setCash(false);
    setScreen('checkout');
  }
  function scanNext() {
    if (!pending || busy || !valid(pending)) return;
    if (
      ctl.current?.runScan(pending.uid, lane, () => {
        setSale((s) => scan(s, pending.uid, lane));
        setBusy(false);
      })
    )
      setBusy(true);
  }
  function purchase(method: 'card' | 'cash', amount: number) {
    if (amount < total(sale)) {
      flash(azn(total(sale) - amount) + ' çatışmır');
      return;
    }
    const next = pay(sale, level, method, amount);
    if (next === sale) return;
    setSale(next);
    setScreen('receipt');
  }
  function finish(results = false) {
    if (!sale.packed && (sale.lines.length || results)) return;
    if (sale.packed && level >= 0)
      writeStorage('game-level', Math.max(readStorage('game-level', 0), Math.min(level + 1, GAME_LEVELS.length - 1)));
    writeStorage(savedKey, null);
    setSave(null);
    setNote('');
    if (!results) router.prefetch('/');
    setScreen(results ? 'won' : 'leaving');
  }
  function bagAction() {
    if (filling) {
      setSale({ ...sale, filling: null });
      return;
    }
    if (sale.roll) {
      setSale({ ...sale, roll: sale.roll === 'flat' ? 'open' : null });
      return;
    }
    if (spot === 'roll') {
      setSale({ ...sale, roll: 'flat' });
      return;
    }
    go('roll');
  }
  function action() {
    if (!canPlay) return;
    if (held) return add();
    if (spot === 'exit' && !sale.lines.length) return finish();
    if (sale.payment) {
      if (!sale.packed) setScreen('receipt');
      else if (spot === 'exit') finish();
      else go('exit');
      return;
    }
    if (spot === 'oven' && !sale.roll && !filling) {
      setScreen('oven');
      return;
    }
    if (spot === 'info') {
      ctl.current?.face('info');
      setGuideItem(null);
      setScreen('info');
      return;
    }
    if (spot === 'roll' && sale.roll === 'open' && afterBag) return go(afterBag);
    if (sale.roll === 'flat') return bagAction();
    if (!spot && carrier === 'hands' && !sale.lines.length && !sale.roll) {
      go('bay');
      return;
    }
    if (ready && (spot === 't1' || spot === 't2' || spot === 'roll')) {
      go(sale.lane === 2 ? 'k2' : 'k1');
      return;
    }
    if (spot === 'bay' && carrier !== 'hands' && needed && !needRoll) {
      go(needed);
      return;
    }
    if (spot === 'bay' && carrier !== 'hands' && needRoll) {
      go('roll');
      return;
    }
    if (spot === 'bay') {
      setScreen('inventory');
      return;
    }
    if (spot === 'roll' && unweighed.length && !filling && !sale.roll) {
      go('t2');
      return;
    }
    if (spot === 'roll' && !sale.roll && !filling) {
      bagAction();
      return;
    }
    if ((spot === 't1' || spot === 't2') && !unweighed.length && needed && !needRoll && !sale.roll) {
      go(needed);
      return;
    }
    if (spot === 't1' || spot === 't2') {
      openScale(spot === 't1' ? 1 : 2, unweighed.length === 1 ? unweighed[0] : undefined);
      return;
    }
    if (spot === 'k1' || spot === 'k2') {
      openCheckout(spot === 'k1' ? 1 : 2);
      return;
    }
    if (spot === 'k3') {
      flash('K3 bağlıdır. K1 və ya K2-ni seçin.');
      return;
    }
    if (filling) {
      bagAction();
      return;
    }
    if (unweighed.length) {
      go('t2');
      return;
    }
    if (ready) go(sale.lane === 2 ? 'k2' : 'k1');
    else if (needed && !needRoll) go(needed);
    else openPlan();
  }
  // Take the piece out of the basket into the hand at its shelf; walk there first if needed.
  // Nothing leaves the basket until the player confirms with "Rəfə qoy".
  const returnOne = (key: number) => {
    const id = ctl.current?.item(key);
    if (sale.payment || held || !id) return;
    if (ctl.current?.nearItem(key)) {
      close();
      setHeld({ id, key, back: true });
      return;
    }
    returning.current = { key, walked: false };
    go(key);
  };
  useEffect(() => {
    const r = returning.current;
    if (!r) return;
    if (walking) {
      r.walked = true;
      return;
    }
    if (!r.walked) return;
    returning.current = null;
    const key = r.key;
    const id = ctl.current?.item(key);
    if (id && canPlay && !held && ctl.current?.nearItem(key) && sale.lines.some((l) => l.items.some((p) => p.key === key)))
      setHeld({ id, key, back: true });
  }, [walking, canPlay, held, sale]);
  useEffect(() => {
    latest.current = {
      cross: () => {
        if (!canPlay || held || walking) return;
        if (sale.packed || !sale.lines.length) finish();
        else if (sale.payment) setScreen('receipt');
        else flash('Çıxmaq üçün əvvəlcə kassada ödəniş edin.');
      },
      pick: inspect,
      restore: returnOne,
      action,
      back,
      key(code) {
        if (!canPlay && !(roam && code === 'KeyM')) return;
        if (code === 'Backspace') back();
        else if (code === 'KeyG') ctl.current?.toggleCart();
        else if (code === 'KeyL') setCompact((c) => !c);
        else if (code === 'KeyI') setScreen('inventory');
        else if (code === 'KeyM') togglePlan();
        else action();
      },
    };
  });
  const baseRef = useRef<HTMLDivElement>(null);
  const knobRef = useRef<HTMLElement>(null);
  const stickId = useRef<number | null>(null);
  useEffect(() => {
    // A rotation can remove the thumb from the control without firing pointerup.
    stickId.current = null;
    if (knobRef.current) knobRef.current.style.transform = '';
    ctl.current?.setStick(0, 0);
  }, [landscape, turn, canPlay, held, stickRight]);
  const aim = (e: React.PointerEvent) => {
    const r = baseRef.current!.getBoundingClientRect();
    const R = r.width / 2;
    let { x: dx, y: dy } = localVector(e.clientX - r.left - R, e.clientY - r.top - R, turn);
    const len = Math.hypot(dx, dy),
      max = R * 0.62;
    if (len > max) {
      dx = (dx / len) * max;
      dy = (dy / len) * max;
    }
    knobRef.current!.style.transform = `translate(${dx}px, ${dy}px)`;
    const dead = 0.12,
      nx = dx / max,
      ny = -dy / max;
    ctl.current?.setStick(Math.hypot(nx, ny) < dead ? 0 : nx, Math.hypot(nx, ny) < dead ? 0 : ny);
  };
  const stickEnd = (e: React.PointerEvent) => {
    if (e.pointerId !== stickId.current) return;
    stickId.current = null;
    if (knobRef.current) knobRef.current.style.transform = '';
    ctl.current?.setStick(0, 0);
  };
  const stickEvents = {
    onPointerDown: (e: React.PointerEvent) => {
      if (stickId.current !== null) return;
      stickId.current = e.pointerId;
      e.currentTarget.setPointerCapture(e.pointerId);
      aim(e);
    },
    onPointerMove: (e: React.PointerEvent) => {
      if (e.pointerId === stickId.current) aim(e);
    },
    onPointerUp: stickEnd,
    onPointerCancel: stickEnd,
    onLostPointerCapture: stickEnd,
  };

  const pickedCount = sale.lines.reduce((n, l) => n + l.items.length, 0);
  function guide() {
    if (spot === 'exit' && (sale.packed || !sale.lines.length)) return 'Qapıdan çıx';
    if (sale.payment) return sale.packed ? 'Çıxışa get' : 'Qəbzi götür';
    if (spot === 'oven' && !sale.roll && !filling) return 'Vitrindən seç';
    if (spot === 'info') return 'MegaDost · Məlumat al';
    if (spot === 'roll' && sale.roll === 'open' && afterBag) return name(afterBag) + ' · Rəfə get';
    if (sale.roll === 'flat') return 'Torbanı aç';
    if (!spot && carrier === 'hands' && !sale.lines.length && !sale.roll) return 'Araba seç';
    if (ready && (spot === 't1' || spot === 't2' || spot === 'roll')) return 'Kassaya get';
    if (spot === 'bay' && carrier !== 'hands' && needed && !needRoll) return 'Məhsula yaxınlaş';
    if (spot === 'bay' && carrier !== 'hands' && needRoll) return 'Torba rulonuna get';
    if (spot === 'bay') return 'Araba və səbət';
    if (spot === 'roll' && unweighed.length && !filling && !sale.roll) return 'Tərəziyə get';
    if (spot === 'roll' && !sale.roll && !filling) return 'Torba götür';
    if ((spot === 't1' || spot === 't2') && !unweighed.length && needed && !needRoll && !sale.roll)
      return 'Məhsula yaxınlaş';
    if (spot === 't1') return 'İşçiyə ver';
    if (spot === 't2') return 'Tərəziyə qoy';
    if (spot === 'k3') return 'K3 bağlıdır';
    if (spot === 'k1' || spot === 'k2') return 'Kassaya keç';
    if (filling) return 'Torbanı bağla';
    if (unweighed.length) return 'Tərəziyə get';
    if (ready) return 'Kassaya get';
    if (needed && !needRoll) return 'Məhsula yaxınlaş';
    return 'Zalın planı';
  }
  const hasPanel = !leaving && (screen !== 'walk' || pause);
  const transferredLines = sale.lines.filter((l) => !loose(l.id) && !isBake(l.id));
  const switchCarrier = (c: Carrier) => {
    if (c === 'basket' && sale.lines.length > 10) {
      flash('Əl səbətinə sığmır');
      return;
    }
    setCarrier(c);
    close();
  };
  const wide = turn ? !landscape : landscape;
  const rotateLabel = wide ? 'Dik ekrana keç' : 'Yan ekrana keç';
  const rotateButton = (
    <button
      type="button"
      className="mk-rotate mk-glass"
      aria-label={rotateLabel}
      title={rotateLabel}
      onClick={() => setTurn(toggleTurn(turn, landscape))}
    >
      <Glyph name="rotate" />
      <span>{wide ? 'Dik ekran' : 'Yan ekran'}</span>
    </button>
  );
  const topBar = (
    <div className="mk-top">
      {rotateButton}
      <button
        className={'mk-glass mk-plan' + (screen === 'map' ? ' is-open' : '')}
        onClick={togglePlan}
        aria-label="Zalın planı"
        aria-expanded={screen === 'map'}
      >
        <Glyph name="list" /> <span>Zalın planı</span>
      </button>
      <button className="mk-glass" onClick={showPause} aria-label="Fasilə">
        <span>{clock(seconds)}</span> <Glyph name="pause" />
      </button>
    </div>
  );
  const stickPad = (
    <div className="game__stick" aria-label="Hərəkət" ref={baseRef} {...stickEvents}>
      <i ref={knobRef} />
    </div>
  );
  return (
    <div
      data-turn={turn}
      className={
        'game market' + (stickRight ? ' is-right' : '') + (canPlay ? ' is-play' : '') + (reduce ? ' reduced' : '')
      }
    >
      <canvas ref={canvas} aria-label="Megastore. Çubuqla və ya WASD ilə hərəkət et. Baxmaq üçün sürüşdür, seçmək üçün toxun." />
      <div className="game__vignette" />
      {leaving && (
        <Link className="mk-home" href="/" replace>
          Sayta keç <span aria-hidden="true">→</span>
        </Link>
      )}
      {canPlay && (
        <>
          <div className="mk-list mk-glass">
            <button className="mk-head" onClick={() => setCompact(!compact)} aria-expanded={!compact}>
              <span>
                <small>{level >= 0 ? 'MƏRHƏLƏ ' + (level + 1) + ' / 4' : 'MEGASTORE'}</small>
                <strong>{title}</strong>
              </span>
              <b>{level !== FREE ? list.filter((g) => g.done).length + '/' + list.length : '∞'}</b>
            </button>
            {!compact &&
              list.map((g) => (
                <button className="mk-item" key={g.id} onClick={() => go(g.id)} title={aisle(g.id)}>
                  <Image unoptimized src={PRODUCT_BY_ID[g.id].img} width={36} height={36} alt="" />
                  <span>
                    {name(g.id)}
                    <small>
                      {g.range ? g.range.join('–') + ' q · ' : ''}
                      {!g.weighed ? 'Çəkilməlidir' : g.range && g.g ? kg(g.g) : aisle(g.id)}
                    </small>
                  </span>
                  <b>{g.done ? '✓' : g.range ? g.count + ' əd.' : g.count + '/' + g.n}</b>
                </button>
              ))}
            {!compact && !!extra.length && <small className="mk-alert">Siyahıdan kənar · {extra.length}</small>}
          </div>
          {topBar}
          <div className="mk-aim" data-hot={!!focus && focus.close} />
          {!held && focus && (
            <button
              className="mk-focus mk-glass"
              onClick={() => (!focus.close ? go(focus.key) : focus.back ? returnOne(focus.key) : inspect(focus.id, focus.key))}
            >
              {name(focus.id)} · {azn(price(focus.id))}
              {loose(focus.id) ? '/kq' : ''}
              <small>
                {focus.close && <span className="mk-key-help">F · </span>}
                {!focus.close ? 'Yaxınlaş' : focus.back ? 'Geri qoy' : 'Götür'}
              </small>
            </button>
          )}
          <div className="mk-dock">
            <button className="mk-glass mk-sum" onClick={() => setScreen('inventory')}>
              <Glyph name="cart" />
              <span>
                <small>
                  {carriers[carrier]} · {pickedCount} məhsul
                </small>
                {azn(total(sale))}
                {unweighed.length ? ' + çəki' : ''}
              </span>
            </button>
            {carrier === 'cart' && (
              <button className="mk-glass mk-park" onClick={() => ctl.current?.toggleCart()}>
                {parked ? 'Arabanı tut' : 'Saxla'}<span className="mk-key-help"> · G</span>
              </button>
            )}
          </div>
          {held && heldPiece ? (
            <div className="mk-actions mk-glass">
              <div>
                <strong>{name(held.id)}</strong>
                <small>
                  {azn(price(held.id))}
                  {loose(held.id) ? ' / kq' : ' · ' + PRODUCT_BY_ID[held.id].size}
                </small>
              </div>
              <button onClick={() => setHeld(null)}>
                {held.back ? 'Səbətdə saxla' : 'Geri qoy'}
                <span className="mk-key-help"> · {locked ? 'Sağ klik' : 'Backspace'}</span>
              </button>
              {held.back ? (
                <button className="mk-cta" onClick={add}>
                  Rəfə qoy<span className="mk-key-help"> · {locked ? 'Klik' : 'F'}</span>
                </button>
              ) : loose(held.id) && !large(held.id) && !filling && sale.roll !== 'open' ? (
                <button
                  className="mk-cta"
                  onClick={() => {
                    setHeld(null);
                    bagAction();
                  }}
                >
                  {sale.roll === 'flat' ? 'Torbanı aç' : 'Torba götür'}
                </button>
              ) : (
                <button className="mk-cta" onClick={add}>
                  {loose(held.id) && !large(held.id)
                    ? 'Torbaya sal'
                    : carrier === 'cart'
                      ? 'Arabaya qoy'
                      : carrier === 'basket'
                        ? 'Səbətə qoy'
                        : 'Götür'}
                  <span className="mk-key-help"> · {locked ? 'Klik' : 'F'}</span>
                </button>
              )}
            </div>
          ) : (
            <div className="mk-actions">
              {walking ? (
                <>
                  {walkingTo && (
                    <div className="mk-route mk-glass">
                      <span>{walkingTo}</span>
                      {metres > 0 && <b>{metres} m</b>}
                    </div>
                  )}
                  <button className="mk-cta" onClick={() => ctl.current?.cancelWalk()}>
                    Gedişi dayandır
                  </button>
                </>
              ) : (
                <>
                  {!sale.payment &&
                    carrier === 'hands' &&
                    !pickedCount &&
                    spot !== 'bay' &&
                    spot !== 'info' &&
                    !!spot &&
                    !sale.roll && (
                      <button className="mk-glass" onClick={() => go('bay')}>
                        Araba seç
                      </button>
                    )}
                  {needRoll && spot !== 'info' && spot !== 'roll' && !(spot === 'bay' && carrier !== 'hands') && (
                    <button className="mk-glass" onClick={bagAction}>
                      Torba rulonuna get
                    </button>
                  )}

                  {spot === 'oven' && ready && !sale.payment && (
                    <button className="mk-glass" onClick={() => go('k1')}>
                      Kassaya get
                    </button>
                  )}
                  {filling && (
                    <button className="mk-glass" onClick={() => setScreen('inventory')}>
                      {name(filling.id)} · {filling.items.length} əd.
                    </button>
                  )}
                  {spot === 'exit' && sale.packed && (
                    <button className="mk-glass" onClick={() => finish(true)}>Qəbz və nəticə</button>
                  )}
                  {/* Nothing specific to do: the plan button at the top right covers it. */}
                  {guide() !== 'Zalın planı' && (
                    <button className="mk-cta" onClick={action}>
                      {guide()}
                    </button>
                  )}
                </>
              )}
            </div>
          )}
          {!held && !walking && seconds < 9 && (
            <div className="mk-hint">WASD · Hərəkət &nbsp; / &nbsp; Sürüşdür · Bax &nbsp; / &nbsp; F · Seç</div>
          )}
          {!held && stickPad}
          {!held && !locked && (
            <button className="mk-mouse mk-glass" onClick={() => ctl.current?.lock()}>
              <Glyph name="mouse" /> Siçanla bax
            </button>
          )}
        </>
      )}
      {roam && stickPad}
      {roam && topBar}
      {hasPanel && (
        <div
          className={
            'mk-back ' +
            (!pause && ['inventory', 'scale', 'checkout', 'receipt', 'map', 'info'].includes(screen) ? 'mk-side' : '') +
            (roam ? ' mk-roam' : '')
          }
        >
          <section
            className={
              'mk-panel ' +
              (!pause && screen === 'intro' ? 'mk-intro' : !pause && screen === 'info' ? 'mk-terminal' : '')
            }
            role="dialog"
            aria-modal="true"
            aria-label={screen === 'info' && !pause ? 'MegaDost məlumat ekranı' : 'Alış-veriş'}
          >
            <div className="mk-brand">
              <i /> MEGASTORE <span>ALIŞ-VERİŞ OYUNU</span>
              {(pause || screen === 'intro') && rotateButton}
              {!pause && ['map', 'inventory', 'scale', 'checkout', 'oven'].includes(screen) && (
                <button type="button" className="mk-dismiss" onClick={close} aria-label="Paneli bağla" disabled={busy}>
                  <Glyph name="close" />
                </button>
              )}
            </div>
            {pause ? (
              <>
                <h1>Fasilə</h1>
                <button className="mk-cta" onClick={() => setPause(false)}>
                  Davam et
                </button>
                <p className="mk-touch-help">
                  İdarə çubuğu ilə hərəkət et. Ətrafa baxmaq üçün ekranı sürüşdür, məhsulu seçmək üçün üzərinə toxun.
                </p>
                <p className="mk-key-help">
                  WASD və ya oxlar · yerimə &nbsp; Q/E · dönmə &nbsp; F · seçim &nbsp; I · səbət &nbsp; G · araba &nbsp;
                  M · plan &nbsp; L · siyahı
                </p>
                <button
                  aria-pressed={music}
                  onClick={() => {
                    setMusic(!music);
                    writeStorage('market-music', !music);
                  }}
                >
                  Fon musiqisi · {music ? 'Açıq' : 'Bağlı'}
                </button>
                <h3>Qrafika</h3>
                <div className="mk-grid">
                  {(['high', 'auto', 'fast', 'eco'] as const).map((m, i) => (
                    <button
                      key={m}
                      aria-pressed={quality === m}
                      className={quality === m ? 'selected' : ''}
                      onClick={() => {
                        setQuality(m);
                        writeStorage(qualityKey, m);
                      }}
                    >
                      {['Yüksək', 'Avtomatik', 'Yüksək FPS', 'Qənaət'][i]}
                    </button>
                  ))}
                </div>
                <button
                  onClick={() => {
                    writeStorage('market-motion', !reduce);
                    setReduce(!reduce);
                  }}
                >
                  Azaldılmış hərəkət · {reduce ? 'Açıq' : 'Bağlı'}
                </button>
                <button
                  className="mk-touch-only"
                  onClick={() => {
                    writeStorage('game-stick', stickRight ? 'left' : 'right');
                    setStickRight(!stickRight);
                  }}
                >
                  İdarə çubuğu · {stickRight ? 'Sağ' : 'Sol'}
                </button>
                {report && report.frames > 0 && (
                  <p className="mk-tech">
                    {report.width} × {report.height} · {report.fps} FPS · {report.frames} kadr
                    <br />
                    {report.lowest !== null && (
                      <>
                        Ən zəif 1 saniyə · {report.lowest} FPS
                        <br />
                      </>
                    )}
                    p95 {report.p95} ms · p99 {report.p99} ms · CPU p95 {report.cpu95} ms
                    <br />
                    Maks. {report.peak} ms · {report.badAt} · 50 ms üstü {report.stalls}
                    <br />
                    {report.calls} çağırış · {report.tris} üçbucaq · {report.textures} tekstura
                  </p>
                )}
                <button onClick={() => start(level)}>Yenidən başla</button>
                <Link href="/" replace>
                  Oyundan çıx
                </Link>
              </>
            ) : screen === 'loading' ? (
              <>
                <h1>Mağaza hazırlanır</h1>
                <div className="mk-load" />
                <p>{loadingHint}</p>
              </>
            ) : screen === 'error' ? (
              <>
                <h1>3D zal açılmadı</h1>
                <p>WebGL dəstəyini yoxlayın.</p>
                <button onClick={() => location.reload()}>Yenidən sına</button>
                <Link href="/">Çıxış</Link>
              </>
            ) : screen === 'intro' ? (
              <>
                <div className="mk-intro-copy">
                  <small>VİRTUAL SUPERMARKET</small>
                  <h1>İlk alış-verişim</h1>
                  <p>Araba götürün, 550–700 q xiyar seçin, tərəzidə çəkin və kassada ödəyin.</p>
                </div>
                {save && (
                  <button className="mk-cta" onClick={() => start(save.level, save)}>
                    Davam et · {titleFor(save.level)}
                  </button>
                )}
                <button className={save ? '' : 'mk-cta'} onClick={() => start(TRIAL)}>
                  Məşqə başla <span>→</span>
                </button>
                <button onClick={() => start(level)}>
                  Mərhələ {level + 1} · {titleFor(level)}
                </button>
                <button onClick={() => start(FREE)}>Sərbəst gəzinti</button>
                <p>Məhsulu tapmaq üçün girişdəki MegaDost-a yaxınlaşın və ya zalın planını açın.</p>
                <Link href="/" replace>
                  Çıxış
                </Link>
              </>
            ) : screen === 'info' ? (
              <GuideScreen
                close={close}
                go={go}
                suggest={needed}
                canBag={!sale.roll && !filling}
                readout={setGuideItem}
              />
            ) : screen === 'oven' ? (
              <>
                <h2>Təndir və şirniyyat</h2>
                <p>Məhsulu seçib vitrinə yaxınlaşın. Qiymətlər bir ədəd üçündür.</p>
                <div className="mk-grid">
                  {BAKES.map((b) => (
                    <button key={b.id} onClick={() => go(b.id)}>
                      <Image unoptimized width={45} height={45} src={b.img} alt="" />
                      <span>
                        {b.name}
                        <br />
                        <strong style={{ whiteSpace: 'nowrap', color: 'var(--gold)' }}>{azn(price(b.id))}</strong>
                      </span>
                    </button>
                  ))}
                </div>
                {(ready || !!unweighed.length) && (
                  <button className="mk-cta" onClick={() => go(unweighed.length ? 't2' : 'k1')}>
                    {unweighed.length ? 'Tərəziyə get' : 'Kassaya get'}
                  </button>
                )}
                <button onClick={close}>Geri</button>
              </>
            ) : screen === 'map' ? (
              <>
                <div className="mk-plan-head">
                  <h2>Zalın planı</h2>
                  {plan === 'list' && (
                    <button className="mk-minimap" onClick={() => setPlan('map')} aria-label="Zalın xəritəsini aç">
                      <FloorMap round pose={() => ctl.current?.pose()} stops={trail} goals={list} go={go} />
                      <span>Xəritə</span>
                    </button>
                  )}
                </div>
                {plan === 'map' ? (
                  <>
                    <FloorMap pose={() => ctl.current?.pose()} stops={trail} goals={list} go={go} />
                    <p>Ünvana, rəfə və ya nömrəli məhsula toxunun — ora gedəcəksiniz.</p>
                    <button onClick={() => setPlan('list')}>← Ünvanlar</button>
                  </>
                ) : (
                <>
                <div className="mk-floor">
                  <span>Süd</span>
                  <span>Ət və balıq</span>
                  <b>Təndir · Şirniyyat</b>
                  <span>Çörək</span>
                  <span>Bakaleya</span>
                  <span>Məişət</span>
                  <span>Meyvə</span>
                  <span>İçkilər</span>
                  <span>Gigiyena</span>
                  <b>T1 · T2</b>
                  <b>K1 · K2 · K3</b>
                  <b>Giriş</b>
                </div>
                <p>Ünvan seçin. Gedişi dayandırmaq üçün hərəkət edin.</p>
                <div className="mk-grid">
                  {(Object.keys(trail) as Stop[])
                    .filter((s) => s !== 'k3')
                    .map((s) => (
                      <button key={s} onClick={() => go(s)}>
                        {trail[s]}
                      </button>
                    ))}
                </div>
                {level === FREE && (
                  <>
                    <input placeholder="Məhsulu axtar" value={code} onChange={(e) => setCode(e.target.value)} />
                    {Object.values(PRODUCT_BY_ID)
                      .filter((p) => p.name.toLocaleLowerCase('az').includes(code.toLocaleLowerCase('az')))
                      .slice(0, 7)
                      .map((p) => (
                        <button key={p.id} onClick={() => go(p.id)}>
                          {p.name}
                        </button>
                      ))}
                  </>
                )}
                </>
                )}
                {list.map((g, i) => (
                  <button key={g.id} onClick={() => go(g.id)}>
                    {plan === 'map' ? i + 1 + ' · ' : ''}
                    {name(g.id)} →
                  </button>
                ))}
                <button className="mk-cta" onClick={close}>
                  Geri
                </button>
              </>
            ) : screen === 'inventory' ? (
              <>
                <h2>
                  {carriers[carrier]} · {azn(total(sale))}
                </h2>
                {spot === 'bay' ? (
                  <div className="mk-grid">
                    <button className="mk-cta" onClick={() => switchCarrier('cart')}>
                      Araba götür
                    </button>
                    <button onClick={() => switchCarrier('basket')}>Əl səbəti götür</button>
                  </div>
                ) : (
                  !sale.payment && <button onClick={() => go('bay')}>Səbət və araba yerinə get</button>
                )}
                {!sale.lines.length && <p>Hələ məhsul götürməmisiniz.</p>}
                {sale.lines.map((l) => (
                  <div key={l.uid} className="mk-block">
                    <strong>
                      {name(l.id)} · {describe(l)}
                    </strong>
                    <small>{valid(l) ? azn(value(l)) : 'Tərəzidə çəkin'}</small>
                    {!sale.payment && !sale.scanned.includes(l.uid) && (
                      <>
                        {l.items.map((p, i) => (
                          <button key={p.key} onClick={() => returnOne(p.key)}>
                            {i + 1} · Geri qoy
                          </button>
                        ))}
                        {loose(l.id) && !large(l.id) && sale.filling !== l.uid && (
                          <button
                            onClick={() => {
                              setSale({ ...sale, roll: null, filling: l.uid });
                              close();
                            }}
                          >
                            Torbanı aç
                          </button>
                        )}
                      </>
                    )}
                  </div>
                ))}
                {!sale.payment && !filling && (
                  <button
                    onClick={() => {
                      close();
                      bagAction();
                    }}
                  >
                    {sale.roll === 'open' ? 'Boş torbanı burax' : sale.roll ? 'Torbanı aç' : 'Torba götür'}
                  </button>
                )}
                {!!unweighed.length && (
                  <div className="mk-grid">
                    <button onClick={() => go('t1')}>T1 · İşçi</button>
                    <button onClick={() => go('t2')}>T2 · Özün çək</button>
                  </div>
                )}
                <button className="mk-cta" onClick={close}>
                  Zala qayıt
                </button>
              </>
            ) : screen === 'scale' ? (
              <>
                <h2>{scale === 1 ? 'T1 · İşçi ilə' : 'T2 · Özün çək'}</h2>
                {!current ? (
                  <>
                    <p>Çəkiləcək məhsulu seçin.</p>
                    {sale.lines
                      .filter((l) => loose(l.id) && !sale.scanned.includes(l.uid))
                      .map((l) => (
                        <button key={l.uid} onClick={() => openScale(scale, l)}>
                          {name(l.id)} · {l.items.length} ədəd
                        </button>
                      ))}
                  </>
                ) : (
                  <>
                    <div className="mk-weight">
                      <small>XALİS ÇƏKİ</small>
                      <strong>{stage === 'settle' ? '–,––– kq' : kg(grams(current))}</strong>
                      {['price', 'print', 'stick'].includes(stage) && (
                        <>
                          <span>
                            {name(current.id)} · {azn(price(current.id))} / kq
                          </span>
                          <b>{azn(Math.round((grams(current) * price(current.id)) / 1000))}</b>
                        </>
                      )}
                    </div>
                    {stage === 'settle' && <p>Çəki sabitləşir…</p>}
                    {stage === 'select' && (
                      <>
                        <input
                          value={code}
                          placeholder="Ad və ya tərəzi kodu"
                          aria-label="Tərəzi kodu"
                          onChange={(e) => setCode(e.target.value)}
                        />
                        <div className="mk-products">
                          {weighted
                            .filter((id) =>
                              (name(id) + ' ' + plu(id)).toLocaleLowerCase('az').includes(code.toLocaleLowerCase('az')),
                            )
                            .map((id) => (
                              <button key={id} onClick={() => choose(plu(id))}>
                                <Image unoptimized alt="" width={44} height={44} src={PRODUCT_BY_ID[id].img} />
                                {name(id)}
                                <small>{plu(id)}</small>
                              </button>
                            ))}
                        </div>
                        {code && <button onClick={() => choose(code)}>Kodu təsdiqlə</button>}
                      </>
                    )}
                    {stage === 'price' &&
                      (scale === 1 ? (
                        <p>İşçi etiketi hazırlayır…</p>
                      ) : (
                        <button className="mk-cta" onClick={() => setStage('print')}>
                          Etiketi çap et
                        </button>
                      ))}
                    {stage === 'print' && <p>Etiket çap olunur…</p>}
                    {stage === 'stick' && ticket && (
                      <>
                        <div className="mk-paper">
                          <b>
                            {name(current.id)} · {kg(ticket.grams)}
                          </b>
                          <span>
                            {azn(ticket.cents)} · T{scale} / {ticket.serial}
                          </span>
                          <i />
                        </div>
                        {scale === 2 ? (
                          <button className="mk-cta" onClick={stick}>
                            Etiketi yapışdır
                          </button>
                        ) : (
                          <p>İşçi etiketi yapışdırır…</p>
                        )}
                      </>
                    )}
                  </>
                )}
                <button onClick={close}>Torbanı götür və çıx</button>
              </>
            ) : screen === 'checkout' ? (
              <>
                <h2>
                  Kassa {lane} · {CASHIERS[lane]}
                </h2>
                <small>
                  OXUNUB {sale.scanned.length} / {sale.lines.length}
                </small>
                {sale.lines.map((l) => (
                  <div className="mk-row" key={l.uid}>
                    <span>
                      {sale.scanned.includes(l.uid) ? '✓ ' : ''}
                      {name(l.id)}
                      <small>{describe(l)}</small>
                    </span>
                    <b>{valid(l) ? azn(value(l)) : '—'}</b>
                  </div>
                ))}
                <h3>Yekun · {azn(total(sale))}</h3>
                {pending && valid(pending) ? (
                  <button disabled={busy} className="mk-cta" onClick={scanNext}>
                    {busy ? 'Barkod oxunur…' : 'Lentə qoy · ' + name(pending.id)}
                  </button>
                ) : pending ? (
                  <>
                    <p>Bu torbada etiket yoxdur. Digər malları sizin üçün saxlayırıq.</p>
                    <button className="mk-cta" onClick={() => go('t2')}>
                      Tərəziyə qayıt
                    </button>
                  </>
                ) : !ready ? (
                  <>
                    <p>
                      Siyahını düzəldin.{' '}
                      {extra.length
                        ? 'Artıq məhsulları rəfə qaytarın.'
                        : nextGoal
                          ? name(nextGoal.id) +
                            ' · ' +
                            (nextGoal.range ? kg(nextGoal.g) : nextGoal.count + ' / ' + nextGoal.n)
                          : ''}
                    </p>
                  </>
                ) : (
                  <>
                    <p>Kartla, yoxsa nağd? Ödəniş yalnız oyun daxilindədir.</p>
                    <div className="mk-grid">
                      <button className="mk-cta" onClick={() => purchase('card', total(sale))}>
                        Kartı yaxınlaşdır
                      </button>
                      <button onClick={() => setCash(true)}>Nağd</button>
                    </div>
                    {cash && (
                      <div className="mk-grid">
                        {[500, 1000, 2000, 5000, total(sale)].map((n, i) => (
                          <button key={i} onClick={() => purchase('cash', n)}>
                            {i === 4 ? 'Dəqiq · ' : ''}
                            {azn(n)}
                          </button>
                        ))}
                      </div>
                    )}
                  </>
                )}
                {!busy && (
                  <>
                    {!!sale.scanned.length && (
                      <button
                        onClick={() => {
                          setSale({ ...sale, scanned: [], lane: null });
                          close();
                        }}
                      >
                        Satışı ləğv et, malları geri götür
                      </button>
                    )}
                    <button onClick={close}>Zala qayıt</button>
                  </>
                )}
              </>
            ) : (
              <>
                <h2>{screen === 'receipt' ? 'Ödənildi' : 'Alış tamamlandı'}</h2>
                <div className="mk-paper">
                  <small>
                    OYUN QƏBZİ · K{sale.lane} · {CASHIERS[sale.lane ?? 1]}
                  </small>
                  {sale.lines.map((l) => (
                    <div key={l.uid} className="mk-row">
                      <span>
                        {name(l.id)}
                        <small>{describe(l)}</small>
                      </span>
                      <b>{azn(value(l))}</b>
                    </div>
                  ))}
                  <strong>Cəmi · {azn(total(sale))}</strong>
                  {sale.payment?.method === 'cash' ? (
                    <span>
                      Nağd · {azn(sale.payment.tender)}
                      <br />
                      Qalıq · {azn(sale.payment.tender - sale.payment.total)}
                    </span>
                  ) : (
                    <span>Kartla ödənildi</span>
                  )}
                  <i />
                </div>
                {screen === 'receipt' ? (
                  <button
                    className="mk-cta"
                    onClick={() => {
                      setSale({ ...sale, packed: true });
                      close();
                    }}
                  >
                    Alışı və qəbzi götür
                  </button>
                ) : (
                  <>
                    <p>
                      {title} · {clock(seconds)}
                    </p>
                    <button
                      className="mk-cta"
                      onClick={() => start(level < 0 || level === GAME_LEVELS.length - 1 ? 0 : level + 1)}
                    >
                      {level < 0
                        ? 'Kampaniyaya başla'
                        : level === GAME_LEVELS.length - 1
                          ? 'Yenidən oyna'
                          : 'Növbəti mərhələ'}
                    </button>
                    <button onClick={() => start(FREE)}>Sərbəst gəzinti</button>
                    {!!sale.lines.some((l) => loose(l.id)) && <p>Çəki ilə alınan mallar saytın səbətinə köçürülmür.</p>}
                    {sale.lines.some((l) => isBake(l.id)) && (
                      <p>Təndir və şirniyyat bölməsinin məhsulları yalnız oyundadır.</p>
                    )}
                    {!!transferredLines.length && (
                      <button
                        disabled={transferred}
                        onClick={() => {
                          if (!transferred) {
                            transferredLines.forEach((l) => commit(l.id, true));
                            setTransferred(true);
                          }
                        }}
                      >
                        {transferred
                          ? 'Sayta əlavə edildi'
                          : 'Saytın səbətinə əlavə et · ' + transferredLines.length + ' ədəd'}
                      </button>
                    )}
                    <button onClick={() => finish()}>Qapıdan çıx</button>
                  </>
                )}
              </>
            )}
          </section>
        </div>
      )}
      <div role="status" className="mk-note">
        {(note || !storageOK) && <span className="mk-glass">{note || 'Bu cihazda alış saxlanmır'}</span>}
      </div>
    </div>
  );
}
