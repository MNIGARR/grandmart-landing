import type { Metadata } from 'next';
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
  return <AdminShell>{children}</AdminShell>;
}
