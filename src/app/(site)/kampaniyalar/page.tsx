import { HOME } from '@/lib/nav';
import type { Metadata } from 'next';
import Link from 'next/link';
import { CampaignList } from '@/components/home/Campaigns';
import { TEXT } from '@/data/text';

const D = TEXT.deals;

export const metadata: Metadata = { title: D.title, description: D.lead };

export default function CampaignsPage() {
  return (
    <div className="news">
      <div className="container">
        <nav aria-label={TEXT.listing.crumbsLabel}>
          <ol className="crumbs">
            <li><Link href={HOME}>{TEXT.listing.home}</Link></li>
            <li><span aria-current="page">{D.title}</span></li>
          </ol>
        </nav>
        <header className="news__head">
          <h1>{D.title}</h1>
          <p>{D.lead}</p>
        </header>
        <CampaignList />
      </div>
    </div>
  );
}
