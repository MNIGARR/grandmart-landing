/* eslint-disable @next/next/no-img-element -- şəkillər kiçik webp/png-dir və ya data:/blob: ünvanıdır, optimizasiya lazım deyil */
import type { Metadata } from 'next';
import Link from 'next/link';
import { BranchQr } from '@/components/flyer/BranchQr';
import { FLYER_BRANCHES, FLYER_BRANDS } from '@/data/flyer';
import { HOME } from '@/lib/nav';

export const metadata: Metadata = {
  title: { absolute: 'Rəqəmsal endirim jurnalı — filialınızı seçin' },
  description: 'Çap flayerinin yerinə: hər filialın endirimləri telefonda – səbət, kassa QR-ı, Ozio ilə xal və gizli məhsul oyunu.'
};

const Arrow = () => (
  <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M7 7h10v10" />
    <path d="M7 17 17 7" />
  </svg>
);

/** Bütün brendlərin filialları: hər filialın öz jurnalı və mağazada asılan QR kodu */
export default function JournalIndexPage() {
  return (
    <main className="rf rf-list" id="main">
      <div className="rf-list__in">
        <Link href={HOME} className="rf-list__back">← Megastore saytına qayıt</Link>
        <div className="rf-list__logos">
          {FLYER_BRANDS.map((b) => <img key={b.id} src={b.logo} alt={b.name} />)}
        </div>
        <h1>Rəqəmsal endirim jurnalı</h1>
        <p className="rf-list__lead">
          Çap flayerlərinin yerinə: hər filialın sabit QR kodu, brendə uyğun endirim səhifəsi, səbət, kassa QR-ı, Ozio ilə xal və gizli məhsul oyunu.
          Filialınızı seçin və ya mağazadakı QR kodu telefonla skan edin.
        </p>

        <div className="rf-list__grid">
          {FLYER_BRANDS.map((b) => {
            const branches = FLYER_BRANCHES.filter((br) => br.brandId === b.id);
            return (
              <section key={b.id} className="rf-list__brand" aria-labelledby={`brand-${b.id}`}>
                <div className="rf-list__head" style={{ background: b.theme.primary, color: b.theme.primaryInk }}>
                  <img src={b.logo} alt="" />
                  <div>
                    <h2 id={`brand-${b.id}`}>{b.name}</h2>
                    <div>{branches.length} filial</div>
                  </div>
                </div>
                <ul>
                  {branches.map((br) => (
                    <li key={br.id}>
                      <Link href={`/jurnal/${br.id}`}>
                        <BranchQr branchId={br.id} name={br.name} />
                        <span className="rf-list__txt">
                          <b>{br.name}</b>
                          <span>{br.city} · <em>aktiv kampaniya</em></span>
                        </span>
                        <Arrow />
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      </div>
    </main>
  );
}
