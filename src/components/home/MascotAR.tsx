'use client';

import { createElement, useEffect, useRef, useState } from 'react';
import { CloseButton, Dialog } from '@/components/ui/Dialog';
import { CAMERA_TEXT } from '@/data/camera';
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

/** model-viewer elementinin istifadə etdiyimiz üzvləri */
interface ViewerEl extends HTMLElement {
  canActivateAR: boolean;
  activateAR: () => Promise<void>;
  toBlob: (o?: { mimeType?: string; idealAspect?: boolean }) => Promise<Blob>;
}
type LiveState = 'off' | 'starting' | 'live' | 'denied' | 'nocam' | 'insecure';
interface Shot { url: string; file: File; canShare: boolean }

function ModelView({ src, name }: { src: string; name: string }) {
  const ref = useRef<ViewerEl>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [live, setLive] = useState<LiveState>('off');
  const [mirrored, setMirrored] = useState(false);
  const [shot, setShot] = useState<Shot | null>(null);
  const [attempt, setAttempt] = useState(0);

  const openLive = () => {
    setShot(null);
    setLive(!window.isSecureContext ? 'insecure' : typeof navigator.mediaDevices?.getUserMedia === 'function' ? 'starting' : 'nocam');
  };

  useEffect(() => {
    const viewer = ref.current;
    if (!viewer) return;
    const loaded = () => setState('ready');
    const failed = () => setState('error');
    // telefonun öz AR görüntüləyicisi açılmasa, səhifədaxili kameraya keçilir
    const arStatus = (e: Event) => { if ((e as CustomEvent<{ status: string }>).detail?.status === 'failed') openLive(); };
    viewer.addEventListener('load', loaded);
    viewer.addEventListener('error', failed);
    viewer.addEventListener('ar-status', arStatus);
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
      viewer.removeEventListener('ar-status', arStatus);
      script.removeEventListener('error', failed);
    };
  }, []);

  // səhifədaxili kamera: arxa kamera videosu 3D modelin arxasında göstərilir; pəncərə bağlananda dərhal söndürülür
  useEffect(() => {
    if (live === 'off' || live === 'insecure' || live === 'nocam') return;
    let off = false;
    const video = videoRef.current;
    navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1920 } } })
      .then(async (stream) => {
        if (off) { stream.getTracks().forEach((t) => t.stop()); return; }
        streamRef.current = stream;
        const v = videoRef.current!;
        v.srcObject = stream;
        await v.play().catch(() => {});
        setMirrored(stream.getVideoTracks()[0]?.getSettings().facingMode === 'user');
        setLive('live');
      })
      .catch((e: unknown) => {
        if (off) return;
        const n = e instanceof DOMException ? e.name : '';
        setLive(n === 'NotAllowedError' || n === 'SecurityError' ? 'denied' : 'nocam');
      });
    return () => {
      off = true;
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      if (video) video.srcObject = null;
    };
  }, [live === 'off' || live === 'insecure' || live === 'nocam', attempt]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => () => { if (shot) URL.revokeObjectURL(shot.url); }, [shot]);

  /** "Kamerada göstər": mümkündürsə telefonun AR görüntüləyicisi (yalnız https), əks halda səhifədaxili kamera */
  const show = () => {
    const v = ref.current;
    if (v?.canActivateAR && window.isSecureContext) v.activateAR().catch(openLive);
    else openLive();
  };

  const close = () => { setShot(null); setLive('off'); };

  /** kameranın kadrı (ekrandakı kimi kəsilmiş) + 3D modelin şəffaf şəkli bir JPEG-də */
  const shoot = async () => {
    const viewer = ref.current, video = videoRef.current;
    if (!viewer || !video || !video.videoWidth) return;
    const box = viewer.getBoundingClientRect(), A = box.width / box.height;
    const sw = video.videoWidth, sh = video.videoHeight;
    let cw = sw, ch = sw / A;
    if (ch > sh) { ch = sh; cw = sh * A; }
    const k = Math.min(1, 2048 / Math.max(cw, ch));
    const W = Math.round(cw * k), H = Math.round(ch * k);
    const out = document.createElement('canvas');
    out.width = W; out.height = H;
    const g = out.getContext('2d')!;
    g.save();
    if (mirrored) { g.translate(W, 0); g.scale(-1, 1); }
    g.drawImage(video, (sw - cw) / 2, (sh - ch) / 2, cw, ch, 0, 0, W, H);
    g.restore();
    try {
      const png = await viewer.toBlob({ mimeType: 'image/png' });
      const bmp = await createImageBitmap(png);
      g.drawImage(bmp, 0, 0, W, H);
    } catch { /* model çəkilmədisə, heç olmasa kadr saxlanır */ }
    const blob = await new Promise<Blob | null>((res) => out.toBlob(res, 'image/jpeg', 0.92));
    if (!blob) return;
    const file = new File([blob], CAMERA_TEXT.fileName, { type: 'image/jpeg' });
    setShot({ url: URL.createObjectURL(blob), file, canShare: !!navigator.canShare?.({ files: [file] }) });
  };
  const share = async () => {
    if (!shot) return;
    try { await navigator.share({ files: [shot.file], title: CAMERA_TEXT.shareTitle, text: CAMERA_TEXT.shareText(name) }); }
    catch { /* istifadəçi paylaşmanı bağladı */ }
  };

  const T = MASCOT_TEXT.ar;
  const on = live !== 'off';
  const blocked = live === 'denied' || live === 'nocam' || live === 'insecure';

  return (
    <>
      <div className="ar__stage">
        {on && <video ref={videoRef} className={'ar__cam' + (mirrored ? ' is-mirrored' : '')} playsInline muted autoPlay />}
        {createElement(
          'model-viewer',
          {
            ref,
            className: 'ar__viewer' + (on ? ' is-live' : ''),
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
          // modelin öz AR düyməsi gizlədilir: əvəzinə aşağıdakı həmişə görünən düymə işləyir (o, AR olmayanda da kameranı açır)
          <span key="ar" slot="ar-button" hidden />
        )}
        {on && live === 'starting' && <p className="ar__state">{CAMERA_TEXT.starting}</p>}
        {blocked && (
          <div className="ar__state">
            <p>{CAMERA_TEXT[live]}</p>
            {live === 'denied' && <button className="btn btn--light btn--sm" type="button" onClick={() => { setLive('starting'); setAttempt((n) => n + 1); }}>{CAMERA_TEXT.retry}</button>}
          </div>
        )}
        {shot && (
          // eslint-disable-next-line @next/next/no-img-element -- yenicə çəkilmiş şəkil (blob:)
          <img className="ar__shot" src={shot.url} alt={CAMERA_TEXT.shotAlt(name)} />
        )}
        {!on && <button type="button" className="ar__start" onClick={show}>{T.start}</button>}
        {on && !shot && (
          <div className="ar__tools">
            <button type="button" className="btn btn--light btn--sm" onClick={close}>{T.back}</button>
            <button type="button" className="ar__shutter" onClick={shoot} disabled={live !== 'live'} aria-label={CAMERA_TEXT.shoot} />
          </div>
        )}
      </div>
      {shot && (
        <div className="ar__done">
          {shot.canShare && <button className="btn btn--primary btn--sm" type="button" onClick={share}>{CAMERA_TEXT.share}</button>}
          <a className={'btn btn--sm ' + (shot.canShare ? 'btn--light' : 'btn--primary')} href={shot.url} download={CAMERA_TEXT.fileName}>{CAMERA_TEXT.save}</a>
          <button className="btn btn--light btn--sm" type="button" onClick={() => setShot(null)}>{CAMERA_TEXT.again}</button>
        </div>
      )}
      <p className="ar__hint" role="status">{on && live === 'live' && !shot ? T.liveHint : T[state]}</p>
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
