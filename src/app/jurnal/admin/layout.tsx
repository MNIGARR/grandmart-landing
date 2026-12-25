import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { AdminShell } from '@/components/flyer/admin/AdminShell';

export const metadata: Metadata = {
  title: { absolute: 'Rəqəmsal jurnal — marketinq paneli' },
  robots: { index: false, follow: false }
};

/**
 * Jurnalın marketinq paneli. DİQQƏT: giriş (login) yoxdur – məlumat yalnız bu brauzerdə saxlandığı üçün
 * başqasının məlumatı görünmür. Real server qoşulanda bura mütləq giriş yoxlaması əlavə olunmalıdır.
 */
export default function AdminLayout({ children }: { children: ReactNode }) {
  // Panel hələlik gizlidir (404). Açmaq üçün .env.local-a FLYER_ADMIN=1 yazıb serveri yenidən başladın.
  if (process.env.FLYER_ADMIN !== '1') notFound();
  return <AdminShell>{children}</AdminShell>;
}
