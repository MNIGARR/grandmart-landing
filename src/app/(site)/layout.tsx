import { Footer } from '@/components/layout/Footer';
import { Header } from '@/components/layout/Header';
import { Marti } from '@/components/mascot/Marti';
import { CartBar } from '@/components/shop/CartBar';
import { CartSheet } from '@/components/shop/CartSheet';
import { DragToCart } from '@/components/shop/DragToCart';
import { SupportChat } from '@/components/support/SupportChat';
import { Snow } from '@/components/ui/Snow';
import { TEXT } from '@/data/text';

/** Megastore saytının səhifələri: başlıq, footer, səbət, maskot və s. Qarşılama səhifəsi (/) bunlarsız açılır. */
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <a className="skip-link" href="#main">{TEXT.ui.skip}</a>
      <Header />
      <main id="main" tabIndex={-1}>{children}</main>
      <Footer />
      <CartBar />
      <CartSheet />
      <DragToCart />
      <Marti />
      <SupportChat />
      <Snow />
    </>
  );
}
