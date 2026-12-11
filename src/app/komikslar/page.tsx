import type { Metadata } from 'next';
import Link from 'next/link';
import { ComicsShelf } from '@/components/comics/ComicsShelf';
import { COMICS_TEXT as C } from '@/data/comics';
import { TEXT } from '@/data/text';

export const metadata: Metadata = { title: C.title, description: C.lead };

export default function ComicsPage() {
  return (
    <div className="comics">
      <div className="container">
        <nav aria-label={TEXT.listing.crumbsLabel}>
          <ol className="crumbs">
            <li><Link href="/">{TEXT.listing.home}</Link></li>
            <li><span aria-current="page">{C.title}</span></li>
          </ol>
        </nav>
        <header className="comics__head">
          <h1>{C.title}</h1>
          <p>{C.lead}</p>
        </header>
        <ComicsShelf />
      </div>
    </div>
  );
}
