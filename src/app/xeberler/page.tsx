import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { NEWS, newsDate } from '@/data/news';
import { TEXT } from '@/data/text';

const N = TEXT.news;

export const metadata: Metadata = { title: N.title, description: N.lead };

export default function NewsPage() {
  return (
    <div className="news">
      <div className="container">
        <nav aria-label={TEXT.listing.crumbsLabel}>
          <ol className="crumbs">
            <li><Link href="/">{TEXT.listing.home}</Link></li>
            <li><span aria-current="page">{N.title}</span></li>
          </ol>
        </nav>
        <header className="news__head">
          <h1>{N.title}</h1>
          <p>{N.lead}</p>
        </header>
        <ul className="news__grid">
          {NEWS.map((item) => (
            <li key={item.id}>
              <Link href={`/xeberler/${item.id}`} className="news__card">
                <Image src={item.image} alt="" width={640} height={400} sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" />
                <span className="news__body">
                  <span className="news__meta">
                    <span className="news__tag">{item.tag}</span>
                    <time dateTime={item.iso}>{newsDate(item.iso)}</time>
                  </span>
                  <h2>{item.title}</h2>
                  <span className="news__text">{item.text}</span>
                  <b>{N.more} <i aria-hidden="true">→</i></b>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
