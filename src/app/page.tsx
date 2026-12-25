import type { Metadata } from 'next';
import type { CSSProperties } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { PORTAL_BRANDS } from '@/data/brands';

export const metadata: Metadata = {
  title: { absolute: 'Brendlərimiz — Megastore, Bolmart, Grandmart, Novashome, Ozio' },
  description: 'Megastore, Bolmart, Grandmart, Novashome və Ozio – istədiyiniz brendin saytına keçin.'
};

/**
 * Qarşılama səhifəsi: sayt açılanda brendlər bir-birinin ardınca (PORTAL_BRANDS sırası ilə) görünür.
 * Kartlar keçiddir: Megastore bu saytın ana səhifəsini, qalanları öz saytlarını yeni vərəqdə açır.
 * Hər kartın quruluşu eynidir: loqo lövhəsi (loqo faylı yoxdursa – baş hərf), ad, ünvan və keçid düyməsi.
 */
export default function PortalPage() {
  return (
    <main className="portal" id="main">
      {/* arxa fon: brend rənglərində yavaş üzən işıqlar və nöqtəli tor */}
      <div className="portal__bg" aria-hidden="true"><i /><i /><i /></div>

      <header className="portal__head">
        <p className="portal__eyebrow">Xoş gəlmisiniz</p>
        <h1 className="portal__title">Hansı <span>brendə</span> keçmək istəyirsiniz?</h1>
        <p className="portal__lead">Beş brend, bir ünvan – seçin və birbaşa saytına keçin.</p>
      </header>

      <ul className="portal__list">
        {PORTAL_BRANDS.map((b, i) => {
          const external = b.href.startsWith('http');
          const body = (
            <>
              <span className="portal__plate">
                {b.logo
                  ? <Image src={b.logo.src} width={b.logo.w} height={b.logo.h} alt="" priority />
                  : <span className="portal__mono" aria-hidden="true">{b.name[0]}</span>}
              </span>
              <span className="portal__name">{b.name}<small>{b.site}</small></span>
              <span className="portal__go">
                {external ? 'Sayta keç' : 'Daxil ol'}
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  {external ? <path d="M14 5h5v5M19 5l-8 8M18 14v4a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h4" /> : <path d="M5 12h14M13 6l6 6-6 6" />}
                </svg>
              </span>
            </>
          );
          const props = {
            className: `portal__card portal__card--${b.id} portal__card--${b.plate}`,
            style: { '--bc': b.color, '--bi': b.ink } as CSSProperties,
            // kartın küncündəki iri, solğun baş hərf (portal.css: ::after)
            'data-mark': b.name[0],
            'aria-label': external ? `${b.name} – ${b.site} (yeni vərəqdə açılır)` : b.name
          };
          return (
            <li key={b.id} style={{ '--i': i } as CSSProperties}>
              {external
                ? <a href={b.href} target="_blank" rel="noopener noreferrer" {...props}>{body}</a>
                : <Link href={b.href} {...props}>{body}</Link>}
            </li>
          );
        })}
      </ul>
    </main>
  );
}
