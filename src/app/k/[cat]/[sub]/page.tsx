import { notFound } from 'next/navigation';
import { ListingView } from '@/components/listing/ListingView';
import { categoryMetadata, resolveCategory, subCategoryParams } from '@/lib/category-route';

type Params = Promise<{ cat: string; sub: string }>;

/** Bütün alt kateqoriya səhifələri build zamanı hazırlanır */
export const dynamicParams = false;
export const generateStaticParams = subCategoryParams;

export async function generateMetadata({ params }: { params: Params }) {
  const { cat, sub } = await params;
  return categoryMetadata(resolveCategory(cat, sub));
}

export default async function SubCategoryPage({ params }: { params: Params }) {
  const { cat, sub } = await params;
  const r = resolveCategory(cat, sub);
  if (!r) notFound();
  // key: kateqoriya dəyişəndə süzgəclər sıfırlanır
  return <ListingView key={`${r.cat}/${r.sub ?? ""}`} cat={r.cat} sub={r.sub} />;
}
