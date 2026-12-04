'use client';

import { useEffect, useRef, useState } from 'react';
import { prefersReducedMotion } from '@/hooks/useReducedMotion';

/**
 * Sayt açılanda giriş animasiyası: əvvəl məhsullar tökülüb yığın olur (pour.mp4), sonra qəhrəman məhsul yığınından çıxır, sonra yığından ayrılıb
 * sağ yuxarıya – maskotun yerinə – uçur. Video yaşıl fonludur, fon WebGL ilə şəffaf edilir.
 */
const VIDEO = { w: 1280, h: 720 };
const FLOOR = 598;          // ön sıranın dibi ekranın alt kənarıdır: altda boş zolaq qalmır, tək diyirlənənlər yarımçıq görünür
const START = 0.6;          // videonun ilk hərəkətsiz hissəsi buraxılır
const POUR_FROM = 0.1;      // tökülmə videosu: ilk boş kadr buraxılır
const GROW_FROM = 0.8;      // tökülmə videosunun bu anından təpə kəskin videodan aşağıdan yuxarı böyüyür…
const GROW_TO = 2.7;        // …və bu anda tam yığılır (tökülmə videosunun bulanıq təpəsi görünmür)
const FADE_MS = 350;        // iki videonun yumşaq keçidi
/** tökülmə videosunun yığını əsas videodakı ilə üst-üstə düşsün: miqyas və sürüşmə (video pikseli) */
const POUR_FIT = { scale: 0.945, x: 36, y: 32 };
const NO_FIT = { scale: 1, x: 0, y: 0 };
const LIFT = 6.25;          // bu andan qəhrəman ayrıca uçur
const FLIGHT_MS = 1500;
const PILE_TOP = 458;       // uçuşdan sonra videodan yalnız bu sətirdən aşağısı (yığın) göstərilir
const HERO = { x: 644.5, y: 251, w: 401, h: 452 }; // LIFT anında qəhrəmanın xanası (video pikseli)
const FLY = { cell: { w: 320, h: 360 }, cols: 8, frames: 23, fps: 24 };

let played = false;         // sayt daxilində ana səhifəyə qayıdanda təkrar oynamır

const VERT = 'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
// plate=1: tökülmə videosu boş fon kadrı (b) ilə müqayisə edilir – bulanıq düşən məhsullar təbii qalır
const FRAG = `precision highp float;varying vec2 v;uniform sampler2D t,b;uniform float top,op,s,plate,grow;uniform vec2 off;uniform vec4 view;
vec4 key(vec2 u){if((u.x>.85&&u.y>.915))return vec4(0.);
vec3 c=texture2D(t,u).rgb;vec2 p=vec2(${(1 / VIDEO.w).toFixed(6)},${(1 / VIDEO.h).toFixed(6)});
vec3 n=(texture2D(t,u+vec2(p.x,0.)).rgb+texture2D(t,u-vec2(p.x,0.)).rgb+texture2D(t,u+vec2(0.,p.y)).rgb+texture2D(t,u-vec2(0.,p.y)).rgb)*.25;
c=clamp(c+(c-n)*.55*(1.-plate*.4),0.,1.);float d=c.g-max(c.r,c.b);float a;vec3 f;
if(plate>.5){vec3 k=texture2D(b,u).rgb;float dk=max(k.g-max(k.r,k.b),.2);a=clamp((1.-d/dk-.22)/.7,0.,1.);f=clamp(c-(1.-a)*k,0.,a);f.g=min(f.g,max(f.r*mix(.62,.9,smoothstep(.9,1.,a)),f.b));}
else{a=1.-smoothstep(.09,.28,d);if(d>.015)c.g=max(c.r,c.b)+.015;f=c*a;}
return vec4(f,a)*op*smoothstep(0.,.08,u.y*step(.5,plate)+1.-step(.5,plate));}
// səhnə ekranın tam enindədir: video kənarlara doğru tədricən enləndirilir (mərkəz dəyişmir, təkrar yoxdur)
void main(){vec2 w=v*view.xy+view.zw;float half_=view.x*.5;
if(half_>.5){float x=w.x-.5;float q=x/half_;w.x=.5+x-sign(x)*min(half_-.5,.45*half_)*q*q;}
vec2 u=(w-off)/s;if(u.x<0.||u.x>1.||u.y<0.||u.y>1.||w.y<top||w.y>${(FLOOR / VIDEO.h).toFixed(4)})discard;
vec4 col=key(u);
// təpə gümbəz şəklində böyüyür
if(grow>=0.){float x=w.x*1280.,y=w.y*720.;float line=mix(660.,-120.,grow)+.0016*(x-645.)*(x-645.)+14.*sin(x*.07)+9.*sin(x*.19);col*=smoothstep(0.,36.,y-line);}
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
  const [top, op, scale, off, plate, view, grow] = ['top', 'op', 's', 'off', 'plate', 'view', 'grow'].map((n) => gl.getUniformLocation(prog, n));
  // sonra çəkilən kadr əvvəlkinin üstünə düşür
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  return {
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
    draw: (video: HTMLVideoElement, cut: number, opacity: number, fit = NO_FIT, usePlate = false, growth = -1) => {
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
    if (!gfx || !ctx || prefersReducedMotion() || window.scrollY > 40) {
      timeout = window.setTimeout(end, 0);
      return () => window.clearTimeout(timeout);
    }
    const sheet = new Image();
    sheet.src = '/brand/marti/fly.webp';

    // səhnə başlığın altında, aşağı kənara söykənir; dar ekranda yanlardan kəsilir
    let box = { left: 0, top: 0, k: 1 };
    const layout = () => {
      const w = root.clientWidth, h = root.clientHeight;
      const width = Math.min((h * VIDEO.w) / FLOOR, w * 1.8);
      const k = width / VIDEO.w;
      box = { left: (w - width) / 2, top: h - FLOOR * k, k };
      // ekranın həqiqi piksel ölçüsündə çəkilir
      const ratio = Math.min(window.devicePixelRatio, 2560 / w);
      stage.width = Math.round(w * ratio);
      stage.height = Math.round(h * ratio);
      gfx.setView(w / width, h / (VIDEO.h * k), -box.left / width, -box.top / (VIDEO.h * k));
    };

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      // hər iki video hazır olmadan başlanmır ki, ortada donma olmasın
      if (!started) {
        if (pour.readyState < 3 || video.readyState < 3 || pour.seeking || video.seeking) return;
        started = true;
        gfx.setPlate(pour); // ilk kadr boş fondur
        pour.currentTime = POUR_FROM;
        pour.play().catch(end);
      }
      if (!fadeAt && (pour.currentTime >= GROW_TO || pour.ended)) {
        fadeAt = now;
        pour.pause();
        video.play().catch(end);
      }
      const mix = fadeAt ? Math.min(1, (now - fadeAt) / FADE_MS) : 0;
      if (mix === 0) {
        // düşən məhsullar (tökülmə videosu) + onların altında böyüyən kəskin təpə (əsas videonun ilk kadrı)
        const p = Math.min(1, Math.max(0, (pour.currentTime - GROW_FROM) / (GROW_TO - GROW_FROM)));
        gfx.clear();
        gfx.draw(pour, 0, 1, POUR_FIT, true);
        if (p > 0) gfx.draw(video, 0, 1, NO_FIT, false, p);
        return;
      }
      if (!liftAt && video.currentTime >= LIFT) {
        liftAt = now;
        root.classList.add('is-lifting');
      }
      gfx.clear();
      if (mix < 1) gfx.draw(pour, 0, 1 - mix, POUR_FIT, true); // son düşənlər sönür
      gfx.draw(video, liftAt ? PILE_TOP / VIDEO.h : 0, 1);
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
    window.addEventListener('wheel', end, { passive: true });
    window.addEventListener('touchmove', end, { passive: true });
    for (const [el, from] of [[pour, 0], [video, START]] as const) {
      el.addEventListener('error', end);
      el.muted = true;
      el.currentTime = from;
    }
    // video yüklənməsə səhifə örtülü qalmasın
    timeout = window.setTimeout(end, 20000);
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(timeout);
      window.removeEventListener('resize', layout);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('wheel', end);
      window.removeEventListener('touchmove', end);
      video.removeEventListener('error', end);
      pour.removeEventListener('error', end);
    };
  }, [show]);

  if (!show) return null;

  return (
    <div ref={rootRef} className="intro">
      <video ref={pourRef} src="/brand/pour.mp4" muted playsInline preload="auto" aria-hidden="true" />
      <video ref={videoRef} src="/brand/intro.mp4" muted playsInline preload="auto" aria-hidden="true" />
      <canvas ref={stageRef} className="intro__stage" aria-hidden="true" />
      <canvas ref={heroRef} className="intro__hero" width={FLY.cell.w} height={FLY.cell.h} aria-hidden="true" />
      <button type="button" className="intro__skip" onClick={() => { played = true; setShow(false); }}>Keç ›</button>
    </div>
  );
}
