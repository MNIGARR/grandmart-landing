'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useShop } from '@/components/providers/ShopProvider';
import { useToast } from '@/components/providers/ToastProvider';
import { useUI } from '@/components/providers/UIProvider';
import { Logo } from '@/components/ui/Logo';
import { TEXT } from '@/data/text';
import { MegaMenu } from './MegaMenu';
import { NavLinks } from './NavLinks';
import { SearchBox } from './SearchBox';
import { ThemeToggle } from './ThemeToggle';

const delay = (s: number) => ({ '--intro-delay': `${s}s` }) as CSSProperties;

export function Header() {
  const headerRef = useRef<HTMLElement>(null);
  const menuBtnRef = useRef<HTMLButtonElement>(null);
  const megaBtnRef = useRef<HTMLButtonElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [megaOpen, setMegaOpen] = useState(false);
  const { cart, favIds } = useShop();
  const { openCart } = useUI();
  const router = useRouter();
  const toast = useToast();
  const pathname = usePathname();

  // səhifə dəyişəndə açıq menyular avtomatik bağlanır
  const [menuPath, setMenuPath] = useState(pathname);
  if (menuPath !== pathname) {
    setMenuPath(pathname);
    setMenuOpen(false);
    setMegaOpen(false);
  }

  // Başlığın hündürlüyü CSS dəyişəni kimi: sticky elementlər (rəf paneli, 3D mağaza) ondan istifadə edir
  useEffect(() => {
    const el = headerRef.current;
    if (!el) return;
    const set = () => document.documentElement.style.setProperty('--header-h', `${el.offsetHeight}px`);
    const ro = new ResizeObserver(set);
    ro.observe(el);
    set();
    return () => ro.disconnect();
  }, []);

  // Esc: əvvəl mega menyunu, sonra mobil menyunu bağlayır
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (megaOpen) { setMegaOpen(false); megaBtnRef.current?.focus(); }
      else if (menuOpen) { setMenuOpen(false); menuBtnRef.current?.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [megaOpen, menuOpen]);

  const onFav = () => {
    if (!favIds.size) toast(TEXT.toast.noFav, 'info', '♡');
    else router.push('/sevimliler');
  };

  return (
    <header className="site-header" id="siteHeader" ref={headerRef}>
      <div className="container header__row">
        <Link className="brand" href="/" aria-label={TEXT.ui.homeLabel}>
          <Logo />
        </Link>

        <SearchBox style={delay(1.3)} />

        <div className="tools intro-fade" style={delay(1.4)}>
          <button className="icon-btn" type="button" onClick={onFav} aria-label={TEXT.ui.favLabel(favIds.size)}>
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.8 4.5c2.1 0 3.6 1.1 4.4 2.5.8-1.4 2.3-2.5 4.4-2.5 3.8 0 5.9 3.9 4.4 7.3C19.5 16.4 12 21 12 21z" />
            </svg>
            <span className="tool__label">Sevimlilər</span>
            <span className="count-pill" data-zero={favIds.size === 0}>{favIds.size}</span>
          </button>
          <button className="icon-btn" type="button" onClick={openCart} aria-label={TEXT.ui.cartLabel(cart.length)}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M2 3h3l2.4 11.2a2 2 0 0 0 2 1.6h8.2a2 2 0 0 0 2-1.5L21 7H6.2" /><circle cx="9.5" cy="20" r="1.5" /><circle cx="17.5" cy="20" r="1.5" />
            </svg>
            <span className="tool__label">Səbət</span>
            <span className="count-pill" data-zero={cart.length === 0}>{cart.length}</span>
          </button>
          <ThemeToggle />
          <button
            ref={menuBtnRef}
            className="icon-btn menu-btn"
            type="button"
            aria-expanded={menuOpen}
            aria-controls="mainNav"
            aria-label={menuOpen ? TEXT.ui.menuClose : TEXT.ui.menuOpen}
            onClick={() => setMenuOpen((v) => !v)}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
          </button>
        </div>
      </div>

      <nav className={`container header__nav intro-fade${menuOpen ? ' is-open' : ''}`} id="mainNav" style={delay(1.35)} aria-label={TEXT.ui.navLabel}>
        <NavLinks onNavigate={() => setMenuOpen(false)} />
        <button
          ref={megaBtnRef}
          className="btn btn--primary mega-btn"
          type="button"
          aria-expanded={megaOpen}
          aria-controls="megaMenu"
          onClick={() => { setMenuOpen(false); setMegaOpen((v) => !v); }}
        >
          <svg className="i-open" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="3.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="3.5" width="7" height="7" rx="1.5" />
            <rect x="3.5" y="13.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="13.5" width="7" height="7" rx="1.5" />
          </svg>
          <svg className="i-close" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
          <span>{TEXT.mega.button}</span>
        </button>
        <Link className="partner-btn" href="/partnyor" aria-current={pathname === '/partnyor' ? 'page' : undefined} onClick={() => setMenuOpen(false)}>
          {TEXT.partner.button}
        </Link>
      </nav>

      <MegaMenu open={megaOpen} onClose={() => setMegaOpen(false)} buttonRef={megaBtnRef} />
    </header>
  );
}
