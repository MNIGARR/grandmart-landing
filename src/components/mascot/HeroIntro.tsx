'use client';

import { useEffect, useRef, useState } from 'react';
import { prefersReducedMotion } from '@/hooks/useReducedMotion';
import { getMascot, MASCOTS, type MascotId } from '@/lib/mascot';

/**
 * Sayt açılanda giriş animasiyası (təsadüfi seçilən maskotun videosu): əvvəl simvollar tökülüb yığın olur, sonra istifadəçi sürüşdürdükcə maskot
 * yığından çıxır və uçmağa başlayır; uçuş ekranın sağ kənarında, sürüşdürmə zolağının yanında künc maskotunun yerində bitir.
 * Video yaşıl fonludur, fon WebGL ilə şəffaf edilir.
 */
const VIDEO = { w: 1280, h: 720 };
const FLOOR = 700;          // ön sıranın dibi ekranın alt kənarıdır: altda boş zolaq qalmır
const POUR_FROM = 0.05;
const POUR_TO = 3.5;        // yığın hazırdır
/** dar/hündür ekranda tökülmə yaxın plandan göstərilir; yalnız tökülmə bitəndən sonra bu müddətdə (ms) uzaqlaşır */
const ZOOM_OUT_MS = 2200;
/** tökülmə bitəndən sonra sürüşdürmənin işə düşməsinə qədər fasilə (ms) */
const SETTLE_MS = 400;
/*
 * Yığın hazır olanda animasiya dayanır: istifadəçi aşağı sürüşdürdükcə qəhrəman yığından çıxır
 * (videonun from–full hissəsi), tam çıxandan sonra isə özü uçur.
 */
const SCRUB = { from: 3.6, full: 5.0 };
const LIFT = 6.72;          // qəhrəman uçur: bu andan videodan ayrılıb sağ kənara öz uçuşunu davam etdirir
const FLIGHT_MS = 1500;
const WHEEL_FULL = 900;     // tam çıxış üçün lazım olan sürüşdürmə (px)
/**
 * Hər maskotun öz videosu:
 * hero – LIFT anında qəhrəmanın xanası (video pikseli, mərkəz), uçuş kadrı ilə üst-üstə düşür;
 * cut – videodan qəhrəman kəsilən sahələr; aşağı xətt yığının üstündən keçməlidir, yoxsa əşyalar yarımçıq görünür;
 * land – uçuş kadrlarında qəhrəman duruş kadrlarından kiçikdirsə, sonda bu qədər böyüdülür.
 */
interface Intro { src: string; hero: { x: number; y: number; w: number; h: number }; cut: Rect[]; land: number }
const INTROS: Record<MascotId, Intro> = {
  oglan: { src: '/brand/intro-megastore.mp4', hero: { x: 774, y: 300, w: 557, h: 626 }, cut: [[440, 1110, 508], [592, 668, 543]], land: 1.09 },
  qiz: { src: '/brand/intro-qiz.mp4', hero: { x: 793, y: 242, w: 446, h: 502 }, cut: [[530, 1060, 470]], land: 1 }
};
/** uçuş kadrları, ardınca dönüb dayanma (hər ikisi 23 kadr, videonun davamıdır) */
const CLIPS = ['fly', 'flip'];
const SHEET = { cell: { w: 320, h: 360 }, cols: 8, frames: 23 };
/** yükləmə bu müddətdə (ms) bitməsə giriş göstərilmir – səhifə örtülü qalmasın */
const LOAD_MS = 5000;

const NO_FIT = { scale: 1, x: 0, y: 0 };
/** videodakı sahə: [sol, sağ, aşağı] (yuxarıdan aşağı xəttə qədər) */
type Rect = [number, number, number];
const NO_RECT: Rect = [0, 0, 0];

let played = false;         // sayt daxilində ana səhifəyə qayıdanda təkrar oynamır

const VERT = 'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
// box: [sol, sağ, aşağı] sahəsinin içi 1, kənarları yumşaq
// plate=1: tökülmə videosu boş fon kadrı (b) ilə müqayisə edilir – bulanıq düşən məhsullar təbii qalır
const FRAG = `precision highp float;varying vec2 v;uniform sampler2D t,b;uniform float top,op,s,plate,grow,sharp;uniform vec2 off;uniform vec4 view;uniform vec3 hole,foot;
vec4 key(vec2 u){if((u.x>.85&&u.y>.915))return vec4(0.);
vec3 c=texture2D(t,u).rgb;vec2 p=vec2(${(1 / VIDEO.w).toFixed(6)},${(1 / VIDEO.h).toFixed(6)});
vec3 n=(texture2D(t,u+vec2(p.x,0.)).rgb+texture2D(t,u-vec2(p.x,0.)).rgb+texture2D(t,u+vec2(0.,p.y)).rgb+texture2D(t,u-vec2(0.,p.y)).rgb)*.25;
float still=1.-smoothstep(.0,.12,c.g-max(c.r,c.b));c=clamp(c+(c-n)*mix(.55,sharp*still,plate),0.,1.);float d=c.g-max(c.r,c.b);float a;vec3 f;
if(plate>.5){vec3 k=texture2D(b,u).rgb;float dk=max(k.g-max(k.r,k.b),.2);a=clamp((1.-d/dk-.06)/.9,0.,1.);f=clamp(c-(1.-a)*k,0.,a);f.g=min(f.g,max(f.r*mix(.85,.92,smoothstep(.9,1.,a)),f.b));}
else{a=1.-smoothstep(.09,.28,d);if(d>.015)c.g=max(c.r,c.b)+.015;f=c*a;}
return vec4(f,a)*op*smoothstep(0.,.08,u.y*step(.5,plate)+1.-step(.5,plate));}
// səhnə ekranın tam enindədir: video kənarlara doğru tədricən enləndirilir (mərkəz dəyişmir, təkrar yoxdur)
float box(vec3 r,float x,float y){return (1.-smoothstep(r.z-3.,r.z+3.,y))*smoothstep(r.x-3.,r.x+3.,x)*(1.-smoothstep(r.y-3.,r.y+3.,x));}
void main(){vec2 w=v*view.xy+view.zw;float half_=view.x*.5;
if(half_>.5){float x=w.x-.5;float q=x/half_;w.x=.5+x-sign(x)*min(half_-.5,.45*half_)*q*q;}
vec2 u=(w-off)/s;
if(u.x<0.||u.x>1.||u.y<0.||u.y>1.||w.y<top||w.y>${(FLOOR / VIDEO.h).toFixed(4)})discard;
vec4 col=key(u);
// təpə gümbəz şəklində böyüyür
if(grow>=0.){float x=w.x*1280.,y=w.y*720.;float line=mix(660.,-120.,grow)+.0016*(x-645.)*(x-645.)+14.*sin(x*.07)+9.*sin(x*.19);col*=smoothstep(0.,36.,y-line);}
// uçuş anında videodakı qəhrəman kəsilir: yığına toxunmayan düz sahə və (lazımdırsa) ayaqqabı üçün dar çıxıntı
float x=u.x*1280.,y=u.y*720.;
if(hole.z>0.)col*=1.-box(hole,x,y);
if(foot.z>0.)col*=1.-box(foot,x,y);
gl_FragColor=col;}`;

function setup(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl');
  if (!gl) return null;
  const prog = gl.createProgram()!;
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    gl.attachShader(prog, s);
  }
  gl.linkProgram(prog);
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const p = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(p);
  gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
  // 0-cı tekstura – cari kadr, 1-ci – tökülmə videosunun boş fon kadrı
  for (const unit of [1, 0]) {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  }
  gl.uniform1i(gl.getUniformLocation(prog, 'b'), 1);
  const [top, op, scale, off, plate, view, grow, hole, foot] = ['top', 'op', 's', 'off', 'plate', 'view', 'grow', 'hole', 'foot'].map((n) => gl.getUniformLocation(prog, n));
  // sonra çəkilən kadr əvvəlkinin üstünə düşür
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const sharpLoc = gl.getUniformLocation(prog, 'sharp');
  return {
    setSharpen: (amount: number) => gl.uniform1f(sharpLoc, amount),
    clear: () => {
      gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
      gl.clear(gl.COLOR_BUFFER_BIT);
    },
    setView: (x: number, y: number, zx: number, zy: number) => gl.uniform4f(view, x, y, zx, zy),
    setPlate: (video: HTMLVideoElement) => {
      gl.activeTexture(gl.TEXTURE1);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, video);
      gl.activeTexture(gl.TEXTURE0);
    },
    draw: (video: TexImageSource, cut: number, opacity: number, fit = NO_FIT, usePlate = false, growth = -1, cutout: Rect[] = []) => {
      gl.uniform3f(hole, ...(cutout[0] ?? NO_RECT));
      gl.uniform3f(foot, ...(cutout[1] ?? NO_RECT));
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, video);
      gl.uniform1f(plate, usePlate ? 1 : 0);
      gl.uniform1f(grow, growth);
      gl.uniform1f(top, cut);
      gl.uniform1f(op, opacity);
      gl.uniform1f(scale, fit.scale);
      gl.uniform2f(off, fit.x / VIDEO.w, fit.y / VIDEO.h);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
  };
}

export function HeroIntro() {
  const [show, setShow] = useState(() => !played);
  const rootRef = useRef<HTMLDivElement>(null);
  const advanceRef = useRef<() => void>(() => {});
  const stageRef = useRef<HTMLCanvasElement>(null);
  const heroRef = useRef<HTMLCanvasElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (!show) return;
    const root = rootRef.current, stage = stageRef.current, hero = heroRef.current, video = videoRef.current;
    if (!root || !stage || !hero || !video) return;
    let raf = 0, timeout = 0, liftAt = 0, fadeAt = 0, started = false, over = false;
    const end = () => {
      if (over) return;
      over = true;
      played = true;
      setShow(false);
    };
    const gfx = setup(stage);
    const ctx = hero.getContext('2d');
    const net = (navigator as { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
    const slow = !!net && (net.saveData || /2g|3g/.test(net.effectiveType ?? ''));
    const touch = window.matchMedia('(pointer: coarse)').matches;
    if (!gfx || !ctx || slow || prefersReducedMotion() || window.scrollY > 40) {
      timeout = window.setTimeout(end, 0);
      return () => window.clearTimeout(timeout);
    }
    let progress = 0, armed = false, released = false;
    const push = (amount: number) => { progress = Math.min(1, Math.max(0, progress + amount)); };
    advanceRef.current = () => push(1);
    /** videonu sürüşdürmə nisbətinə qədər oynadır; qəhrəman tam çıxandan sonra sərbəst buraxır */
    const drive = () => {
      if (!armed) { armed = true; video.currentTime = SCRUB.from; window.clearTimeout(timeout); }
      if (!released && progress >= 1 && video.currentTime >= SCRUB.full - 0.06) {
        released = true;
        timeout = window.setTimeout(end, 12000);
      }
      const target = SCRUB.from + progress * (SCRUB.full - SCRUB.from);
      const play = released || video.currentTime < target - 0.03;
      // geri sürüşdürəndə video da geri qayıdır: kiçik addımlarla geriyə sarınır
      const rewind = !released && video.currentTime > target + 0.05;
      if (rewind && !video.seeking) video.currentTime = Math.max(target, video.currentTime - Math.max(1 / 12, (video.currentTime - target) * 0.3));
      // uçuş bir az sürətli keçir
      video.playbackRate = released ? 1.4 : Math.min(2.5, Math.max(0.6, (target - video.currentTime) * 4));
      if (play && video.paused && !video.ended) video.play().catch(() => {}); // pause() ilə kəsilməsi xəta deyil
      if (!play && !video.paused) video.pause();
      // yazı ortadadır, ona görə yalnız qəhrəman hələ çıxmağa başlamayanda göstərilir
      root.classList.toggle('is-waiting', !released && video.paused && !video.seeking && progress < 0.08);
    };
    const id = getMascot();
    const intro = INTROS[id];
    const sheets = CLIPS.map((clip) => Object.assign(new Image(), { src: `${MASCOTS[id].sheets}/${clip}.webp` }));

    // səhnə başlığın altında, aşağı kənara söykənir; dar ekranda yanlardan kəsilir
    let box = { left: 0, top: 0, k: 1 };
    const layout = () => {
      const w = root.clientWidth, h = root.clientHeight;
      const width = Math.min((h * VIDEO.w) / FLOOR, w * 1.35);
      const k = width / VIDEO.w;
      box = { left: (w - width) / 2, top: h - FLOOR * k, k };
      // ekranın həqiqi piksel ölçüsündə çəkilir
      const ratio = Math.min(window.devicePixelRatio, 2560 / w, touch ? 1.5 : 3);
      stage.width = Math.round(w * ratio);
      stage.height = Math.round(h * ratio);
      aim(1);
    };
    /** kamera: 1 – adi görünüş; böyük qiymətdə alt-mərkəzə nisbətən yaxınlaşdırır */
    const aim = (zoom: number) => {
      const w = root.clientWidth, h = root.clientHeight;
      const k = box.k * zoom, width = VIDEO.w * k;
      gfx.setView(w / width, h / (VIDEO.h * k), -(w - width) / 2 / width, -(h - FLOOR * k) / (VIDEO.h * k));
    };
    /** videonun yuxarısı ekranın başına çatması üçün lazım olan yaxınlaşdırma (geniş ekranda 1) */
    const pourZoom = (since: number) => {
      // 0.9: videonun yumşaq yuxarı kənarı da ekrandan kənarda qalsın
      const near = box.top > 0 ? root.clientHeight / (FLOOR * box.k * 0.9) : 1;
      const t = Math.min(1, Math.max(0, since / ZOOM_OUT_MS));
      // başlanğıcda və sonda sürət sıfırdır; qüvvət üstü ilə – uzaqlaşma gözə bərabər görünür
      return near ** (1 - t * t * t * (t * (t * 6 - 15) + 10));
    };

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      // video tam hazır olmadan başlanmır ki, ortada donma olmasın
      if (!started) {
        if (video.readyState < 3 || video.seeking || sheets.some((s) => !s.complete || !s.naturalWidth)) return;
        started = true;
        window.clearTimeout(timeout);
        timeout = window.setTimeout(end, 20000);
        video.currentTime = POUR_FROM;
        video.play().catch(end);
      }
      if (!fadeAt && video.currentTime >= POUR_TO) {
        fadeAt = now;
        video.pause();
      }
      aim(pourZoom(fadeAt ? now - fadeAt : 0));
      if (!liftAt && fadeAt && now - fadeAt >= SETTLE_MS) drive();
      if (!liftAt && released && (video.currentTime >= LIFT || video.ended)) {
        liftAt = now;
        video.pause(); // qəhrəman artıq ayrıca çəkilir, videoda yalnız yığın qalır
        root.classList.add('is-lifting');
      }
      gfx.clear();
      gfx.draw(video, 0, 1, NO_FIT, false, -1, liftAt ? intro.cut : undefined);
      if (!liftAt) return;

      const t = Math.min(1, (now - liftAt) / FLIGHT_MS);
      const target = document.querySelector('.marti__canvas')?.getBoundingClientRect();
      if (!target) { if (t === 1) end(); return; }
      const base = root.getBoundingClientRect();
      const { hero: at, land } = intro;
      const from = { x: base.left + box.left + at.x * box.k, y: base.top + box.top + at.y * box.k, w: at.w * box.k };
      const to = { x: target.left + target.width / 2, y: target.top + target.height / 2, w: target.width * land };
      const e = t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
      const width = from.w + (to.w - from.w) * e;
      const height = (width * at.h) / at.w;
      // qövs: yuxarıdan keçir; başlığın düymələrinin üstünə çıxmır
      const mid = { x: (from.x + to.x) / 2, y: Math.min(from.y, to.y) - 40 };
      const x = (1 - e) ** 2 * from.x + 2 * (1 - e) * e * mid.x + e ** 2 * to.x;
      const y = Math.max(base.top + height / 2, (1 - e) ** 2 * from.y + 2 * (1 - e) * e * mid.y + e ** 2 * to.y);
      Object.assign(hero.style, {
        display: 'block', width: `${width}px`,
        transform: `translate3d(${x - width / 2}px, ${y - height / 2}px, 0) rotate(${(Math.sin(Math.PI * t) * 8).toFixed(1)}deg)`
      });
      const n = Math.min(CLIPS.length * SHEET.frames - 1, Math.floor(t * CLIPS.length * SHEET.frames));
      const sheet = sheets[Math.floor(n / SHEET.frames)], f = n % SHEET.frames;
      const { w, h } = SHEET.cell;
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(sheet, (f % SHEET.cols) * w, Math.floor(f / SHEET.cols) * h, w, h, 0, 0, w, h);
      if (t === 1) end();
    };

    layout();
    window.addEventListener('resize', layout);
    // istifadəçi gözləmək istəməsə: sürüşdürmə və ya Esc girişi bağlayır
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') end(); };
    window.addEventListener('keydown', onKey);
    // giriş bitənədək səhifə sürüşmür: sürüşdürmə qəhrəmanı yığından çıxarır
    let touchY = 0;
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey) return; // böyütmə
      if (!started) { end(); return; }
      e.preventDefault();
      push((e.deltaY * (e.deltaMode === 1 ? 33 : 1)) / WHEEL_FULL);
    };
    const onTouchStart = (e: TouchEvent) => { touchY = e.touches[0].clientY; };
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length > 1 || (e.target as Element).closest('.marti')) return;
      if (!started) { end(); return; }
      e.preventDefault();
      const y = e.touches[0].clientY;
      push((touchY - y) / (window.innerHeight * 0.5));
      touchY = y;
    };
    const onScrollKey = (e: KeyboardEvent) => {
      const step = ['ArrowDown', 'PageDown', ' '].includes(e.key) ? 0.25 : ['ArrowUp', 'PageUp'].includes(e.key) ? -0.25 : 0;
      if (!step || (e.target as Element).closest('input, button, a, textarea')) return;
      e.preventDefault();
      push(step);
    };
    // başlıqdakı keçidlə səhifə aşağı gedərsə giriş bağlanır
    const onScroll = () => { if (window.scrollY > 40) end(); };
    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: false });
    window.addEventListener('keydown', onScrollKey);
    window.addEventListener('scroll', onScroll, { passive: true });
    video.addEventListener('error', end);
    video.muted = true;
    video.src = intro.src;
    video.currentTime = POUR_FROM;
    // iPhone videonu oynatmayınca yükləmir: səssiz qısa oynatma yüklənməni başladır
    if (touch) {
      video.play().then(() => {
        if (started) return;
        video.pause();
        video.currentTime = POUR_FROM;
      }).catch(() => {});
    }
    // video yüklənməsə səhifə örtülü qalmasın
    timeout = window.setTimeout(end, LOAD_MS);
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(timeout);
      window.removeEventListener('resize', layout);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('keydown', onScrollKey);
      window.removeEventListener('scroll', onScroll);
      video.removeEventListener('error', end);
      // giriş bağlananda yarımçıq yükləmə dayandırılır ki, səhifənin qalanına mane olmasın
      video.pause();
      video.removeAttribute('src');
      video.load();
    };
  }, [show]);

  if (!show) return null;

  return (
    <div ref={rootRef} className="intro">
      <video ref={videoRef} muted playsInline preload="auto" aria-hidden="true" />
      <canvas ref={stageRef} className="intro__stage" aria-hidden="true" />
      <canvas ref={heroRef} className="intro__hero" width={SHEET.cell.w} height={SHEET.cell.h} aria-hidden="true" />
      <button type="button" className="intro__hint" onClick={() => advanceRef.current()}>
        Aşağı sürüşdürün
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
      </button>
    </div>
  );
}
