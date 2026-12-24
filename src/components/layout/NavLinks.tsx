'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { TEXT } from '@/data/text';
import { HOME, navTarget, navUrl } from '@/lib/nav';

/** Ozio başlıqda göstərilmir (altlıqdakı keçid qalır) */
const ITEMS = TEXT.nav.filter((n) => n.href !== '#loyalliq');
/** geniş ekranda Oyun sətirdə deyil, başlığın sağında ayrıca düymədir (Header.tsx); telefon menyusunda siyahıda qalır */
export const GAME = ITEMS.find((n) => n.href === '#virtual')!;

/**
 * Əsas menyu: ana səhifədə hazırda görünən bölmə vurğulanır. Sətrə sığmayan keçidlər
 * (ekran böyüdüləndə və ya yeni bölmələr əlavə olunanda) ox düyməsi ilə açılan siyahıya keçir.
 */
export function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const [active, setActive] = useState<string | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const [fit, setFit] = useState<number>(ITEMS.length);
  const [open, setOpen] = useState(false);

  // sətrə neçə keçid sığır
  useEffect(() => {
    const wrap = wrapRef.current, list = listRef.current;
    if (!wrap || !list) return;
    const measure = () => {
      const links = Array.from(list.children) as HTMLElement[];
      const right = (li: HTMLElement) => li.getBoundingClientRect().right - list.getBoundingClientRect().left;
      let n = links.filter((li) => right(li) <= wrap.clientWidth + 0.5).length;
      if (n < links.length) n = links.filter((li) => right(li) <= wrap.clientWidth - 46).length; // ox düyməsinə yer
      setFit(n);
      if (n === links.length) setOpen(false);
    };
    const ro = new ResizeObserver(measure);
    ro.observe(wrap);
    Array.from(list.children).forEach((li) => ro.observe(li)); // şrift yüklənəndə en dəyişir
    return () => ro.disconnect();
  }, []);

  // siyahı kənara klikləyəndə və Esc ilə bağlanır
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!wrapRef.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', away);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', away); document.removeEventListener('keydown', esc); };
  }, [open]);

  useEffect(() => {
    if (pathname !== HOME) return;
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => { if (e.isIntersecting) setActive(`#${e.target.id}`); }),
      { rootMargin: '-45% 0px -50% 0px' }
    );
    ITEMS.filter((n) => n.href.startsWith('#')).forEach((n) => {
      const el = document.querySelector(n.href);
      if (el) io.observe(el);
    });
    return () => io.disconnect();
  }, [pathname]);

  const link = (n: (typeof ITEMS)[number]) => (
    <Link
      href={navUrl(n.href)}
      {...navTarget(n.href)}
      aria-current={pathname === n.href || pathname.startsWith(`${n.href}/`) || (pathname === HOME && active === n.href) ? 'true' : undefined}
      onClick={() => { setOpen(false); onNavigate?.(); }}
    >
      {n.label}
    </Link>
  );

  return (
    <div className="nav__wrap" ref={wrapRef}>
      <ul className="nav__links" ref={listRef}>
        {ITEMS.map((n, i) => <li key={n.href} className={[n === GAME && 'nav__game', i >= fit && 'is-over'].filter(Boolean).join(' ') || undefined}>{link(n)}</li>)}
      </ul>
      {fit < ITEMS.length && (
        <>
          <button className="nav__more" type="button" aria-expanded={open} aria-controls="navMore" aria-label={TEXT.ui.navMore} onClick={() => setOpen((v) => !v)}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
          </button>
          <ul className="nav__more-list" id="navMore" hidden={!open}>
            {ITEMS.slice(fit).filter((n) => n !== GAME).map((n) => <li key={n.href}>{link(n)}</li>)}
          </ul>
        </>
      )}
    </div>
  );
}
