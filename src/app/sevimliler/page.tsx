import type { Metadata } from 'next';
import { ListingView } from '@/components/listing/ListingView';
import { TEXT } from '@/data/text';

export const metadata: Metadata = { title: TEXT.listing.onlyFav };

export default function FavoritesPage() {
  return <ListingView cat="all" sub={null} initialFav />;
}
