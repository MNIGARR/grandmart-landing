import { HOME } from '@/lib/nav';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ProductDetail } from '@/components/shop/ProductDetail';
import { CATEGORY_BY_ID } from '@/data/categories';
import { PRODUCT_BY_ID, PRODUCTS } from '@/data/products';
import { TEXT } from '@/data/text';
import { categoryHref, pathTo } from '@/lib/catalog';
import { money } from '@/lib/format';

type Params = Promise<{ id: string }>;

/** Bütün məhsul səhifələri build zamanı hazırlanır */
export const dynamicParams = false;
export const generateStaticParams = () => PRODUCTS.map(({ id }) => ({ id }));

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const p = PRODUCT_BY_ID[(await params).id];
  if (!p) return {};
  const description = `${p.name}, ${p.size} – ${money(p.price)}`;
  return { title: p.name, description, openGraph: { title: p.name, description, images: [p.img] } };
}

export default async function ProductPage({ params }: { params: Params }) {
  const p = PRODUCT_BY_ID[(await params).id];
  if (!p) notFound();
  const cat = CATEGORY_BY_ID[p.cat];
  const trail = pathTo(p.cat, p.sub);
  const related = PRODUCTS.filter((x) => x.cat === p.cat && x.id !== p.id).slice(0, 4);

  return (
    <div className="container pdp">
      <nav aria-label={TEXT.listing.crumbsLabel}>
        <ol className="crumbs">
          <li><Link href={HOME}>{TEXT.listing.home}</Link></li>
          <li><Link href={categoryHref(cat.id)}>{cat.name}</Link></li>
          {trail.map((t) => <li key={t.slug}><Link href={categoryHref(cat.id, t.slug)}>{t.name}</Link></li>)}
          <li><span aria-current="page">{p.name}</span></li>
        </ol>
      </nav>
      <ProductDetail
        product={p}
        subHref={categoryHref(cat.id, trail[trail.length - 1]?.slug)}
        related={related}
      />
    </div>
  );
}
