'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { TEXT } from '@/data/text';
import { navUrl } from '@/lib/nav';

/** Əsas menyu: ana səhifədə hazırda görünən bölmə vurğulanır */
export function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    if (pathname !== '/') return;
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => { if (e.isIntersecting) setActive(`#${e.target.id}`); }),
      { rootMargin: '-45% 0px -50% 0px' }
    );
    TEXT.nav.filter((n) => n.href.startsWith('#')).forEach((n) => {
      const el = document.querySelector(n.href);
      if (el) io.observe(el);
    });
    return () => io.disconnect();
  }, [pathname]);

  return (
    <ul className="nav__links">
      {TEXT.nav.map((n) => (
        <li key={n.href}>
          <Link href={navUrl(n.href)} aria-current={pathname === n.href || pathname.startsWith(`${n.href}/`) || (pathname === '/' && active === n.href) ? 'true' : undefined} onClick={onNavigate}>
            {n.label}
          </Link>
        </li>
      ))}
    </ul>
  );
}
