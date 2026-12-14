import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { NEWS, newsDate } from '@/data/news';
import { TEXT } from '@/data/text';

type Params = Promise<{ id: string }>;

const find = (id: string) => NEWS.find((n) => n.id === id);

export const dynamicParams = false;
export const generateStaticParams = () => NEWS.map(({ id }) => ({ id }));

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const item = find((await params).id);
  return item ? { title: item.title, description: item.text, openGraph: { title: item.title, description: item.text, type: 'article', publishedTime: item.iso } } : {};
}

export default async function NewsItemPage({ params }: { params: Params }) {
  const item = find((await params).id);
  if (!item) notFound();
  return (
    <div className="news">
      <div className="container">
        <nav aria-label={TEXT.listing.crumbsLabel}>
          <ol className="crumbs">
            <li><Link href="/">{TEXT.listing.home}</Link></li>
            <li><Link href="/xeberler">{TEXT.news.title}</Link></li>
            <li><span aria-current="page">{item.title}</span></li>
          </ol>
        </nav>
        <article className="article">
          <span className="news__meta">
            <span className="news__tag">{item.tag}</span>
            <time dateTime={item.iso}>{newsDate(item.iso)}</time>
          </span>
          <h1>{item.title}</h1>
          <Image src={item.image} alt={item.alt} width={960} height={600} sizes="(min-width: 800px) 760px, 100vw" priority />
          <p className="article__lead">{item.text}</p>
          {item.body.map((p) => <p key={p}>{p}</p>)}
          <div className="article__actions">
            {item.link && (item.link.external
              ? <a className="btn btn--primary" href={item.link.href} target="_blank" rel="noopener noreferrer">{item.link.label} <span aria-hidden="true">→</span></a>
              : <Link className="btn btn--primary" href={item.link.href}>{item.link.label} <span aria-hidden="true">→</span></Link>)}
            <Link className="btn btn--ghost" href="/xeberler"><span aria-hidden="true">←</span> {TEXT.news.back}</Link>
          </div>
        </article>
      </div>
    </div>
  );
}
