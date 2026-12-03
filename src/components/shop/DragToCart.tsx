'use client';

import { useEffect, useRef } from 'react';
import { useShop } from '@/components/providers/ShopProvider';
import { PRODUCT_BY_ID } from '@/data/products';
import { prefersReducedMotion } from '@/hooks/useReducedMotion';
import { useCartActions } from '@/hooks/useCartActions';
import { markDragEnd } from '@/lib/dragState';

const MOUSE_SLOP = 6;
const TOUCH_SLOP = 10;
const HOLD_MS = 350;
/** Hansı elementlərdən sürüşdürmə başlaya bilər: rəf və kateqoriya səhifəsindəki məhsullar */
const ITEM_SELECTOR = '#shelfGrid .item, #listing .item';

type Zone = 'far' | 'near' | 'over';
interface Session {
  state: 'idle' | 'pending' | 'dragging';
  item: HTMLElement | null;
  slot: HTMLElement | null;
  id: string;
  pointerId: number;
  type: string;
  sx: number; sy: number; x: number; y: number;
  zone: Zone | null;
  ghost: HTMLElement | null;
  raf: number;
  timer: number;
}

const idle = (): Session => ({
  state: 'idle', item: null, slot: null, id: '', pointerId: -1, type: '', sx: 0, sy: 0, x: 0, y: 0, zone: null, ghost: null, raf: 0, timer: 0
});

/**
 * Rəfdən arabaya sürüşdürmə (Pointer Events).
 * Siçan: 6px-dən sonra başlayır. Toxunuş: ~350ms basılı saxlama (scroll ilə qarışmasın deyə).
 * Esc ləğv edir. Heç nə render etmir – yalnız sənəd səviyyəsində dinləyicilər qurur.
 */
export function DragToCart() {
  const { setDragHint } = useShop();
  const { add } = useCartActions();
  // Ən son versiyaları ref-də saxlayırıq ki, dinləyicilər yenidən qurulmasın
  const api = useRef({ setDragHint, add });
  useEffect(() => { api.current = { setDragHint, add }; });

  useEffect(() => {
    const s = idle();
    const bar = () => document.getElementById('cartBar');

    const zoneOf = (y: number): Zone => {
      const r = bar()?.getBoundingClientRect();
      if (!r) return 'far';
      if (y >= r.top - 44) return 'over';
      if (y >= r.top - 170) return 'near';
      return 'far';
    };
    const setZone = (z: Zone) => {
      if (s.zone === z) return;
      s.zone = z;
      bar()?.classList.toggle('is-near', z !== 'far');
      api.current.setDragHint(z === 'far' ? 'dragging' : 'drop');
    };
    const moveGhost = () => {
      s.raf = 0;
      if (s.ghost) s.ghost.style.transform = `translate3d(${s.x}px, ${s.y}px, 0)`;
    };

    const start = () => {
      s.state = 'dragging';
      window.clearTimeout(s.timer);
      s.item?.classList.remove('is-pressing');
      s.slot?.classList.add('is-lifted');
      document.body.classList.add('is-dragging');
      bar()?.classList.add('is-receiving');
      const g = document.createElement('div');
      g.className = 'drag-ghost';
      const span = document.createElement('span');
      const img = document.createElement('img');
      img.className = 'pimg';
      img.src = PRODUCT_BY_ID[s.id].img;
      img.alt = '';
      img.draggable = false;
      span.appendChild(img);
      g.appendChild(span);
      document.body.appendChild(g);
      s.ghost = g;
      moveGhost();
      s.zone = null;
      setZone(zoneOf(s.y));
      if (s.type !== 'mouse' && navigator.vibrate && navigator.userActivation?.hasBeenActive) {
        try { navigator.vibrate(18); } catch { /* dəstəklənmir */ }
      }
    };

    const cleanup = () => {
      window.clearTimeout(s.timer);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
      document.removeEventListener('keydown', onKey, true);
      if (s.item) {
        s.item.classList.remove('is-pressing');
        try { s.item.releasePointerCapture(s.pointerId); } catch { /* artıq buraxılıb */ }
      }
      document.body.classList.remove('is-dragging');
      bar()?.classList.remove('is-near', 'is-receiving');
      api.current.setDragHint(null);
      s.state = 'idle'; s.item = null; s.slot = null; s.zone = null;
    };

    /** Buraxılan yerə düşmədi: məhsul rəfdəki yerinə qayıdır */
    const returnHome = () => {
      const ghost = s.ghost, slot = s.slot;
      const front = slot?.querySelector<HTMLElement>('.item__front');
      s.ghost = null;
      const done = () => { ghost?.remove(); slot?.classList.remove('is-lifted'); };
      if (!ghost || prefersReducedMotion() || !front) { done(); return; }
      const r = front.getBoundingClientRect();
      const tx = r.left + r.width / 2, ty = r.top + r.height * 0.62;
      const a = ghost.animate(
        [{ transform: `translate3d(${s.x}px, ${s.y}px, 0)` }, { transform: `translate3d(${tx}px, ${ty}px, 0) scale(.66)` }],
        { duration: 380, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' }
      );
      ghost.firstElementChild?.animate([{ rotate: '0deg' }, { rotate: '12deg' }], { duration: 380, fill: 'forwards' });
      a.onfinish = done;
    };

    const dropInCart = () => {
      const ghost = s.ghost, slot = s.slot, id = s.id;
      s.ghost = null;
      const r = ghost?.firstElementChild?.getBoundingClientRect() ?? null;
      ghost?.remove();
      slot?.classList.remove('is-lifted');
      api.current.add(id, { rect: r, size: 104 });
    };

    function onMove(e: PointerEvent) {
      if (e.pointerId !== s.pointerId) return;
      s.x = e.clientX; s.y = e.clientY;
      const dist = Math.hypot(s.x - s.sx, s.y - s.sy);
      if (s.state === 'pending') {
        if (s.type === 'mouse') { if (dist > MOUSE_SLOP) start(); }
        else if (dist > TOUCH_SLOP) cleanup(); // bu scroll-dur – sürüşdürmə ləğv
        return;
      }
      if (s.state === 'dragging') {
        e.preventDefault();
        if (!s.raf) s.raf = requestAnimationFrame(moveGhost);
        setZone(zoneOf(s.y));
      }
    }
    function onUp(e: PointerEvent) {
      if (e.pointerId !== s.pointerId) return;
      if (s.state === 'dragging') {
        s.x = e.clientX; s.y = e.clientY;
        if (zoneOf(s.y) === 'over') dropInCart(); else returnHome();
        markDragEnd();
      }
      cleanup();
    }
    function onCancel(e: PointerEvent) {
      if (e.pointerId !== s.pointerId) return;
      if (s.state === 'dragging') { returnHome(); markDragEnd(); }
      cleanup();
    }
    function onKey(e: KeyboardEvent) {
      if (e.key !== 'Escape' || s.state === 'idle') return;
      e.preventDefault(); e.stopPropagation();
      if (s.state === 'dragging') { returnHome(); markDragEnd(); }
      cleanup();
    }

    const onPointerDown = (e: PointerEvent) => {
      const item = (e.target as Element).closest<HTMLElement>(ITEM_SELECTOR);
      if (!item || s.state !== 'idle' || (e.pointerType === 'mouse' && e.button !== 0)) return;
      Object.assign(s, {
        state: 'pending', item, slot: item.closest<HTMLElement>('.slot, .pcard'), id: item.dataset.id ?? '',
        pointerId: e.pointerId, type: e.pointerType, sx: e.clientX, sy: e.clientY, x: e.clientX, y: e.clientY
      });
      if (e.pointerType === 'mouse') {
        e.preventDefault(); // mətn seçimi və native drag olmasın
        try { item.setPointerCapture(e.pointerId); } catch { /* ignore */ }
      } else {
        item.classList.add('is-pressing');
        s.timer = window.setTimeout(() => { if (s.state === 'pending') start(); }, HOLD_MS);
      }
      window.addEventListener('pointermove', onMove, { passive: false });
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onCancel);
      document.addEventListener('keydown', onKey, true);
    };
    // Sürüşdürmə başlayandan sonra səhifə scroll olmasın
    const onTouchMove = (e: TouchEvent) => { if (s.state === 'dragging') e.preventDefault(); };

    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('touchmove', onTouchMove, { passive: false });
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('touchmove', onTouchMove);
      cleanup();
      s.ghost?.remove();
    };
  }, []);

  return null;
}
