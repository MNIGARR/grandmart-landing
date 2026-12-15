'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { AR_MODELS } from '@/components/home/MascotAR';
import { CELL } from '@/components/mascot/MartiPlayer';
import { CloseButton } from '@/components/ui/Dialog';
import { CAMERA_POSES, CAMERA_SIT, CAMERA_STAND, CAMERA_TEXT as T, type PoseId } from '@/data/camera';
import { MASCOT_PROFILES, MASCOT_TEXT } from '@/data/mascots';
import { MASCOTS, ORDER, getMascot, type MascotId } from '@/lib/mascot';

/** kamera vəziyyəti: image – kamera əvəzinə qalereyadan seçilmiş şəkil */
type Cam = 'starting' | 'live' | 'denied' | 'nocam' | 'insecure' | 'image';
/** maskotun səhnədəki yeri: x, y – mərkəzi (səhnənin eni/hündürlüyünə nisbətlə), s – hündürlüyü (səhnənin hündürlüyünə nisbətlə), r – dərəcə */
interface Place { x: number; y: number; s: number; r: number; flip: boolean }
interface Shot { url: string; file: File; canShare: boolean }

const MIN_S = 0.15, MAX_S = 1.3;
/** çəkilən şəklin uzun tərəfi ən çox bu qədər piksel olur (paylaşmaq üçün kifayətdir, fayl kiçik qalır) */
const MAX_SIDE = 2048;
/** animasiyalı pozaların sürəti (kadr/san) */
const POSE_FPS = 14;
const clampS = (s: number) => Math.min(MAX_S, Math.max(MIN_S, s));
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** şəkil bir dəfə yüklənir, sonra yaddaşdan götürülür */
const images = new Map<string, Promise<HTMLImageElement>>();
function loadImage(src: string) {
  let p = images.get(src);
  if (!p) {
    p = new Promise((resolve, reject) => { const im = new Image(); im.decoding = 'async'; im.onload = () => resolve(im); im.onerror = reject; im.src = src; });
    p.catch(() => images.delete(src));
    images.set(src, p);
  }
  return p;
}
const poseSrc = (id: MascotId, pose: PoseId) => {
  if (pose === 'stand') return CAMERA_STAND[id];
  if (pose === 'sit') return CAMERA_SIT[id] ?? CAMERA_STAND[id];
  return `${MASCOTS[id].sheets}/${pose}.webp`;
};

/**
 * Kamera rejimi: arxa kamera (və ya qalereyadan şəkil) fonunda maskot. Maskot barmaqla sürüşdürülür, iki barmaqla böyüdülür və fırladılır.
 * "Şəkil çək" kameranın kadrını, maskotu və Megastore loqosunu bir JPEG-də birləşdirir; telefonun paylaşma menyusu ilə göndərilir və ya yüklənir.
 * Hər şey brauzerdə baş verir: kadr serverə göndərilmir. Pəncərə bağlananda kamera dərhal söndürülür.
 */
export default function CameraStudio({ onClose, onAR }: { onClose: () => void; onAR: (id: MascotId) => void }) {
  const [mascot, setMascot] = useState<MascotId>(() => getMascot());
  const [pose, setPose] = useState<PoseId>('stand');
  // kamera vəziyyəti (bu komponent yalnız brauzerdə, pəncərə açılanda çəkilir: window burada var)
  const [camState, setCam] = useState<Exclude<Cam, 'image'>>(() =>
    !window.isSecureContext ? 'insecure' : typeof navigator.mediaDevices?.getUserMedia === 'function' ? 'starting' : 'nocam');
  const [facing, setFacing] = useState<'environment' | 'user'>('environment');
  const [mirrored, setMirrored] = useState(false);
  const [manyCams, setManyCams] = useState(false);
  const [photo, setPhoto] = useState<string | null>(null); // qalereyadan seçilmiş fon
  const [shot, setShot] = useState<Shot | null>(null);
  const [busy, setBusy] = useState(false);
  const [touch] = useState(() => window.matchMedia('(pointer: coarse)').matches);
  const [attempt, setAttempt] = useState(0); // "Yenidən cəhd et": kameranı təkrar soruşur
  const cam: Cam = photo ? 'image' : camState;
  const canCam = camState !== 'insecure' && camState !== 'nocam';
  /** kameranı yenidən açır (başqa kamera, təkrar cəhd və ya qalereyadan kameraya qayıdış) */
  const restart = () => { if (canCam) setCam('starting'); };

  const stageRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const photoRef = useRef<HTMLImageElement>(null);
  const figRef = useRef<HTMLCanvasElement>(null);
  const sizeRef = useRef<HTMLInputElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const place = useRef<Place>({ x: 0.5, y: 0.6, s: 0.55, r: 0, flip: false });
  const logo = useRef<HTMLImageElement | null>(null);

  /** maskotun yerini ekrana yazır (React yenidən çəkmədən: barmaq hərəkəti hamar qalsın) */
  const apply = useCallback(() => {
    const el = figRef.current, p = place.current;
    if (!el) return;
    el.style.left = `${p.x * 100}%`;
    el.style.top = `${p.y * 100}%`;
    el.style.height = `${p.s * 100}%`;
    el.style.transform = `translate(-50%, -50%) rotate(${p.r}deg) scaleX(${p.flip ? -1 : 1})`;
    if (sizeRef.current) sizeRef.current.value = String(Math.round(p.s * 100));
  }, []);

  useEffect(() => {
    apply();
    loadImage('/brand/megastore-logo.png').then((im) => { logo.current = im; }, () => {});
  }, [apply]);

  // ── kamera ──
  const stopStream = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
  }, []);

  useEffect(() => {
    if (photo || !canCam) return; // qalereya şəkli seçilib və ya kamera yoxdur
    let off = false;
    navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: facing }, width: { ideal: 1920 }, height: { ideal: 1920 } } })
      .then(async (stream) => {
        if (off) { stream.getTracks().forEach((t) => t.stop()); return; }
        stopStream();
        streamRef.current = stream;
        const v = videoRef.current!;
        v.srcObject = stream;
        await v.play().catch(() => {});
        // ön kamera güzgü kimi göstərilir (insanlar özlərini belə görməyə öyrəşib); şəkil də ekrandakı kimi çıxır
        const got = stream.getVideoTracks()[0]?.getSettings().facingMode;
        setMirrored(got ? got === 'user' : facing === 'user');
        setCam('live');
        navigator.mediaDevices.enumerateDevices().then((d) => { if (!off) setManyCams(d.filter((x) => x.kind === 'videoinput').length > 1); }, () => {});
      })
      .catch((e: unknown) => {
        if (off) return;
        const name = e instanceof DOMException ? e.name : '';
        setCam(name === 'NotAllowedError' || name === 'SecurityError' ? 'denied' : 'nocam');
      });
    return () => { off = true; stopStream(); };
  }, [facing, photo, attempt, canCam, stopStream]);

  // qalereya şəklinin ünvanı köhnələndə yaddaşdan silinir
  useEffect(() => () => { if (photo) URL.revokeObjectURL(photo); }, [photo]);
  useEffect(() => () => { if (shot) URL.revokeObjectURL(shot.url); }, [shot]);

  // ── maskot: seçilmiş pozanın şəkli kətana çəkilir; kadr dəstidirsə, gedib-qayıdan animasiya kimi oynayır ──
  useEffect(() => {
    let raf = 0, off = false;
    const meta = CAMERA_POSES.find((p) => p.id === pose)!;
    loadImage(poseSrc(mascot, pose)).then((im) => {
      const c = figRef.current;
      if (off || !c) return;
      const g = c.getContext('2d')!;
      const sheet = !!meta.frames;
      c.width = sheet ? CELL.w : im.naturalWidth;
      c.height = sheet ? CELL.h : im.naturalHeight;
      if (!sheet) { g.drawImage(im, 0, 0); return; }
      const n = meta.frames!, span = (n - 1) * 2, t0 = performance.now();
      let last = -1;
      const tick = (now: number) => {
        const k = Math.floor(((now - t0) * POSE_FPS) / 1000) % span;
        const f = k < n ? k : span - k;
        if (f !== last) {
          last = f;
          g.clearRect(0, 0, c.width, c.height);
          g.drawImage(im, (f % CELL.cols) * CELL.w, Math.floor(f / CELL.cols) * CELL.h, CELL.w, CELL.h, 0, 0, CELL.w, CELL.h);
        }
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    }, () => {});
    return () => { off = true; cancelAnimationFrame(raf); };
  }, [mascot, pose]);

  // ── jestlər: bir barmaq – sürüşdürmək; iki barmaq – böyütmək, fırlatmaq və sürüşdürmək ──
  const pts = useRef(new Map<number, { x: number; y: number }>());
  const base = useRef<{ p: Place; pts: { x: number; y: number }[] } | null>(null);
  const snapshot = () => { base.current = { p: { ...place.current }, pts: [...pts.current.values()].map((q) => ({ ...q })) }; };
  const gesture = {
    onPointerDown: (e: React.PointerEvent<HTMLDivElement>) => {
      if (shot || (e.target as HTMLElement).closest('button')) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      snapshot();
    },
    onPointerMove: (e: React.PointerEvent<HTMLDivElement>) => {
      if (!pts.current.has(e.pointerId) || !base.current) return;
      pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const r = e.currentTarget.getBoundingClientRect(), b = base.current, now = [...pts.current.values()];
      const p = place.current;
      if (now.length === 1 || b.pts.length === 1) {
        p.x = clamp01(b.p.x + (now[0].x - b.pts[0].x) / r.width);
        p.y = clamp01(b.p.y + (now[0].y - b.pts[0].y) / r.height);
      } else {
        const [a0, a1] = b.pts, [n0, n1] = now;
        const d0 = Math.hypot(a1.x - a0.x, a1.y - a0.y) || 1, d1 = Math.hypot(n1.x - n0.x, n1.y - n0.y);
        const ang0 = Math.atan2(a1.y - a0.y, a1.x - a0.x), ang1 = Math.atan2(n1.y - n0.y, n1.x - n0.x);
        p.s = clampS(b.p.s * (d1 / d0));
        p.r = b.p.r + ((ang1 - ang0) * 180) / Math.PI;
        p.x = clamp01(b.p.x + ((n0.x + n1.x) / 2 - (a0.x + a1.x) / 2) / r.width);
        p.y = clamp01(b.p.y + ((n0.y + n1.y) / 2 - (a0.y + a1.y) / 2) / r.height);
      }
      apply();
    },
    onPointerUp: (e: React.PointerEvent<HTMLDivElement>) => { pts.current.delete(e.pointerId); snapshot(); },
    onPointerCancel: (e: React.PointerEvent<HTMLDivElement>) => { pts.current.delete(e.pointerId); snapshot(); },
    onWheel: (e: React.WheelEvent<HTMLDivElement>) => { place.current.s = clampS(place.current.s * Math.exp(-e.deltaY * 0.0015)); apply(); },
    onKeyDown: (e: React.KeyboardEvent<HTMLDivElement>) => {
      const p = place.current, step = e.shiftKey ? 0.06 : 0.02;
      const keys: Record<string, () => void> = {
        ArrowLeft: () => { p.x = clamp01(p.x - step); }, ArrowRight: () => { p.x = clamp01(p.x + step); },
        ArrowUp: () => { p.y = clamp01(p.y - step); }, ArrowDown: () => { p.y = clamp01(p.y + step); },
        '+': () => { p.s = clampS(p.s * 1.08); }, '=': () => { p.s = clampS(p.s * 1.08); }, '-': () => { p.s = clampS(p.s / 1.08); },
        q: () => { p.r -= 5; }, e: () => { p.r += 5; }
      };
      const fn = keys[e.key.length === 1 ? e.key.toLowerCase() : e.key];
      if (!fn) return;
      e.preventDefault();
      fn();
      apply();
    }
  };

  // ── şəkil: fon (ekranda göründüyü kimi kəsilir), maskot və loqo bir kətanda ──
  const shoot = async () => {
    const stage = stageRef.current, fig = figRef.current;
    const src = cam === 'image' ? photoRef.current : videoRef.current;
    if (!stage || !fig || !src || busy) return;
    const sw = src instanceof HTMLVideoElement ? src.videoWidth : src.naturalWidth;
    const sh = src instanceof HTMLVideoElement ? src.videoHeight : src.naturalHeight;
    if (!sw || !sh) return;
    setBusy(true);
    const box = stage.getBoundingClientRect(), A = box.width / box.height;
    // object-fit: cover ilə eyni kəsim
    let cw = sw, ch = sw / A;
    if (ch > sh) { ch = sh; cw = sh * A; }
    const k = Math.min(1, MAX_SIDE / Math.max(cw, ch));
    const W = Math.round(cw * k), H = Math.round(ch * k);
    const out = document.createElement('canvas');
    out.width = W; out.height = H;
    const g = out.getContext('2d')!;
    g.imageSmoothingQuality = 'high';
    g.save();
    if (cam !== 'image' && mirrored) { g.translate(W, 0); g.scale(-1, 1); }
    g.drawImage(src, (sw - cw) / 2, (sh - ch) / 2, cw, ch, 0, 0, W, H);
    g.restore();
    const p = place.current, mh = p.s * H, mw = (mh * fig.width) / fig.height;
    g.save();
    // ekrandakı kimi yumşaq kölgə (camera.css, .camera__fig): maskot fona "oturur"
    const px = W / box.width;
    g.shadowColor = 'rgb(0 0 0 / .35)'; g.shadowBlur = 16 * px; g.shadowOffsetY = 14 * px;
    g.translate(p.x * W, p.y * H);
    g.rotate((p.r * Math.PI) / 180);
    g.scale(p.flip ? -1 : 1, 1);
    g.drawImage(fig, -mw / 2, -mh / 2, mw, mh);
    g.restore();
    const lg = logo.current;
    if (lg) {
      // ölçü şəklin qısa tərəfindən: enli (kompüter) şəkildə də loqo kiçik və səliqəli qalır
      const short = Math.min(W, H), lw = Math.max(48, short * 0.13), lh = (lw * lg.naturalHeight) / lg.naturalWidth, pad = lw * 0.14, m = short * 0.04;
      g.fillStyle = 'rgb(255 255 255 / .88)';
      const bx = W - m - lw - pad * 2, by = H - m - lh - pad * 2;
      g.beginPath();
      if (g.roundRect) g.roundRect(bx, by, lw + pad * 2, lh + pad * 2, pad * 1.4); else g.rect(bx, by, lw + pad * 2, lh + pad * 2);
      g.fill();
      g.drawImage(lg, W - m - lw - pad, H - m - lh - pad, lw, lh);
    }
    const blob = await new Promise<Blob | null>((res) => out.toBlob(res, 'image/jpeg', 0.92));
    setBusy(false);
    if (!blob) return;
    const file = new File([blob], T.fileName, { type: 'image/jpeg' });
    setShot({ url: URL.createObjectURL(blob), file, canShare: !!navigator.canShare?.({ files: [file] }) });
  };

  const share = async () => {
    if (!shot) return;
    try { await navigator.share({ files: [shot.file], title: T.shareTitle, text: T.shareText(MASCOT_PROFILES[mascot].name) }); }
    catch { /* istifadəçi paylaşmanı bağladı – heç nə etmirik */ }
  };

  const pickPhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    stopStream();
    setPhoto(URL.createObjectURL(f));
  };
  const backToCamera = () => { restart(); setPhoto(null); };

  /** oturan şəkli olmayan maskota keçəndə poza "Duruş"a qayıdır */
  const pickMascot = (id: MascotId) => {
    setMascot(id);
    if (pose === 'sit' && !CAMERA_SIT[id]) setPose('stand');
  };

  const name = MASCOT_PROFILES[mascot].name;
  const blocked = cam === 'denied' || cam === 'nocam' || cam === 'insecure';
  const ready = cam === 'live' || cam === 'image';

  return (
    <div className="camera__wrap">
      <header className="camera__bar">
        <h2 id="cameraTitle">{T.title}</h2>
        <CloseButton onClick={onClose} className="camera__close" />
      </header>

      <div
        className="camera__stage"
        ref={stageRef}
        tabIndex={0}
        role="application"
        aria-label={`${T.title}: ${name}`}
        aria-describedby="cameraHint"
        {...gesture}
      >
        <video ref={videoRef} className={'camera__bg' + (mirrored ? ' is-mirrored' : '')} playsInline muted autoPlay hidden={cam === 'image'} />
        {/* eslint-disable-next-line @next/next/no-img-element -- istifadəçinin öz şəkli (blob:), optimizasiya olunmur */}
        {photo && <img ref={photoRef} className="camera__bg" src={photo} alt="" />}
        <canvas ref={figRef} className="camera__fig" role="img" aria-label={name} />
        <p className="camera__hint" id="cameraHint">{touch ? T.hint : T.hintDesktop}</p>

        {cam === 'starting' && <p className="camera__state">{T.starting}</p>}
        {blocked && (
          <div className="camera__state">
            <p>{T[cam]}</p>
            {cam === 'denied' && <button className="btn btn--light btn--sm" type="button" onClick={() => { restart(); setAttempt((n) => n + 1); }}>{T.retry}</button>}
            <button className="btn btn--primary btn--sm" type="button" onClick={() => fileRef.current?.click()}>{T.gallery}</button>
          </div>
        )}
        <div className="camera__tools">
          <button type="button" aria-label={T.mirror} title={T.mirror} onClick={() => { place.current.flip = !place.current.flip; apply(); }}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v18M8 7 3 12l5 5V7zM16 7l5 5-5 5V7z" /></svg>
          </button>
          {manyCams && cam === 'live' && (
            <button type="button" aria-label={T.switchCam} title={T.switchCam} onClick={() => { restart(); setFacing((f) => (f === 'user' ? 'environment' : 'user')); }}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><path d="M9 13.5a3 3 0 0 0 5.2 2M15 12.5a3 3 0 0 0-5.2-2M14.5 16.5l-.3-1 1-.3M9.5 9.5l.3 1-1 .3" /></svg>
            </button>
          )}
        </div>

        {shot && (
          <div className="camera__shot">
            {/* eslint-disable-next-line @next/next/no-img-element -- yenicə çəkilmiş şəkil (blob:) */}
            <img src={shot.url} alt={T.shotAlt(name)} />
          </div>
        )}
      </div>

      <div className="camera__panel">
        {shot ? (
          <div className="camera__done">
            {shot.canShare && <button className="btn btn--primary" type="button" onClick={share}>{T.share}</button>}
            <a className={'btn ' + (shot.canShare ? 'btn--light' : 'btn--primary')} href={shot.url} download={T.fileName}>{T.save}</a>
            <button className="btn btn--light" type="button" onClick={() => setShot(null)}>{T.again}</button>
            <p className="camera__privacy">{T.privacy}</p>
          </div>
        ) : (
          <>
            <div className="camera__row" role="radiogroup" aria-label={T.mascot}>
              {ORDER.map((id) => (
                <button key={id} type="button" role="radio" aria-checked={mascot === id} className="camera__who" onClick={() => pickMascot(id)}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- kiçik şəffaf ikon, artıq keşdədir */}
                  <img src={CAMERA_STAND[id]} alt="" width={28} height={56} />
                  <span>{MASCOT_PROFILES[id].name}</span>
                </button>
              ))}
            </div>
            <div className="camera__row" role="radiogroup" aria-label={T.pose}>
              {CAMERA_POSES.filter((p) => p.id !== 'sit' || CAMERA_SIT[mascot]).map((p) => (
                <button key={p.id} type="button" role="radio" aria-checked={pose === p.id} className="camera__pose" onClick={() => setPose(p.id)}>{p.label}</button>
              ))}
              <label className="camera__size">
                <span>{T.size}</span>
                <input ref={sizeRef} type="range" min={MIN_S * 100} max={MAX_S * 100} defaultValue={55} onChange={(e) => { place.current.s = clampS(Number(e.target.value) / 100); apply(); }} />
              </label>
            </div>
            <div className="camera__actions">
              <button className="camera__side" type="button" onClick={() => fileRef.current?.click()}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3" /><circle cx="9" cy="10" r="2" /><path d="m21 16-5-5-9 9" /></svg>
                <span>{T.gallery}</span>
              </button>
              <button className="camera__shutter" type="button" onClick={shoot} disabled={!ready || busy} aria-label={T.shoot} />
              {cam === 'image'
                ? <button className="camera__side" type="button" onClick={backToCamera}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.2" /></svg><span>{T.backToCam}</span></button>
                : AR_MODELS[mascot]
                  ? <button className="camera__side" type="button" aria-haspopup="dialog" onClick={() => onAR(mascot)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 20 7.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9" /></svg><span>{MASCOT_TEXT.ar.button}</span></button>
                  : <span className="camera__side" aria-hidden="true" />}
            </div>
          </>
        )}
      </div>
      <input ref={fileRef} type="file" accept="image/*" hidden onChange={pickPhoto} />
    </div>
  );
}
