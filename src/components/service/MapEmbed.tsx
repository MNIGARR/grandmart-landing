'use client';

import { useEffect, useState } from 'react';
import { preconnect } from 'react-dom';

/**
 * Google xəritəsi: səhifə açılan kimi (ləng yox) yüklənməyə başlayır, əvvəlcədən qoşulma açılır,
 * yüklənənə qədər boş ağ qutu əvəzinə xəritə şəbəkəsi görünən yer tutucu durur və xəritə yumşaq görünür.
 */
export function MapEmbed({ src, title }: { src: string; title: string }) {
  preconnect('https://www.google.com');
  preconnect('https://maps.gstatic.com', { crossOrigin: 'anonymous' });
  const [loaded, setLoaded] = useState(false);
  // iframe hidrasiyadan əvvəl yüklənibsə onLoad gəlmir: bir müddətdən sonra hər halda göstərilir
  useEffect(() => {
    const t = window.setTimeout(() => setLoaded(true), 4000);
    return () => window.clearTimeout(t);
  }, []);

  return (
    <div className={`svc__mapbox${loaded ? ' is-loaded' : ''}`}>
      <div className="svc__mapsk" aria-hidden="true"><i /><span>Xəritə yüklənir…</span></div>
      <iframe
        className="svc__map"
        src={src}
        title={title}
        loading="eager"
        referrerPolicy="no-referrer-when-downgrade"
        allowFullScreen
        onLoad={() => setLoaded(true)}
      />
    </div>
  );
}
