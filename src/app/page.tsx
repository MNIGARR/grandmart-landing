import type { Metadata } from 'next';
import type { CSSProperties } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { PORTAL_BRANDS } from '@/data/brands';

export const metadata: Metadata = {
  title: { absolute: 'Grandmart MMC — Megastore, Bolmart, Grandmart, Novas Home, Ozio' },
  description: 'Grandmart MMC brendləri: Megastore, Bolmart, Grandmart, Novas Home və Ozio – istədiyiniz brendin saytına keçin.'
};

/** Hər brendin rəngi kök elementdə dəyişən kimi yazılır: kartın üzərinə gələndə səhifənin fonu həmin rəngə keçir (portal.css) */
/** Grandmart loqosunun yarpaqları ayrıca qatlardır (arxadan önə): ilk açılışda bir-bir gəlib yerinə oturur. Birləşməsi loqonun eynisidir */
const LEAVES = ['1-green', '2-orange', '3-pink', '4-teal'];

const BRAND_VARS = Object.fromEntries(PORTAL_BRANDS.map((b) => [`--bc-${b.id}`, b.color])) as CSSProperties;

/**
 * Grandmart MMC-nin giriş səhifəsi: yuxarıda şirkət, ortada brendlər, aşağıda hüquq xətti.
 * Brendlər bir-birinin ardınca (PORTAL_BRANDS sırası ilə) görünür. Kartlar keçiddir: Megastore bu saytın ana səhifəsini,
 * qalanları öz saytlarını yeni vərəqdə açır. Kartın quruluşu eynidir: yuxarıda brend rəngində loqo səhnəsi,
 * aşağıda təsvir, ad, ünvan və keçid düyməsi (loqo faylı yoxdursa səhnədə baş hərf göstərilir).
 */
export default function PortalPage() {
  return (
    <div className="portal" style={BRAND_VARS}>
      {/* arxa fon: nöqtəli tor və yumşaq işıq; kartın üzərinə gələndə işıq həmin brendin rənginə keçir */}
      <div className="portal__bg" aria-hidden="true" />

      <header className="portal__top">
        <span className="portal__company">
          {/* yarpaqlar şəkildir, yazı isə şriftlə yazılır ki, hər iki temada aydın oxunsun */}
          <span className="portal__mark" aria-hidden="true">
            {LEAVES.map((l, i) => <Image key={l} src={`/brand/grandmart-mark/${l}.png`} width={203} height={196} alt="" priority style={{ '--i': i } as CSSProperties} />)}
          </span>
          <span className="portal__wordmark">Grandmart <span>MMC</span></span>
        </span>
      </header>

      <main className="portal__main" id="main">
        <div className="portal__head">
          <p className="portal__eyebrow">Xoş gəlmisiniz</p>
          <h1 className="portal__title">Hansı <span>brendə</span> keçmək istəyirsiniz?</h1>
          <p className="portal__lead">Brendlərimizdən birini seçin və birbaşa saytına keçin.</p>
        </div>

        <ul className="portal__list">
          {PORTAL_BRANDS.map((b, i) => {
            const external = b.href.startsWith('http');
            const body = (
              <>
                <span className="portal__stage" data-mark={b.name[0]}>
                  <span className="portal__plate">
                    {b.logo
                      ? <Image src={b.logo.src} width={b.logo.w} height={b.logo.h} alt="" priority />
                      : <span className="portal__mono" aria-hidden="true">{b.name[0]}</span>}
                  </span>
                </span>
                <span className="portal__body">
                  <span className="portal__kind">{b.kind}</span>
                  <span className="portal__name">{b.name}</span>
                  <span className="portal__site">{b.site}</span>
                  <span className="portal__go">
                    {external ? 'Sayta keç' : 'Daxil ol'}
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      {external ? <path d="M14 5h5v5M19 5l-8 8M18 14v4a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h4" /> : <path d="M5 12h14M13 6l6 6-6 6" />}
                    </svg>
                  </span>
                </span>
              </>
            );
            const props = {
              className: `portal__card portal__card--${b.id} portal__card--${b.plate}`,
              style: { '--bc': b.color, '--bi': b.ink } as CSSProperties,
              'aria-label': external ? `${b.name} – ${b.kind}, ${b.site} (yeni vərəqdə açılır)` : `${b.name} – ${b.kind}`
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

      <footer className="portal__foot">
        <p>© {new Date().getFullYear()} Grandmart MMC. Bütün hüquqlar qorunur.</p>
      </footer>
    </div>
  );
}
