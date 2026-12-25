/* eslint-disable @next/next/no-img-element -- şəkillər kiçik webp/png-dir və ya data:/blob: ünvanıdır, optimizasiya lazım deyil */
'use client';

import { useEffect, useRef, useState } from 'react';
import { OZIO } from '@/data/brand';
import { Ic } from './icons';
import { OzioMark, useQr } from './ui';

const OZIO_PACKAGE = 'com.cinbala';

function platform(): 'android' | 'ios' | 'desktop' {
  const ua = navigator.userAgent;
  if (/android/i.test(ua)) return 'android';
  if (/iphone|ipad|ipod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return 'ios';
  return 'desktop';
}

/** Ozio tətbiqini açan link: Android – intent (yüklü deyilsə Play Store), iOS – App Store; kompüterdə yoxdur */
function appLink(override?: string): string | null {
  if (override) return override;
  const p = platform();
  if (p === 'android') return `intent:#Intent;action=android.intent.action.MAIN;category=android.intent.category.LAUNCHER;package=${OZIO_PACKAGE};S.browser_fallback_url=${encodeURIComponent(OZIO.android)};end`;
  if (p === 'ios') return OZIO.ios;
  return null;
}

/** "Ozio ilə sifariş et": telefonda tətbiq açılır, kompüterdə yükləmə QR-ı göstərilir */
export function OzioOpen({ count, override, onOpened, onCancel }: { count: number; override?: string; onOpened: () => void; onCancel: () => void }) {
  const [link] = useState(() => appLink(override));
  const [fallback, setFallback] = useState(!link);
  const opened = useRef(onOpened);
  useEffect(() => { opened.current = onOpened; });
  const qr = useQr(link ? null : OZIO.android, '#b0103f', 360);

  useEffect(() => {
    opened.current();
    if (!link) return;
    const go = setTimeout(() => { window.location.href = link; }, 900);
    // tətbiq açılmadısa (yüklü deyil) – yenidən cəhd və mağaza düymələri
    const help = setTimeout(() => setFallback(true), 3200);
    return () => { clearTimeout(go); clearTimeout(help); };
  }, [link]);

  return (
    <div className="rf-ozio-open rf-anim-fade" role="dialog" aria-modal="true" aria-label="Ozio">
      {link && !fallback && (
        <>
          <div className="rf-ozio-open__ring">
            <span /><span />
            <OzioMark light className="rf-fs-30" />
          </div>
          <div className="rf-ozio-open__title">Ozio tətbiqi açılır…</div>
          <div className="rf-ozio-open__sub">{count} məhsul seçmisiniz</div>
        </>
      )}
      {fallback && (
        <div className="rf-ozio-open__box rf-anim-pop">
          <OzioMark light className="rf-fs-34" />
          {link ? (
            <>
              <div className="rf-ozio-open__title">Tətbiq açılmadı?</div>
              <p>Ozio telefonunuzda yüklü deyilsə, mağazadan yükləyin.</p>
              <a href={link} className="rf-ozio-open__retry"><Ic name="smartphone" size={18} /> Yenidən aç</a>
            </>
          ) : (
            <>
              <div className="rf-ozio-open__title">Ozio-nu telefonda açın</div>
              <p>Ozio mobil tətbiqdir. QR-ı telefonla skan edin və ya mağazadan yükləyin.</p>
              {qr && <img src={qr} alt="Ozio Play Store" className="rf-ozio-open__qr" />}
            </>
          )}
          <div className="rf-ozio-open__stores">
            <a href={OZIO.android} target="_blank" rel="noreferrer">Google Play</a>
            <a href={OZIO.ios} target="_blank" rel="noreferrer">App Store</a>
          </div>
        </div>
      )}
      <button type="button" onClick={onCancel} className="rf-ozio-open__cancel">{fallback ? 'Səhifəyə qayıt' : 'Ləğv et'}</button>
    </div>
  );
}
