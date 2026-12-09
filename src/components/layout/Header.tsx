'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from 'react';
import { useShop } from '@/components/providers/ShopProvider';
import { useUI } from '@/components/providers/UIProvider';
import { Logo } from '@/components/ui/Logo';
import { Select } from '@/components/ui/Select';
import { TEXT } from '@/data/text';
import { getIntro, getIntroServer, INTRO_TABS, playIntro, subscribeIntro, type IntroVersion } from '@/lib/intro';
import { MegaMenu } from './MegaMenu';
import { navTarget, navUrl } from '@/lib/nav';
import { GAME, NavLinks } from './NavLinks';
import { ThemeToggle } from './ThemeToggle';

const delay = (s: number) => ({ '--intro-delay': `${s}s` }) as CSSProperties;

export function Header() {
  const headerRef = useRef<HTMLElement>(null);
  const menuBtnRef = useRef<HTMLButtonElement>(null);
  const megaBtnRef = useRef<HTMLButtonElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [megaOpen, setMegaOpen] = useState(false);
  const { cart } = useShop();
  const { openCart } = useUI();
  const pathname = usePathname();
  const router = useRouter();
  // müvəqqəti: giriş videosunun versiyalarına baxmaq üçün siyahı (eyni versiyanı seçmək onu yenidən oynadır)
  const introVersion = useSyncExternalStore(subscribeIntro, getIntro, getIntroServer).version;
  const switchIntro = (v: string) => {
    setMenuOpen(false);
    setMegaOpen(false);
    playIntro(v as IntroVersion);
    if (pathname !== '/') router.push('/');
  };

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

  return (
    <header className="site-header" id="siteHeader" ref={headerRef}>
      <div className="container header__row">
        <Link className="brand" href="/" aria-label={TEXT.ui.homeLabel}>
          <Logo />
        </Link>

        <nav className={`header__nav intro-fade${menuOpen ? ' is-open' : ''}`} id="mainNav" style={delay(1.35)} aria-label={TEXT.ui.navLabel}>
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
          <Link className="btn btn--primary game-btn" href={navUrl(GAME.href)} {...navTarget(GAME.href)} onClick={() => setMenuOpen(false)}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M7.5 7h9a5 5 0 0 1 4.8 6.4l-1 3.4a2.4 2.4 0 0 1-4.1.9L14 15.5h-4l-2.2 2.2a2.4 2.4 0 0 1-4.1-.9l-1-3.4A5 5 0 0 1 7.5 7z" /><path d="M8 10v3M6.5 11.5h3" /><circle cx="16" cy="11" r=".6" fill="currentColor" /><circle cx="17.5" cy="12.8" r=".6" fill="currentColor" />
            </svg>
            <span>{GAME.label}</span>
          </Link>
          <Link className="partner-btn" href="/partnyor" aria-current={pathname === '/partnyor' ? 'page' : undefined} onClick={() => setMenuOpen(false)}>
            {TEXT.partner.button}
          </Link>
        </nav>

        <div className="tools intro-fade" style={delay(1.4)}>
          <button className="icon-btn" type="button" onClick={openCart} aria-label={TEXT.ui.cartLabel(cart.length)}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M2 3h3l2.4 11.2a2 2 0 0 0 2 1.6h8.2a2 2 0 0 0 2-1.5L21 7H6.2" /><circle cx="9.5" cy="20" r="1.5" /><circle cx="17.5" cy="20" r="1.5" />
            </svg>
            <span className="tool__label">Səbət</span>
            <span className="count-pill" data-zero={cart.length === 0}>{cart.length}</span>
          </button>
          <ThemeToggle />
          <Select
            className="intro-pick"
            value={introVersion}
            options={INTRO_TABS.map((t) => ({ value: t.id, label: t.label }))}
            onChange={switchIntro}
            aria-label="Giriş videosunun versiyası"
          />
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

      <MegaMenu open={megaOpen} onClose={() => setMegaOpen(false)} buttonRef={megaBtnRef} />
    </header>
  );
}
