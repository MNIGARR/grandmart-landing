import { HOME } from '@/lib/nav';
import type { Metadata } from 'next';
import Link from 'next/link';
import { CheckoutForm } from '@/components/checkout/CheckoutForm';
import { CHECKOUT as C } from '@/data/checkout';
import { TEXT } from '@/data/text';

export const metadata: Metadata = { title: C.title, description: C.lead, robots: { index: false } };

export default function CheckoutPage() {
  return (
    <div className="checkout">
      <div className="container">
        <nav aria-label={TEXT.listing.crumbsLabel}>
          <ol className="crumbs">
            <li><Link href={HOME}>{TEXT.listing.home}</Link></li>
            <li><span aria-current="page">{C.crumb}</span></li>
          </ol>
        </nav>
        <CheckoutForm />
      </div>
    </div>
  );
}
