import { HOME } from '@/lib/nav';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PartnerGrid } from '@/components/partner/PartnerGrid';
import { TEXT } from '@/data/text';

const P = TEXT.partner;

export const metadata: Metadata = { title: P.title, description: P.lead };

export default function PartnerPage() {
  return (
    <div className="partner">
      <div className="container">
        <nav aria-label={TEXT.listing.crumbsLabel}>
          <ol className="crumbs">
            <li><Link href={HOME}>{TEXT.listing.home}</Link></li>
            <li><span aria-current="page">{P.crumb}</span></li>
          </ol>
        </nav>
        <header className="partner__head">
          <h1>{P.title}</h1>
          <p>{P.lead}</p>
        </header>
        <PartnerGrid />
      </div>
    </div>
  );
}
