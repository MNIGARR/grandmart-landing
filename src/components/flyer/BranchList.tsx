/* eslint-disable @next/next/no-img-element -- şəkillər kiçik webp/png-dir və ya data:/blob: ünvanıdır, optimizasiya lazım deyil */
'use client';

import Link from 'next/link';
import { FLYER_BRANDS } from '@/data/flyer';
import { activeCampaign, useFlyerState } from '@/lib/flyer/store';
import { BranchQr } from './BranchQr';

const Arrow = () => (
  <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M7 7h10v10" />
    <path d="M7 17 17 7" />
  </svg>
);

/** Brendlər üzrə filiallar: QR kod və aktiv kampaniya (admin panelindəki dəyişikliklərlə) */
export function BranchList() {
  const s = useFlyerState();
  return (
    <div className="rf-list__grid">
      {FLYER_BRANDS.map((b) => {
        const branches = s.branches.filter((br) => br.brandId === b.id);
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
                      <span>{br.city} · {activeCampaign(br.id, s) ? <em>aktiv kampaniya</em> : 'kampaniya yoxdur'}</span>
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
  );
}
