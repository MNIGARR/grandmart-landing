/* eslint-disable @next/next/no-img-element -- şəkillər kiçik webp/png-dir və ya data:/blob: ünvanıdır, optimizasiya lazım deyil */
'use client';

import { branchUrlPath } from '@/data/flyer';
import { useClientValue } from '@/hooks/useClientValue';
import { useQr } from './ui';

/** Filialın QR kodu (saytın real ünvanı ilə – ona görə yalnız brauzerdə çəkilir) */
export function BranchQr({ branchId, name }: { branchId: string; name: string }) {
  const origin = useClientValue(() => window.location.origin, '');
  const qr = useQr(origin ? `${origin}${branchUrlPath(branchId)}` : null, '#101828', 240);
  return qr ? <img src={qr} alt={`${name} filialının QR kodu`} className="rf-list__qr" /> : <span className="rf-list__qr rf-skel" aria-hidden="true" />;
}
