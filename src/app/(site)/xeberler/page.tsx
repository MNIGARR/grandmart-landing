import { HOME } from '@/lib/nav';
import type { Metadata } from 'next';
import Link from 'next/link';
import { NewsCard } from '@/components/news/NewsCard';
import { NEWS } from '@/data/news';
import { TEXT } from '@/data/text';

const N = TEXT.news;

export const metadata: Metadata = { title: N.title, description: N.lead };

export default function NewsPage() {
  return (
    <div className="news">
      <div className="container">
        <nav aria-label={TEXT.listing.crumbsLabel}>
          <ol className="crumbs">
            <li><Link href={HOME}>{TEXT.listing.home}</Link></li>
            <li><span aria-current="page">{N.title}</span></li>
          </ol>
        </nav>
        <header className="news__head">
          <h1>{N.title}</h1>
          <p>{N.lead}</p>
        </header>
        <ul className="news__grid">
          {NEWS.map((item) => (
            <li key={item.id}><NewsCard item={item} /></li>
          ))}
        </ul>
      </div>
    </div>
  );
}
