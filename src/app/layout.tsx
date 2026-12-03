import type { Metadata, Viewport } from 'next';
import { Manrope } from 'next/font/google';
import { Footer } from '@/components/layout/Footer';
import { Header } from '@/components/layout/Header';
import { Marti } from '@/components/mascot/Marti';
import { Providers } from '@/components/providers/Providers';
import { CartBar } from '@/components/shop/CartBar';
import { CartSheet } from '@/components/shop/CartSheet';
import { DragToCart } from '@/components/shop/DragToCart';
import { ProductModal } from '@/components/shop/ProductModal';
import { BRAND } from '@/data/brand';
import { TEXT } from '@/data/text';
import { THEME_KEY } from '@/lib/storage';
import './globals.css';

const manrope = Manrope({
  subsets: ['latin', 'latin-ext'],
  weight: ['400', '500', '600', '700', '800'],
  display: 'swap',
  variable: '--font-manrope'
});

export const metadata: Metadata = {
  title: { default: `${BRAND.name} — onlayn supermarket`, template: `%s — ${BRAND.name}` },
  description: `${BRAND.name}: onlayn kataloq, həftəlik kampaniyalar, ${BRAND.name} Kart və virtual mağaza.`,
  icons: { icon: '/brand/grandmart-logo.png' },
  openGraph: { title: `${BRAND.name} — onlayn supermarket`, siteName: BRAND.name, locale: 'az_AZ', type: 'website' }
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f8f8f5' },
    { media: '(prefers-color-scheme: dark)', color: '#0d1210' }
  ]
};

/** Tema və "js" sinfi səhifə çəkilməmişdən əvvəl qoyulur – işıq/qaranlıq flaşı olmasın */
const INIT_SCRIPT = `(function(){var d=document.documentElement;d.classList.add('js');try{var t=localStorage.getItem(${JSON.stringify(THEME_KEY)});if(t==='light'||t==='dark')d.setAttribute('data-theme',t)}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="az" className={manrope.variable} data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: INIT_SCRIPT }} />
      </head>
      <body>
        <Providers>
          <a className="skip-link" href="#main">{TEXT.ui.skip}</a>
          <Header />
          <main id="main" tabIndex={-1}>{children}</main>
          <Footer />
          <CartBar />
          <ProductModal />
          <CartSheet />
          <DragToCart />
          <Marti />
        </Providers>
        <noscript><p style={{ padding: 16, textAlign: 'center' }}>Səhifənin tam işləməsi üçün brauzerdə JavaScript-i aktiv edin.</p></noscript>
      </body>
    </html>
  );
}
