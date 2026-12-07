'use client';

import { useEffect, useRef, useState } from 'react';
import { prefersReducedMotion } from '@/hooks/useReducedMotion';
import { getMascot, MASCOTS, phoneVideo, type MascotId } from '@/lib/mascot';

/**
 * Sayt açılanda giriş animasiyası (təsadüfi seçilən maskotun videosu): əvvəl simvollar tökülüb yığın olur, sonra istifadəçi sürüşdürdükcə maskot
 * yığından çıxır və uçmağa başlayır; uçuş ekranın sağ kənarında, sürüşdürmə zolağının yanında künc maskotunun yerində bitir.
 * Video yaşıl fonludur, fon WebGL ilə şəffaf edilir.
 */
/** videonun ölçüsü; floor – ön sıranın dibi (ekranın alt kənarına söykənir, altda boş zolaq qalmır); mark=false – küncdə su nişanı yoxdur */
interface Dims { w: number; h: number; floor: number; mark?: boolean }
const LAND: Dims = { w: 1280, h: 720, floor: 700 };
const PORTRAIT: Dims = { w: 720, h: 1280, floor: 1280, mark: false };
/** oğlanın 1080p videosu: yığının dibi ~940-cı piksel; ondan aşağısı ekranın altından çıxır */
const HD: Dims = { w: 1920, h: 1080, floor: 965, mark: false };
const POUR_FROM = 0.05;
/** dar/hündür ekranda tökülmə yaxın plandan göstərilir; yalnız tökülmə bitəndən sonra bu müddətdə (ms) uzaqlaşır */
const ZOOM_OUT_MS = 2200;
/** tökülmə bitəndən sonra sürüşdürmənin işə düşməsinə qədər fasilə (ms) */
const SETTLE_MS = 400;
const FLIGHT_MS = 1500;
const WHEEL_FULL = 900;     // tam çıxış üçün lazım olan sürüşdürmə (px)
/**
 * Hər maskotun öz videosu:
 * hero – LIFT anında qəhrəmanın xanası (video pikseli, mərkəz), uçuş kadrı ilə üst-üstə düşür;
 * cut – videodan qəhrəman kəsilən sahələr; aşağı xətt yığının üstündən keçməlidir, yoxsa əşyalar yarımçıq görünür;
 * land – uçuş kadrlarında qəhrəman duruş kadrlarından kiçikdirsə, sonda bu qədər böyüdülür;
 * pourTo – yığın hazırdır, animasiya dayanır (s);
 * scrub – istifadəçi sürüşdürdükcə qəhrəman yığından çıxır (videonun from–full hissəsi), sonra özü uçur;
 * lift – qəhrəman uçur: bu andan videodan ayrılıb sağ kənara öz uçuşunu davam etdirir (s);
 * key – yaşıl fonun şəffaflaşma həddi (fonun yaşılı solğundursa aşağı olur);
 * plate – videonun bu vaxtınadək (s) boş fon kadrı (0,05 s) ilə müqayisə edilir: bulanıq düşən əşyaların ətrafında yaşıl haşiyə qalmır.
 */
interface Intro { src: string; hero: { x: number; y: number; w: number; h: number }; cut: Rect[]; land: number; pourTo: number; scrub: { from: number; full: number }; lift: number; key: [number, number]; zoom?: number; sharpen?: number; plate?: number; video?: Dims; noFlight?: boolean; far?: number }
const INTROS: Record<MascotId, Intro> = {
  // 1080p video: qəhrəman videonun özündə yığından çıxıb uçur və yaxın planda qalır (noFlight – sprite uçuşu yoxdur, video bitəndə künc maskotu görünür)
  // far: tökülmə bitəndən sonra kamera bərabər uzaqlaşır – videoda yaxına uçan oğlan ekrana sığsın
  oglan: { src: '/brand/intro-oglan.mp4', hero: { x: 0, y: 0, w: 1, h: 1 }, cut: [], land: 1, pourTo: 2.3, scrub: { from: 3.3, full: 5.6 }, lift: 9.9, key: [0.09, 0.28], zoom: 0.9, plate: 2.0, video: HD, noFlight: true, far: 0.74 },
  qiz: { src: '/brand/intro-qiz.mp4', hero: { x: 793, y: 242, w: 446, h: 502 }, cut: [[530, 1060, 470]], land: 1, pourTo: 3.5, scrub: { from: 3.6, full: 5.0 }, lift: 6.72, key: [0.09, 0.28] },
  robot: { src: '/brand/intro-robot.mp4', hero: { x: 752, y: 256, w: 451, h: 507 }, cut: [[610, 900, 497]], land: 1.015, pourTo: 4.5, scrub: { from: 5.1, full: 6.4 }, lift: 7.45, key: [0.06, 0.22] }
};
/**
 * Telefon: portret video (720x1280). Qəhrəman videonun özündə yığından çıxıb uçur və havada qalır; sprite uçuşu yoxdur –
 * video bitəndə səhnə solur və künc maskotu görünür.
 */
const PHONE_INTRO: Intro = { src: '/brand/intro-phone.mp4', hero: { x: 0, y: 0, w: 1, h: 1 }, cut: [], land: 1, pourTo: 3.4, scrub: { from: 3.5, full: 6.3 }, lift: 9.8, key: [0.09, 0.28], video: PORTRAIT, noFlight: true };
/** uçuş kadrları, ardınca dönüb dayanma (hər ikisi 23 kadr, videonun davamıdır) */
const CLIPS = ['fly', 'flip'];
const SHEET = { cell: { w: 320, h: 360 }, cols: 8, frames: 23 };
/** yükləmə bu müddətdə (ms) bitməsə giriş göstərilmir – səhifə örtülü qalmasın */
const LOAD_MS = 12000;

const NO_FIT = { scale: 1, x: 0, y: 0 };
/** videodakı sahə: [sol, sağ, aşağı] (yuxarıdan aşağı xəttə qədər) */
type Rect = [number, number, number];
const NO_RECT: Rect = [0, 0, 0];

let played = false;         // sayt daxilində ana səhifəyə qayıdanda təkrar oynamır
// səhifə yenilənəndə brauzer köhnə sürüşdürmə yerini bərpa etməsin – yoxsa giriş buraxılır
if (typeof window !== 'undefined' && window.location.pathname === '/' && !window.location.hash) window.history.scrollRestoration = 'manual';

const VERT = 'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
// box: [sol, sağ, aşağı] sahəsinin içi 1, kənarları yumşaq
// plate=1: tökülmə videosu boş fon kadrı (b) ilə müqayisə edilir – bulanıq düşən məhsullar təbii qalır
const frag = (d: Dims) => `precision highp float;varying vec2 v;uniform sampler2D t,b;uniform float top,op,s,plate,grow,sharp,zf;uniform vec2 off,keyAt;uniform vec4 view;uniform vec3 hole,foot;
// pikselin qeyri-şəffaflığı (yaşıllıq nə qədər azdırsa, o qədər çox)
float solid(vec3 c){return 1.-smoothstep(keyAt.x,keyAt.y,c.g-max(c.r,c.b));}
vec4 key(vec2 u){${d.mark === false ? '' : 'if((u.x>.85&&u.y>.915))return vec4(0.);'}
vec3 c=texture2D(t,u).rgb;vec2 p=vec2(${(1 / d.w).toFixed(6)},${(1 / d.h).toFixed(6)});
vec3 n=(texture2D(t,u+vec2(p.x,0.)).rgb+texture2D(t,u-vec2(p.x,0.)).rgb+texture2D(t,u+vec2(0.,p.y)).rgb+texture2D(t,u-vec2(0.,p.y)).rgb)*.25;
float still=1.-smoothstep(.0,.12,c.g-max(c.r,c.b));
// kənar təmizliyi: ətrafdakı 8 nöqtə – yaxında (2 px) fon varmı, içəridə (4,5 px) əşyanın öz rəngi nədir
float low=1.,choke=1.,sum=0.;vec3 inner=vec3(0.);
if(plate<.5){for(int i=0;i<8;i++){float g=float(i)*.785398;vec2 dir=vec2(cos(g),sin(g))*p;
  float near=solid(texture2D(t,u+dir*2.2).rgb);low=min(low,near);choke=min(choke,solid(texture2D(t,u+dir*1.3).rgb));
  vec3 q=texture2D(t,u+dir*4.5).rgb;float w=solid(q);w*=w*w*w;q.g=min(q.g,max(q.r,q.b));inner+=q*w;sum+=w;}}
float rim=1.-low;
c=clamp(c+(c-n)*mix(.55*(1.-rim)*(1.+sharp),sharp*still,plate),0.,1.);float d=c.g-max(c.r,c.b);float a;vec3 f;
if(plate>.5){vec3 k=texture2D(b,u).rgb;float dk=max(k.g-max(k.r,k.b),.2);a=clamp((1.-d/dk-.06)/.9,0.,1.);
// bulanıq kənarda şəffaflıq yuxarıdakı düsturla çox qiymətləndirilir (çəhrayı/qırmızı əşyada yaşıl qalır): yaxındakı bütöv piksellərdən əşyanın rəngi tapılır, şəffaflıq ona görə yenidən hesablanır
vec3 o=vec3(0.);float mt=0.;
if(a>.02){float ws=0.,wa=0.,lo=1.;
for(int i=0;i<8;i++){float g=float(i)*.785398;vec2 dir=vec2(cos(g),sin(g))*p;
for(int j=0;j<3;j++){vec2 q=u+dir*(j==0?10.:(j==1?26.:56.));
vec3 sm=texture2D(t,q).rgb;vec3 kq=texture2D(b,q).rgb;
float sa=clamp(1.-(sm.g-max(sm.r,sm.b))/max(kq.g-max(kq.r,kq.b),.2),0.,1.);lo=min(lo,sa);
float w=sa*sa;w*=w*w;o+=(sm-(1.-sa)*kq)*w;wa+=sa*w;ws+=w;}}
if(lo<.9&&ws>.1){o=clamp(o/wa,0.,1.);o.g=min(o.g,max(o.r,o.b)*.95);vec3 ok=o-k;float den=dot(ok,ok);
mt=clamp((d-(o.g-max(o.r,o.b))-.04)/.2,0.,1.);
if(den>.05)a=mix(a,clamp(dot(c-k,ok)/den,0.,a),mt);else mt=0.;}else mt=0.;}
// kənarın rəngi əşyanın öz rəngindən götürülür (yaşıl çıxılanda yaranan bənövşəyi/tünd ləkə qalmasın); çox zəif iz atılır
f=mix(clamp(c-(1.-a)*k,0.,a),a*o,mt*.7);float a2=clamp((a-.1)/.9,0.,1.);f*=a>.001?a2/a:0.;a=a2;f.g=min(f.g,max(f.r*mix(.85,.92,smoothstep(.9,1.,a)),f.b));}
else{a=solid(c);
// kənar təxminən 1 px içəri çəkilir
a=smoothstep(.12,.95,mix(a,min(a,choke),.8));
if(d>.015)c.g=max(c.r,c.b)+.015;
// haşiyədəki yaşılımtıl rəng əşyanın daxili rəngi ilə əvəz olunur; nazik hissələrdə yalnız yaşıl azaldılır
c.g=mix(c.g,min(c.g,max(c.r*.84,c.b)),rim);
if(sum>.3)c=mix(c,inner/sum,rim*.85);
f=c*a;}
return vec4(f,a)*op*smoothstep(0.,.08,u.y*step(.5,plate)+1.-step(.5,plate));}
// səhnə ekranın tam enindədir: video kənarlara doğru tədricən enləndirilir (mərkəz dəyişmir, təkrar yoxdur);
// uzaqlaşanda (zf<1) enləndirmə əsas görünüşə görə qalır – bütün şəkil eni və hündürlüyü ilə bərabər kiçilir
float box(vec3 r,float x,float y){return (1.-smoothstep(r.z-3.,r.z+3.,y))*smoothstep(r.x-3.,r.x+3.,x)*(1.-smoothstep(r.y-3.,r.y+3.,x));}
void main(){vec2 w=v*view.xy+view.zw;float half_=view.x*.5*min(zf,1.);
if(half_>.5){float x=w.x-.5;float c=min(half_-.5,.45*half_);float ax=abs(x);
w.x=.5+sign(x)*(ax<half_?ax-c*(ax/half_)*(ax/half_):half_-c+(ax-half_)*(1.-2.*c/half_));}
vec2 u=(w-off)/s;
if(u.x<0.||u.x>1.||u.y<0.||u.y>1.||w.y<top||w.y>${(d.floor / d.h).toFixed(4)})discard;
vec4 col=key(u);
// uzaqlaşanda videonun yan kənarları (yığın orada kəsilir) yumşaq itir
float fe=.06*clamp((1.-zf)*5.,0.,1.);if(fe>0.)col*=smoothstep(0.,fe,u.x)*smoothstep(0.,fe,1.-u.x);
// təpə gümbəz şəklində böyüyür
if(grow>=0.){float x=w.x*1280.,y=w.y*720.;float line=mix(660.,-120.,grow)+.0016*(x-645.)*(x-645.)+14.*sin(x*.07)+9.*sin(x*.19);col*=smoothstep(0.,36.,y-line);}
// uçuş anında videodakı qəhrəman kəsilir: yığına toxunmayan düz sahə və (lazımdırsa) ayaqqabı üçün dar çıxıntı
float x=u.x*${d.w}.,y=u.y*${d.h}.;
if(hole.z>0.)col*=1.-box(hole,x,y);
if(foot.z>0.)col*=1.-box(foot,x,y);
gl_FragColor=col;}`;

function setup(canvas: HTMLCanvasElement, d: Dims) {
  const gl = canvas.getContext('webgl');
  if (!gl) return null;
  const prog = gl.createProgram()!;
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, frag(d)]] as const) {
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
  const [top, op, scale, off, plate, view, grow, hole, foot, zf] = ['top', 'op', 's', 'off', 'plate', 'view', 'grow', 'hole', 'foot', 'zf'].map((n) => gl.getUniformLocation(prog, n));
  // sonra çəkilən kadr əvvəlkinin üstünə düşür
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const sharpLoc = gl.getUniformLocation(prog, 'sharp');
  return {
    setKey: ([lo, hi]: [number, number]) => gl.uniform2f(gl.getUniformLocation(prog, 'keyAt'), lo, hi),
    setSharpen: (amount: number) => gl.uniform1f(sharpLoc, amount),
    clear: () => {
      gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
      gl.clear(gl.COLOR_BUFFER_BIT);
    },
    setView: (x: number, y: number, zx: number, zy: number, zoom: number) => { gl.uniform4f(view, x, y, zx, zy); gl.uniform1f(zf, zoom); },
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
      gl.uniform2f(off, fit.x / d.w, fit.y / d.h);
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
    const intro = phoneVideo() ? PHONE_INTRO : INTROS[getMascot()];
    const dims = intro.video ?? LAND;
    const gfx = setup(stage, dims);
    const ctx = hero.getContext('2d');
    const net = (navigator as { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
    // "3g" qiymətləndirməsi etibarsızdır (yaxşı internetdə də çıxır): yalnız qənaət rejimi və 2g
    const slow = !!net && (net.saveData || /2g/.test(net.effectiveType ?? ''));
    const touch = window.matchMedia('(pointer: coarse)').matches;
    // ünvanda bölmə varsa (#...), istifadəçi ora gedir – giriş göstərilmir
    if (!window.location.hash) window.scrollTo({ top: 0, behavior: 'instant' });
    if (!gfx || !ctx || slow || prefersReducedMotion() || window.location.hash) {
      timeout = window.setTimeout(end, 0);
      return () => window.clearTimeout(timeout);
    }
    let progress = 0, armed = false, released = false;
    const push = (amount: number) => { progress = Math.min(1, Math.max(0, progress + amount)); };
    advanceRef.current = () => push(1);
    /** videonu sürüşdürmə nisbətinə qədər oynadır; qəhrəman tam çıxandan sonra sərbəst buraxır */
    const drive = () => {
      if (!armed) { armed = true; video.currentTime = scrub.from; window.clearTimeout(timeout); }
      if (!released && progress >= 1 && video.currentTime >= scrub.full - 0.06) {
        released = true;
        timeout = window.setTimeout(end, 12000);
      }
      const target = scrub.from + progress * (scrub.full - scrub.from);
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
    const { scrub, pourTo } = intro;
    gfx.setKey(intro.key);
    gfx.setSharpen(intro.sharpen ?? 0);
    const sheets = CLIPS.map((clip) => Object.assign(new Image(), { src: `${MASCOTS[id].sheets}/${clip}.webp` }));

    // səhnə başlığın altında, aşağı kənara söykənir; dar ekranda yanlardan kəsilir
    let box = { left: 0, top: 0, k: 1 };
    const layout = () => {
      const w = root.clientWidth, h = root.clientHeight;
      // zoom: bu videoda qəhrəman və tökülən əşyalar başqalarından iri çəkilib – eyni ölçüyə salınır
      // telefonda üfüqi video yanlardan az kəsilir (tökülən əşyalar daha kiçik görünür)
      // portret video ekranın enini tutur (hündürlük artıqdırsa yuxarıdan kəsilir); üfüqi video hündürlüyə uyğunlaşır
      const fit = dims.w < dims.h ? w / dims.w : Math.min((h * dims.w) / dims.floor, w * (w <= 640 ? 1.02 : 1.35)) / dims.w;
      const k = fit * (intro.zoom ?? 1);
      const width = k * dims.w;
      box = { left: (w - width) / 2, top: h - dims.floor * k, k };
      // ekranın həqiqi piksel ölçüsündə çəkilir
      const ratio = Math.min(window.devicePixelRatio, 2560 / w, touch ? 1.5 : 3);
      stage.width = Math.round(w * ratio);
      stage.height = Math.round(h * ratio);
      aim(1);
    };
    /** kamera: 1 – adi görünüş; böyük qiymətdə alt-mərkəzə nisbətən yaxınlaşdırır, kiçikdə uzaqlaşdırır */
    const aim = (zoom: number) => {
      const w = root.clientWidth, h = root.clientHeight;
      const k = box.k * zoom, width = dims.w * k;
      gfx.setView(w / width, h / (dims.h * k), -(w - width) / 2 / width, -(h - dims.floor * k) / (dims.h * k), zoom);
    };
    /** tökülmə: videonun yuxarısı ekranın başına çatması üçün lazım olan yaxınlaşdırma (geniş ekranda 1); sonra intro.far-a qədər bərabər uzaqlaşır */
    const pourZoom = (since: number) => {
      // 0.9: videonun yumşaq yuxarı kənarı da ekrandan kənarda qalsın
      const near = box.top > 0 ? root.clientHeight / (dims.floor * box.k * 0.9) : 1;
      const t = Math.min(1, Math.max(0, since / ZOOM_OUT_MS));
      // başlanğıcda və sonda sürət sıfırdır; qüvvət üstü ilə – uzaqlaşma gözə bərabər görünür
      const far = intro.far ?? 1;
      return near * (far / near) ** (t * t * t * (t * (t * 6 - 15) + 10));
    };

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      // video tam hazır olmadan başlanmır ki, ortada donma olmasın
      if (!started) {
        if (video.readyState < 3 || video.seeking || sheets.some((s) => !s.complete || !s.naturalWidth)) return;
        started = true;
        root.classList.remove('is-loading');
        window.clearTimeout(timeout);
        timeout = window.setTimeout(end, 20000);
        if (intro.plate) gfx.setPlate(video); // bu anda ekranda boş fon kadrıdır
        video.currentTime = POUR_FROM;
        video.play().catch(end);
      }
      if (!fadeAt && video.currentTime >= pourTo) {
        fadeAt = now;
        video.pause();
      }
      aim(pourZoom(fadeAt ? now - fadeAt : 0));
      if (!liftAt && fadeAt && now - fadeAt >= SETTLE_MS) drive();
      if (!liftAt && released && (video.currentTime >= intro.lift || video.ended)) {
        liftAt = now;
        video.pause(); // qəhrəman artıq ayrıca çəkilir, videoda yalnız yığın qalır
        root.classList.add('is-lifting');
      }
      gfx.clear();
      gfx.draw(video, 0, 1, NO_FIT, !!intro.plate && video.currentTime < intro.plate, -1, liftAt ? intro.cut : undefined);
      if (!liftAt) return;
      if (intro.noFlight) { if (now - liftAt > 1100) end(); return; }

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
    // video yüklənməsə səhifə örtülü qalmasın; arxa vərəqdə açılıbsa, vaxt vərəqə baxılandan sayılır
    const giveUp = () => {
      if (started) return;
      if (document.hidden) timeout = window.setTimeout(giveUp, 1000);
      else end();
    };
    root.classList.add('is-loading');
    timeout = window.setTimeout(giveUp, LOAD_MS);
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
