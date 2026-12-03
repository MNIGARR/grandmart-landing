import { notFound } from 'next/navigation';
import { ListingView } from '@/components/listing/ListingView';
import { categoryMetadata, categoryParams, resolveCategory } from '@/lib/category-route';

type Params = Promise<{ cat: string }>;

/** Bütün kateqoriya səhifələri build zamanı hazırlanır */
export const dynamicParams = false;
export const generateStaticParams = categoryParams;

export async function generateMetadata({ params }: { params: Params }) {
  const { cat } = await params;
  return categoryMetadata(resolveCategory(cat));
}

export default async function CategoryPage({ params }: { params: Params }) {
  const { cat } = await params;
  const r = resolveCategory(cat);
  if (!r) notFound();
  // key: kateqoriya dəyişəndə süzgəclər sıfırlanır
  return <ListingView key={`${r.cat}/${r.sub ?? ""}`} cat={r.cat} sub={r.sub} />;
}
