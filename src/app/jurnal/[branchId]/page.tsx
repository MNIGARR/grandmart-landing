import type { Metadata, Viewport } from 'next';
import { notFound } from 'next/navigation';
import { FlyerPage } from '@/components/flyer/FlyerPage';
import { brandOf, findBranch, FLYER_BRANCHES } from '@/data/flyer';

type Params = Promise<{ branchId: string }>;

export const generateStaticParams = () => FLYER_BRANCHES.map(({ id }) => ({ branchId: id }));

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const branch = findBranch((await params).branchId);
  if (!branch) return {};
  const brand = brandOf(branch.brandId);
  const title = `${brand.name} ${branch.name} — rəqəmsal endirim jurnalı`;
  const description = `${brand.name} ${branch.name} filialının həftəlik endirimləri: səbətə at, kassada QR ilə oxut, Ozio ilə xal qazan.`;
  return { title: { absolute: title }, description, icons: { icon: brand.logo }, openGraph: { title, description, images: [brand.logo] } };
}

export async function generateViewport({ params }: { params: Params }): Promise<Viewport> {
  const branch = findBranch((await params).branchId);
  return { themeColor: brandOf(branch?.brandId).theme.primary };
}

/** Filialın rəqəmsal endirim jurnalı – mağazadakı QR kod bu ünvanı açır (/jurnal/ms-nerimanov) */
export default async function JournalPage({ params }: { params: Params }) {
  const branch = findBranch((await params).branchId);
  if (!branch) notFound();
  return <FlyerPage branchId={branch.id} />;
}
