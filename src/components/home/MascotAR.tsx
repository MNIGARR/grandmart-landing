'use client';

import { createElement, useEffect, useRef, useState } from 'react';
import { CloseButton, Dialog } from '@/components/ui/Dialog';
import { MASCOT_PROFILES, MASCOT_TEXT } from '@/data/mascots';
import type { MascotId } from '@/lib/mascot';

/**
 * AR ("Otağında gör"): maskotun 3D modeli telefon kamerası ilə döşəməyə və ya masaya qoyulur.
 * Android-də WebXR / Scene Viewer, iPhone-da Quick Look açılır (USDZ faylını model-viewer özü yaradır). HTTPS tələb olunur.
 * Model olan maskotlar buradadır – yeni .glb faylını public/models-ə qoyub bura əlavə edin (boy metrlə, ayaqlar 0 nöqtəsində).
 */
export const AR_MODELS: Partial<Record<MascotId, string>> = { qiz: '/models/megaflash.glb' };

/**
 * Google model-viewer (public/vendor, Apache-2.0): yalnız pəncərə açılanda yüklənir. npm paketi kimi qoşulmayıb,
 * çünki oyunun istifadə etdiyi three versiyası ilə uyğun gəlmir; bu fayl öz three-si ilə gəlir.
 */
const VIEWER = '/vendor/model-viewer-4.4.0.min.js';

function ModelView({ src, name }: { src: string; name: string }) {
  const ref = useRef<HTMLElement>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');

  useEffect(() => {
    const viewer = ref.current;
    if (!viewer) return;
    const loaded = () => setState('ready');
    const failed = () => setState('error');
    viewer.addEventListener('load', loaded);
    viewer.addEventListener('error', failed);
    let script = document.querySelector<HTMLScriptElement>(`script[src="${VIEWER}"]`);
    if (!script) {
      script = document.createElement('script');
      script.type = 'module';
      script.src = VIEWER;
      // yüklənməyibsə silinir: pəncərə yenidən açılanda təkrar cəhd edilsin
      script.addEventListener('error', (e) => (e.target as HTMLScriptElement).remove());
      document.head.append(script);
    }
    script.addEventListener('error', failed);
    return () => {
      viewer.removeEventListener('load', loaded);
      viewer.removeEventListener('error', failed);
      script.removeEventListener('error', failed);
    };
  }, []);

  return (
    <>
      {createElement(
        'model-viewer',
        {
          ref,
          className: 'ar__viewer',
          src,
          alt: name,
          // true olmalıdır: alət yüklənmiş olanda React bunu xassə kimi yazır və boş mətn AR-ı söndürür
          ar: true,
          // Android-də əvvəlcə Google-un AR görüntüləyicisi (Scene Viewer): onda şəkil çəkmək düyməsi var; brauzerin öz
          // AR rejimində (webxr) yalnız bağlama düyməsi olur və kameranın görüntüsü səhifəyə verilmir. iPhone-da Quick Look.
          'ar-modes': 'scene-viewer webxr quick-look',
          'camera-controls': '',
          // bir az uzaqdan: aşağıdakı düymə ayaqları örtməsin
          'camera-orbit': '0deg 80deg 120%',
          'max-camera-orbit': 'auto auto 200%',
          'touch-action': 'pan-y',
          'shadow-intensity': '1'
        },
        <button key="ar" slot="ar-button" type="button" className="ar__start">{MASCOT_TEXT.ar.start}</button>
      )}
      <p className="ar__hint" role="status">{MASCOT_TEXT.ar[state]}</p>
    </>
  );
}

export function MascotAR({ id, onClose }: { id: MascotId | null; onClose: () => void }) {
  const src = id && AR_MODELS[id];
  return (
    <Dialog open={!!src} onClose={onClose} className="modal ar" labelledBy="arTitle">
      {id && src && (
        <>
          <CloseButton onClick={onClose} />
          <h2 id="arTitle" className="ar__title">{MASCOT_TEXT.ar.title(MASCOT_PROFILES[id].name)}</h2>
          <ModelView src={src} name={MASCOT_PROFILES[id].name} />
        </>
      )}
    </Dialog>
  );
}
