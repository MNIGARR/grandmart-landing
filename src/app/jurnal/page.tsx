/* eslint-disable @next/next/no-img-element -- şəkillər kiçik webp/png-dir və ya data:/blob: ünvanıdır, optimizasiya lazım deyil */
import type { Metadata } from 'next';
import Link from 'next/link';
import { BranchList } from '@/components/flyer/BranchList';
import { FLYER_BRANDS } from '@/data/flyer';
import { HOME } from '@/lib/nav';

export const metadata: Metadata = {
  title: { absolute: 'Rəqəmsal endirim jurnalı — filialınızı seçin' },
  description: 'Çap flayerinin yerinə: hər filialın endirimləri telefonda – səbət, kassa QR-ı, Ozio ilə xal və gizli məhsul oyunu.'
};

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

        <BranchList />
      </div>
    </main>
  );
}
