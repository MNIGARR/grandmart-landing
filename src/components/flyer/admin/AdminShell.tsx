/* eslint-disable @next/next/no-img-element -- şəkillər kiçik webp/png-dir və ya data:/blob: ünvanıdır, optimizasiya lazım deyil */
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { FLYER_BRANDS } from '@/data/flyer';
import { useClientValue } from '@/hooks/useClientValue';
import { Ic, type IconName } from '../icons';

const BASE = '/jurnal/admin';
const NAV: readonly { href: string; label: string; icon: IconName }[] = [
  { href: BASE, label: 'Statistika', icon: 'chart-column' },
  { href: `${BASE}/kampaniyalar`, label: 'Kampaniyalar', icon: 'megaphone' },
  { href: `${BASE}/filiallar`, label: 'Filiallar və QR', icon: 'qr-code' },
  { href: `${BASE}/gizli`, label: 'Gizli məhsul', icon: 'gift' },
  { href: `${BASE}/referallar`, label: 'Ozio xallar', icon: 'coins' },
  { href: `${BASE}/reyler`, label: 'Rəylər', icon: 'star' },
  { href: `${BASE}/ayarlar`, label: 'Ayarlar', icon: 'settings' }
];

/** Panelin çərçivəsi: yan menyu + məzmun (məlumat brauzerdədir, ona görə məzmun yalnız brauzerdə qurulur) */
export function AdminShell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const mounted = useClientValue(() => true, false);
  const isActive = (href: string) => (href === BASE ? path === BASE : path.startsWith(href));
  return (
    <div className="rf ra">
      <aside className="ra-side">
        <div className="ra-side__top">
          <Link href="/jurnal" className="ra-side__logos" aria-label="Müştəri səhifələri">
            {FLYER_BRANDS.map((b) => <img key={b.id} src={b.logo} alt="" />)}
          </Link>
          <div>
            <div className="ra-side__title">Rəqəmsal Flayer</div>
            <div className="ra-side__sub">Marketinq paneli</div>
          </div>
        </div>
        <nav className="ra-nav" aria-label="Panel">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className={isActive(n.href) ? 'is-active' : undefined} aria-current={isActive(n.href) ? 'page' : undefined}>
              <Ic name={n.icon} size={17} /> {n.label}
            </Link>
          ))}
        </nav>
        <Link href="/jurnal" className="ra-side__out"><Ic name="external-link" size={14} /> Müştəri səhifələri</Link>
      </aside>
      <main className="ra-main" id="main">{mounted ? children : <div className="ra-loading">Yüklənir…</div>}</main>
    </div>
  );
}

export function PageHead({ title, sub, children }: { title: string; sub?: string; children?: ReactNode }) {
  return (
    <div className="ra-head">
      <div>
        <h1>{title}</h1>
        {sub && <p>{sub}</p>}
      </div>
      {children && <div className="ra-head__actions">{children}</div>}
    </div>
  );
}

export function Card({ className = '', children }: { className?: string; children: ReactNode }) {
  return <div className={`ra-card ${className}`.trim()}>{children}</div>;
}

export function CardHead({ title, sub, children }: { title: string; sub?: string; children?: ReactNode }) {
  return (
    <div className="ra-card__head">
      <div>
        <div className="ra-b">{title}</div>
        {sub && <div className="ra-card__sub">{sub}</div>}
      </div>
      {children}
    </div>
  );
}

export function Field({ label, hint, children }: { label: ReactNode; hint?: string; children: ReactNode }) {
  return (
    <label className="ra-field">
      <span className="ra-field__label">{label}</span>
      {children}
      {hint && <span className="ra-field__hint">{hint}</span>}
    </label>
  );
}

export function SearchBox({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <label className="ra-search">
      <Ic name="search" size={16} className="rf-muted" />
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} />
    </label>
  );
}
