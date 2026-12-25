/* eslint-disable @next/next/no-img-element -- şəkillər kiçik webp/png-dir və ya data:/blob: ünvanıdır, optimizasiya lazım deyil */
'use client';

import { useCallback, useEffect, useId, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from 'react';
import { heroDir, type FlyerBrand, type FlyerProduct } from '@/data/flyer';
import { fileUrl } from '@/lib/flyer/files';
import { qrDataUrl } from '@/lib/flyer/canvas';
import { brandWord, categoryOf } from '@/lib/flyer/format';
import { Ic, type IconName } from './icons';

/** Brendin rəngləri CSS dəyişənləri kimi (--b, --b-ink, …): bütün jurnal bunlardan istifadə edir */
export function themeVars(brand: FlyerBrand): CSSProperties {
  const t = brand.theme;
  return {
    '--b': t.primary,
    '--b-ink': t.primaryInk,
    '--b-dark': t.dark,
    '--b-acc': t.accent,
    '--b-acc-ink': t.accentInk,
    '--b-soft': t.soft
  } as CSSProperties;
}

/** Ozio yazısı (loqo) – rəngi mətndən götürür; Ozio həmişə öz çəhrayı rəngindədir */
export function OzioMark({ light = false, className = '' }: { light?: boolean; className?: string }) {
  return <span role="img" aria-label="Ozio" className={`rf-ozio-mark${light ? ' is-light' : ''} ${className}`.trim()} />;
}

export const Spinner = ({ size = 18 }: { size?: number }) => <Ic name="loader-circle" size={size} className="rf-spin" />;

/** IndexedDB-dəki faylın blob: ünvanı (yüklənənə qədər null) */
export function useFile(key: string | undefined): string | null {
  const [state, setState] = useState<{ key: string; url: string | null } | null>(null);
  useEffect(() => {
    if (!key) return;
    let on = true;
    fileUrl(key).then((url) => { if (on) setState({ key, url }); }, () => {});
    return () => { on = false; };
  }, [key]);
  return key && state?.key === key ? state.url : null;
}

/** Məhsul şəkli; şəkli yoxdursa – kateqoriya ikonu və marka adı */
export function ProductImage({ product, compact = false, className = '' }: { product: FlyerProduct; compact?: boolean; className?: string }) {
  const src = useFile(product.imageKey) ?? product.image;
  if (src) return <img src={src} alt="" className={`rf-pimg ${className}`.trim()} loading="lazy" />;
  const cat = categoryOf(product.name);
  const word = brandWord(product.name);
  return (
    <div className={`rf-pimg rf-pimg--ph ${className}`.trim()} style={{ '--tint': cat.tint } as CSSProperties}>
      <span className={`rf-pimg__ico${compact ? ' is-compact' : ''}`}>
        <Ic name={cat.icon} size={compact ? 19 : 26} strokeWidth={1.8} />
      </span>
      {word && !compact && <span className="rf-pimg__word">{word.toLocaleUpperCase('en')}</span>}
    </div>
  );
}

/** QR kodu PNG data-URL kimi (async yaradılır, hazır olana qədər null) */
export function useQr(text: string | null, dark = '#111111', width = 512): string | null {
  const key = text ? `${text}|${dark}|${width}` : '';
  const [state, setState] = useState<{ key: string; url: string } | null>(null);
  useEffect(() => {
    if (!text) return;
    let on = true;
    qrDataUrl(text, dark, width).then((url) => { if (on) setState({ key, url }); }, () => {});
    return () => { on = false; };
  }, [text, dark, width, key]);
  return key && state?.key === key ? state.url : null;
}

type ToastKind = 'ok' | 'info' | 'err';
const TOAST_ICON: Record<ToastKind, IconName> = { ok: 'circle-check', info: 'info', err: 'circle-x' };

/** Ekranın aşağısında qısa bildiriş */
export function useFlyerToast() {
  const [toast, setToast] = useState<{ id: number; text: string; kind: ToastKind } | null>(null);
  const show = useCallback((text: string, kind: ToastKind = 'ok') => {
    const id = Date.now();
    setToast({ id, text, kind });
    setTimeout(() => setToast((t) => (t?.id === id ? null : t)), 3200);
  }, []);
  const node = (
    <div className="rf-toast-wrap" role="status" aria-live="polite">
      {toast && (
        <div key={toast.id} className={`rf-toast rf-anim-pop is-${toast.kind}`}>
          <Ic name={TOAST_ICON[toast.kind]} size={18} />
          {toast.text}
        </div>
      )}
    </div>
  );
  return { show, node };
}
export type ShowToast = ReturnType<typeof useFlyerToast>['show'];

const subscribeViewport = (cb: () => void) => {
  const v = window.visualViewport;
  if (!v) return () => {};
  v.addEventListener('resize', cb);
  v.addEventListener('scroll', cb);
  return () => {
    v.removeEventListener('resize', cb);
    v.removeEventListener('scroll', cb);
  };
};
const viewportSnapshot = () => {
  const v = window.visualViewport;
  return v ? `${v.height}|${v.offsetTop}` : '';
};

/** Klaviatura açılanda (mobil) pəncərə görünən hissəyə sığsın */
function useVisualViewport() {
  const s = useSyncExternalStore(subscribeViewport, viewportSnapshot, () => '');
  if (!s) return null;
  const [h, top] = s.split('|').map(Number);
  return { h, top };
}

/** Arxa fonu bağlayan (Esc) və səhifə sürüşməsini dayandıran effekt */
export function useModalLock(onClose: () => void) {
  const close = useRef(onClose);
  useEffect(() => { close.current = onClose; });
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close.current(); };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, []);
}

interface SheetProps {
  onClose: () => void;
  title?: ReactNode;
  /** mobildə tam ekran */
  full?: boolean;
  wide?: boolean;
  children: ReactNode;
}

/**
 * Aşağıdan açılan pəncərə (masaüstündə ortada kart). Yalnız açıq olanda render olunur –
 * bağlananda içindəki vəziyyət (forma, addım) sıfırlanır.
 */
export function Sheet({ onClose, title, full = false, wide = false, children }: SheetProps) {
  const vp = useVisualViewport();
  const body = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const titleId = useId();
  useModalLock(onClose);

  useEffect(() => {
    panel.current?.focus({ preventScroll: true });
    const el = body.current;
    if (!el) return;
    // mobil klaviatura açılanda yazılan sahə görünsün
    const onFocus = (e: FocusEvent) => {
      const t = e.target as HTMLElement;
      if (t.matches('input, textarea')) setTimeout(() => t.scrollIntoView({ block: 'center', behavior: 'smooth' }), 300);
    };
    el.addEventListener('focusin', onFocus);
    return () => el.removeEventListener('focusin', onFocus);
  }, []);

  return (
    <div className="rf-modal" style={vp ? { height: vp.h, top: vp.top } : undefined}>
      <div className="rf-modal__backdrop rf-anim-fade" onClick={onClose} />
      <div
        ref={panel}
        className={`rf-sheet rf-anim-sheet${full ? ' is-full' : ''}${wide ? ' is-wide' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title !== undefined ? titleId : undefined}
        tabIndex={-1}
      >
        {title !== undefined && (
          <div className="rf-sheet__head">
            <div className="rf-sheet__title" id={titleId}>{title}</div>
            <button type="button" onClick={onClose} className="rf-sheet__close" aria-label="Bağla">
              <Ic name="x" size={18} />
            </button>
          </div>
        )}
        <div ref={body} className="rf-sheet__body">{children}</div>
      </div>
    </div>
  );
}

/** Başlıqdakı bulanıq rəngli işıqlar */
export function Deco({ brand }: { brand: FlyerBrand }) {
  const d = brand.theme.deco;
  const c = d.length >= 3 ? d : [...d, ...d, ...d];
  return (
    <div className="rf-deco" aria-hidden="true">
      <i style={{ background: c[0] }} />
      <i style={{ background: c[1] }} />
      <i style={{ background: c[2] }} />
    </div>
  );
}

/** Maskot: gövdə yavaş "nəfəs alır", sikkələr fırlanır, faiz işarələri yellənir */
export function HeroArt({ brand, className = '' }: { brand: FlyerBrand; className?: string }) {
  const art = brand.hero;
  const dir = heroDir(brand);
  return (
    <div aria-hidden="true" className={`rf-hero-art ${className}`.trim()} style={{ aspectRatio: `${art.w} / ${art.h}` }}>
      <div className="rf-hero-art__in">
        <img src={`${dir}body.webp`} alt="" className="rf-hero-art__body" />
        {art.sprites.map((s, i) => (
          <img
            key={s.src}
            src={dir + s.src}
            alt=""
            className={s.kind === 'coin' ? 'rf-hero-coin' : 'rf-hero-pct'}
            style={{
              left: `${s.x}%`,
              top: `${s.y}%`,
              width: `${s.w}%`,
              animationDuration: `${s.kind === 'coin' ? 3.2 + (i % 3) * 0.55 : 4.2 + (i % 2) * 0.8}s`,
              animationDelay: `${-i * 0.65}s`
            }}
          />
        ))}
      </div>
    </div>
  );
}
