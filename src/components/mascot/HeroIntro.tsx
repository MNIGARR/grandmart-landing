'use client';

import { useEffect, useRef, useState } from 'react';
import { prefersReducedMotion } from '@/hooks/useReducedMotion';
import { getMascot } from '@/lib/mascot';
import { drawGirl, GIRL_CANVAS, GIRL_LIFT_MS, GIRL_SHEET, boyHole, girlTime } from './girlIntro';

/**
 * Sayt açılanda giriş animasiyası: əvvəl məhsullar tökülüb yığın olur (pour.mp4), sonra qəhrəman məhsul yığınından çıxır, sonra yığından ayrılıb
 * sağ yuxarıya – maskotun yerinə – uçur. Video yaşıl fonludur, fon WebGL ilə şəffaf edilir.
 */
const VIDEO = { w: 1280, h: 720 };
const FLOOR = 598;          // ön sıranın dibi ekranın alt kənarıdır: altda boş zolaq qalmır, tək diyirlənənlər yarımçıq görünür
const START = 0.6;          // videonun ilk hərəkətsiz hissəsi buraxılır
const POUR_FROM = 0.1;      // tökülmə videosu: ilk boş kadr buraxılır
/*
 * Tökülmədən əsas videoya keçid: tökülmə videosunun 76-cı kadrı ilə əsas videonun ilk kadrı arasında
 * hərəkət kompensasiyalı aralıq kadrlar (public/brand/morph) – hər məhsul öz yerinə sürüşür, kəsik görünmür.
 */
const POUR_TO = 76 / 24;
/** dar/hündür ekranda tökülmə yaxın plandan göstərilir; yalnız tökülmə bitəndən sonra bu müddətdə (ms) uzaqlaşır */
const ZOOM_OUT_MS = 2200;
const MORPH = { frames: 17, ms: 700, blendMs: 140 };
const SHARPEN = [2.2, 3.05] as const; // yığın oturduqca tökülmə kadrı tədricən itilənir ki, kəskinlik sıçramasın
/** tökülmə videosunun yığını əsas videodakı ilə üst-üstə düşsün: miqyas və sürüşmə (video pikseli) */
const POUR_FIT = { scale: 0.945, x: 35, y: 31 };
const NO_FIT = { scale: 1, x: 0, y: 0 };
const LIFT = 6.25;          // bu andan qəhrəman ayrıca uçur
const FLIGHT_MS = 1500;
/*
 * Yığın hazır olanda animasiya dayanır: istifadəçi aşağı sürüşdürdükcə qəhrəman yığından çıxır
 * (əsas videonun from–full hissəsi), tam çıxandan sonra isə özü uçur.
 */
const SCRUB = { from: 1.2, boyFull: 3.2, girlFull: 3.0 };
const WHEEL_FULL = 900;     // tam çıxış üçün lazım olan sürüşdürmə (px)
const HERO = { x: 644.5, y: 251, w: 401, h: 452 }; // LIFT anında qəhrəmanın xanası (video pikseli)
const FLY = { cell: { w: 320, h: 360 }, cols: 8, frames: 23, fps: 24 };

/** yükləmə bu müddətdə (ms) bitməsə giriş göstərilmir – səhifə örtülü qalmasın */
const LOAD_MS = 5000;

let played = false;         // sayt daxilində ana səhifəyə qayıdanda təkrar oynamır

const VERT = 'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
// plate=1: tökülmə videosu boş fon kadrı (b) ilə müqayisə edilir – bulanıq düşən məhsullar təbii qalır
const FRAG = `precision highp float;varying vec2 v;uniform sampler2D t,b;uniform float top,op,s,plate,grow,sharp;uniform vec2 off;uniform vec4 view,hole;
vec4 key(vec2 u){if((u.x>.85&&u.y>.915))return vec4(0.);
vec3 c=texture2D(t,u).rgb;vec2 p=vec2(${(1 / VIDEO.w).toFixed(6)},${(1 / VIDEO.h).toFixed(6)});
vec3 n=(texture2D(t,u+vec2(p.x,0.)).rgb+texture2D(t,u-vec2(p.x,0.)).rgb+texture2D(t,u+vec2(0.,p.y)).rgb+texture2D(t,u-vec2(0.,p.y)).rgb)*.25;
float still=1.-smoothstep(.0,.12,c.g-max(c.r,c.b));c=clamp(c+(c-n)*mix(.55,sharp*still,plate),0.,1.);float d=c.g-max(c.r,c.b);float a;vec3 f;
if(plate>.5){vec3 k=texture2D(b,u).rgb;float dk=max(k.g-max(k.r,k.b),.2);a=clamp((1.-d/dk-.06)/.9,0.,1.);f=clamp(c-(1.-a)*k,0.,a);f.g=min(f.g,max(f.r*mix(.85,.92,smoothstep(.9,1.,a)),f.b));}
else{a=1.-smoothstep(.09,.28,d);if(d>.015)c.g=max(c.r,c.b)+.015;f=c*a;}
return vec4(f,a)*op*smoothstep(0.,.08,u.y*step(.5,plate)+1.-step(.5,plate));}
// səhnə ekranın tam enindədir: video kənarlara doğru tədricən enləndirilir (mərkəz dəyişmir, təkrar yoxdur)
void main(){vec2 w=v*view.xy+view.zw;float half_=view.x*.5;
if(half_>.5){float x=w.x-.5;float q=x/half_;w.x=.5+x-sign(x)*min(half_-.5,.45*half_)*q*q;}
vec2 u=(w-off)/s;
if(u.x<0.||u.x>1.||u.y<0.||u.y>1.||w.y<top||w.y>${(FLOOR / VIDEO.h).toFixed(4)})discard;
vec4 col=key(u);
// təpə gümbəz şəklində böyüyür
if(grow>=0.){float x=w.x*1280.,y=w.y*720.;float line=mix(660.,-120.,grow)+.0016*(x-645.)*(x-645.)+14.*sin(x*.07)+9.*sin(x*.19);col*=smoothstep(0.,36.,y-line);}
// qız variantı: videodakı oğlanın yeri kəsilir, yığının yuvarlanması olduğu kimi qalır
if(hole.z>0.){float x=u.x*1280.,y=u.y*720.;float q=clamp(abs(x-(hole.x+hole.y)*.5)/((hole.y-hole.x)*.5),0.,1.2);float edge=hole.z-55.*q*q*q*q+7.*sin(x*.11)+5.*sin(x*.27);
  col*=1.-(1.-smoothstep(edge-5.,edge+5.,y))*smoothstep(hole.x-8.,hole.x+8.,x)*(1.-smoothstep(hole.y-8.,hole.y+8.,x));}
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
  const [top, op, scale, off, plate, view, grow, hole] = ['top', 'op', 's', 'off', 'plate', 'view', 'grow', 'hole'].map((n) => gl.getUniformLocation(prog, n));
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
    draw: (video: TexImageSource, cut: number, opacity: number, fit = NO_FIT, usePlate = false, growth = -1, cutout: [number, number, number] = [0, 0, 0]) => {
      gl.uniform4f(hole, cutout[0], cutout[1], cutout[2], 0);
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
  const pourRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (!show) return;
    const root = rootRef.current, stage = stageRef.current, hero = heroRef.current, video = videoRef.current, pour = pourRef.current;
    if (!root || !stage || !hero || !video || !pour) return;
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
    const girl = getMascot() === 'qiz';
    let progress = 0, armed = false, released = false;
    const full = () => (getMascot() === 'qiz' ? SCRUB.girlFull : SCRUB.boyFull);
    const push = (amount: number) => { progress = Math.min(1, Math.max(0, progress + amount)); };
    advanceRef.current = () => push(1);
    /** videonu sürüşdürmə nisbətinə qədər oynadır; qəhrəman tam çıxandan sonra sərbəst buraxır */
    const drive = () => {
      if (!armed) { armed = true; video.currentTime = SCRUB.from; window.clearTimeout(timeout); }
      if (!released && progress >= 1 && video.currentTime >= full() - 0.06) {
        released = true;
        timeout = window.setTimeout(end, 12000);
      }
      const target = SCRUB.from + progress * (full() - SCRUB.from);
      const play = released || video.currentTime < target - 0.03;
      // geri sürüşdürəndə video da geri qayıdır: kiçik addımlarla geriyə sarınır
      const rewind = !released && video.currentTime > target + 0.05;
      if (rewind && !video.seeking) video.currentTime = Math.max(target, video.currentTime - Math.max(1 / 12, (video.currentTime - target) * 0.3));
      // boy: uçuşa qədərki hərəkətsiz poza tez keçilir
      video.playbackRate = released ? (getMascot() === 'qiz' || liftAt ? 1 : 2) : Math.min(2.5, Math.max(0.6, (target - video.currentTime) * 4));
      if (play && video.paused && !video.ended) video.play().catch(() => {}); // pause() ilə kəsilməsi xəta deyil
      if (!play && !video.paused) video.pause();
      // yazı ortadadır, ona görə yalnız qəhrəman hələ çıxmağa başlamayanda göstərilir
      root.classList.toggle('is-waiting', !released && video.paused && !video.seeking && progress < 0.08);
    };
    const sheet = new Image();
    sheet.src = girl ? GIRL_SHEET : '/brand/marti/fly.webp';
    if (girl) {
      hero.width = GIRL_CANVAS.w;
      hero.height = GIRL_CANVAS.h;
    }

    const morph = Array.from({ length: MORPH.frames }, (_, i) => {
      const img = new Image();
      img.src = `/brand/morph/${String(i).padStart(2, '0')}.webp`;
      return img;
    });

    // qəhrəman uçanda videonun əvəzinə eyni yığının qəhrəmansız kadrı göstərilir (heç nə kəsilmir)
    const lowPile = new Image();
    lowPile.src = '/brand/morph/pile-low.webp';

    // səhnə başlığın altında, aşağı kənara söykənir; dar ekranda yanlardan kəsilir
    let box = { left: 0, top: 0, k: 1 };
    const layout = () => {
      const w = root.clientWidth, h = root.clientHeight;
      const width = Math.min((h * VIDEO.w) / FLOOR, w * 1.8);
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
      // hər iki video hazır olmadan başlanmır ki, ortada donma olmasın
      if (!started) {
        if (pour.readyState < 3 || video.readyState < 3 || pour.seeking || video.seeking || (girl && !sheet.complete) || ![...morph, lowPile].every((img) => img.complete && img.naturalWidth)) return;
        started = true;
        window.clearTimeout(timeout);
        timeout = window.setTimeout(end, 20000);
        gfx.setPlate(pour); // ilk kadr boş fondur
        pour.currentTime = POUR_FROM;
        pour.play().catch(end);
      }
      if (!fadeAt && (pour.currentTime >= POUR_TO || pour.ended)) {
        fadeAt = now;
        pour.pause();
        pour.currentTime = POUR_TO + 0.5 / 24;
      }
      gfx.setSharpen(Math.min(1, Math.max(0, (pour.currentTime - SHARPEN[0]) / (SHARPEN[1] - SHARPEN[0]))) * 0.55);
      aim(pourZoom(fadeAt ? now - fadeAt : 0));
      if (!fadeAt) {
        gfx.clear();
        gfx.draw(pour, 0, 1, POUR_FIT, true);
        return;
      }
      const passed = now - fadeAt;
      if (passed < MORPH.ms) {
        const at = (passed / MORPH.ms) * (MORPH.frames - 1), i = Math.floor(at);
        const blend = Math.min(1, passed / MORPH.blendMs);
        gfx.clear();
        if (blend < 1) gfx.draw(pour, 0, 1, POUR_FIT, true);
        gfx.draw(morph[i], 0, blend);
        if (at > i) gfx.draw(morph[i + 1], 0, blend * (at - i));
        return;
      }
      drive();
      if (girl) {
        const ms = girlTime(video.currentTime);
        gfx.clear();
        if (ms >= GIRL_LIFT_MS && !liftAt) {
          liftAt = now;
          root.classList.add('is-lifting');
        }
        gfx.draw(video, 0, 1, NO_FIT, false, -1, boyHole(video.currentTime));
        // uçuş video dayansa da davam edir
        const flying = liftAt ? GIRL_LIFT_MS + (now - liftAt) : ms;
        if (flying >= 0 && drawGirl({ ms: flying, root, canvas: hero, sheet, box, flightMs: FLIGHT_MS })) end();
        return;
      }
      if (!liftAt && video.currentTime >= LIFT) {
        liftAt = now;
        root.classList.add('is-lifting');
      }
      gfx.clear();
      gfx.draw(liftAt ? lowPile : video, 0, 1);
      if (!liftAt) return;

      const t = Math.min(1, (now - liftAt) / FLIGHT_MS);
      const target = document.querySelector('.marti__canvas')?.getBoundingClientRect();
      if (!target || !sheet.complete) { if (t === 1) end(); return; }
      const base = root.getBoundingClientRect();
      const from = { x: base.left + box.left + HERO.x * box.k, y: base.top + box.top + HERO.y * box.k, w: HERO.w * box.k };
      const to = { x: target.left + target.width / 2, y: target.top + target.height / 2, w: target.width };
      const e = t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
      const width = from.w + (to.w - from.w) * e;
      const height = (width * HERO.h) / HERO.w;
      // qövs: sağa-yuxarı; başlığın düymələrinin üstünə çıxmır
      const mid = { x: (from.x + to.x) / 2, y: Math.min(from.y, to.y) - 40 };
      const x = (1 - e) ** 2 * from.x + 2 * (1 - e) * e * mid.x + e ** 2 * to.x;
      const y = Math.max(base.top + height / 2, (1 - e) ** 2 * from.y + 2 * (1 - e) * e * mid.y + e ** 2 * to.y);
      Object.assign(hero.style, {
        display: 'block', width: `${width}px`,
        transform: `translate3d(${x - width / 2}px, ${y - height / 2}px, 0) rotate(${(Math.sin(Math.PI * t) * 24).toFixed(1)}deg)`
      });
      const span = FLY.frames - 1;
      const n = Math.floor(((now - liftAt) * FLY.fps) / 1000) % (span * 2);
      const f = n <= span ? n : span * 2 - n;
      const { w, h } = FLY.cell;
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(sheet, (f % FLY.cols) * w, Math.floor(f / FLY.cols) * h, w, h, 0, 0, w, h);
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
    for (const [el, from, src] of [[pour, 0, '/brand/pour.mp4'], [video, START, '/brand/intro.mp4']] as const) {
      el.addEventListener('error', end);
      el.muted = true;
      el.src = src;
      el.currentTime = from;
      // iPhone videonu oynatmayınca yükləmir: səssiz qısa oynatma yüklənməni başladır
      if (touch) {
        el.play().then(() => {
          if (started) return;
          el.pause();
          el.currentTime = from;
        }).catch(() => {});
      }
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
      pour.removeEventListener('error', end);
      // giriş bağlananda yarımçıq yükləmə dayandırılır ki, səhifənin qalanına mane olmasın
      for (const el of [pour, video]) {
        el.pause();
        el.removeAttribute('src');
        el.load();
      }
    };
  }, [show]);

  if (!show) return null;

  return (
    <div ref={rootRef} className="intro">
      <video ref={pourRef} muted playsInline preload="auto" aria-hidden="true" />
      <video ref={videoRef} muted playsInline preload="auto" aria-hidden="true" />
      <canvas ref={stageRef} className="intro__stage" aria-hidden="true" />
      <canvas ref={heroRef} className="intro__hero" width={FLY.cell.w} height={FLY.cell.h} aria-hidden="true" />
      <button type="button" className="intro__hint" onClick={() => advanceRef.current()}>
        Aşağı sürüşdürün
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
      </button>
    </div>
  );
}
