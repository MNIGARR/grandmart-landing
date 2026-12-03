import type { Metadata } from 'next';
import { ListingView } from '@/components/listing/ListingView';
import { TEXT } from '@/data/text';

export const metadata: Metadata = { title: TEXT.catalog.title };

export default function SalePage() {
  return <ListingView cat="all" sub={null} initialSale />;
}
