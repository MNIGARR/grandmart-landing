'use client';

import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from 'react';
import { MARK_FRAME, MARK_LEGS, MARK_TICK, MARK_VIEWBOX } from '@/data/logo-mark';
import { prefersReducedMotion } from '@/hooks/useReducedMotion';
import { getIntro, getIntroServer, INTRO_CANCEL, INTRO_READY, INTRO_WAIT, PULL_DELAY, subscribeIntro, type IntroVersion } from '@/lib/intro';

/**
 * Sayt açılanda giriş videosu: maskotlar kosmosdan Yerə enib Megastore-a gəlir. Video sürüşdürmə ilə idarə olunur
 * (aşağı – irəli, yuxarı – geri). Maskotlar marketin qapısına yaxınlaşanda görüntü temanın rənginə (ağ/qara) bulanıqlaşaraq
 * keçir və sayt həmin bulanıqlıqdan açılır. Sayt açılandan sonra səhifənin ən yuxarısında yuxarı sürüşdürəndə video
 * eyni bulanıqlıqdan geri qayıdır və arxaya oynayır. Bir neçə versiya var (bax: lib/intro.ts): "son" əsasdır, qalanları
 * başlıqdakı müvəqqəti siyahıdan seçilir.
 */
type Version = {
  src: { hd: string; sd: string };
  poster: string;
  /** videonun son kadrı (s): maskotlar marketin qapısındadır, boş rəflər görünmür */
  end: number;
  /** oğlan danışanda üstdən qoyulan köpük (yalnız köhnə videoda; yenisində köpük videonun özündədir) */
  talk?: [number, number];
  /** 16:9-dan enli video (en/hündürlük): kompüterdə bütöv görünür, yuxarı-aşağıda tünd zolaq qalır (intro.css: .intro--wide) */
  wide?: number;
  /**
   * hərəkətlərin bitdiyi anlar (s): hər sürüşdürmə videonu növbəti ana qədər özü oynadır (yuxarı – əvvəlkinə geri).
   * Yoxdursa, video sürüşdürməni addım-addım izləyir.
   */
  beats?: number[];
  /** hərəkətin sonunda dayananda video donmuş görünməsin: son anın ətrafında bu qədər (s) yavaşca irəli-geri "nəfəs alır" */
  idle?: number;
  /** telefonun dik ekranı üçün ayrıca şaquli (9:16) video: ekran bu nisbətdən (en/hündürlük) dar olanda onu oynayır */
  tall?: Omit<Version, 'tall' | 'wide' | 'talk'>;
};
/** bu nisbətdən (en/hündürlük) dar ekranda şaquli video göstərilir (intro.css ilə eyni) */
const TALL_BELOW = 0.7;
const VERSIONS: Record<IntroVersion, Version> = {
  son: { src: { hd: '/brand/intro3d-1080.mp4', sd: '/brand/intro3d-720.mp4' }, poster: '/brand/intro3-poster.webp', end: 10, wide: 2200 / 940,
    // robot yaxınlaşır · digərləri onun yanına gəlir · danışırlar · robot dünyanı skan edir · Yerə, marketin qarşısına enirlər · içəri (sayt)
    beats: [1.04, 2.04, 3.6, 6.28, 8.07],
    // telefonda: robot yaxınlaşır, digərləri gəlir · robot skan edir · dünyaya dönürlər, marketin yeri işarələnir · Yerə enirlər · qapıya gedib içəri girirlər (sayt)
    tall: { src: { hd: '/brand/intro4m-1080.mp4', sd: '/brand/intro4m-720.mp4' }, poster: '/brand/intro4m-poster.webp', end: 9, beats: [1.45, 2.25, 4.85, 6.05], idle: 0.32 } },
  yeni: { src: { hd: '/brand/intro2-1080.mp4', sd: '/brand/intro2-720.mp4' }, poster: '/brand/intro2-poster.webp', end: 10 },
  kohne: { src: { hd: '/brand/intro-1080.mp4', sd: '/brand/intro-720.mp4' }, poster: '/brand/intro-poster.webp', end: 10.4, talk: [2.55, 3.875] },
};
/** sürüşdürmə nisbəti: bu andan bulanıqlaşma başlayır; NEXT-dən sonra qalanı özü oynayır */
const BLUR_FROM = 0.86;
const AUTO_FROM = 0.9;
/** bütün video üçün lazım olan sürüşdürmə (px, siçan təkəri) */
const WHEEL_FULL = 2600;
/** videonun sürüşdürməyə çatma sürəti (ms): kiçik – daha sərt, böyük – daha yumşaq */
const SMOOTH_MS = 140;
/**
 * Köhnə videoda qız danışanda (3.875 s) ağ köpük çıxır, oğlan danışanda (2.55–3.875 s) çıxmır: həmin vaxt eyni köpük
 * videonun eyni yerinə (1920x1080 koordinatlarında) üstdən qoyulur – qızın köpüyü gələndə o artıq orada olur.
 */
const BUBBLE = 'M947 27C1116.6 27 1254 87 1254 161C1254 214 1185 259 1132 279L1175 332L1085 291C1041 293 995 295 947 295C893 295 852 293 826 289L740 338L770 283C703 263 640 215 640 161C640 87 777.4 27 947 27Z';
/** bulanıqlıqdan sayta keçid (ms; intro.css ilə eyni) */
const OUT_MS = 900;
/** səhifənin başında videonu geri açmaq üçün lazım olan yuxarı sürüşdürmə (px) – təsadüfi açılmasın */
const RETURN_PX = 80;
/** yükləmə bu müddətdə (ms) bitməsə giriş göstərilmir – səhifə örtülü qalmasın */
const LOAD_MS = 15000;
/** video tez yüklənsə də qarşılama ekranı bu qədər (ms) qalır – bir anlıq yanıb-sönməsin */
const SPLASH_MS = 2200;

let played = false; // sayt daxilində ana səhifəyə qayıdanda özü açılmır (yuxarı sürüşdürəndə açılır)
/** yüklənmiş videolar (blob) – ana səhifəyə qayıdanda və video geri açılanda yenidən yüklənmir */
const cached: Partial<Record<IntroVersion, string>> = {};
/** başlıqdakı düymə ilə istənən sonuncu oynatma (lib/intro.ts-dəki run) artıq göstərilib */
let shownRun = 0;
// səhifə yenilənəndə brauzer köhnə sürüşdürmə yerini bərpa etməsin – yoxsa giriş buraxılır
if (typeof window !== 'undefined' && window.location.pathname === '/' && !window.location.hash) window.history.scrollRestoration = 'manual';

/** giriş hazırda ekrandadırmı (maskot, slayd və s. üçün) */
export const introOpen = () => !!document.querySelector('.intro:not(.is-hidden)');

export function HeroIntro() {
  const { version, run } = useSyncExternalStore(subscribeIntro, getIntro, getIntroServer);
  // düymə basılanda giriş yenidən qurulur və seçilmiş versiya əvvəldən açılır
  return <Intro key={run} version={version} replay={run > shownRun} run={run} />;
}

function Intro({ version, replay, run }: { version: IntroVersion; replay: boolean; run: number }) {
  const { poster: POSTER, talk: TALK, wide: WIDE, tall: TALL } = VERSIONS[version];
  const [startOpen] = useState(() => !played || replay);
  const rootRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const ambientRef = useRef<HTMLCanvasElement>(null);
  const skipRef = useRef<() => void>(() => {});

  useEffect(() => {
    const root = rootRef.current, video = videoRef.current;
    if (!root || !video) return;
    // dik telefon ekranında şaquli video (varsa) – ölçü, hərəkətlər və kadr fərqlidir
    const tall = !!TALL && root.clientWidth / Math.max(1, root.clientHeight) < TALL_BELOW;
    const { src: SRC, end: END, beats: BEATS, idle: IDLE } = tall ? TALL : VERSIONS[version];
    const ar = tall ? 9 / 16 : WIDE ?? 16 / 9;
    const ambient = tall ? null : ambientRef.current?.getContext('2d');
    let drawnAt = -1;
    // kadr hazır olandan sonra (axtarış bitəndə) bulanıq fon yenidən çəkilir
    const redraw = () => { drawnAt = -1; };
    video.addEventListener('seeked', redraw);
    video.addEventListener('loadeddata', redraw);
    /** open – video ekrandadır; leaving – sayta keçid gedir; closed – sayt görünür */
    let mode: 'open' | 'leaving' | 'closed' = startOpen ? 'open' : 'closed';
    const bornAt = performance.now();
    let raf = 0, timeout = 0, last = 0, ready = false, loading = false, finish = false, upPx = 0, wantedAt = 0;
    /** yuxarı jest səhifə artıq başda dayananda başlayıb (aşağıdan sürətlə qalxanda ətalət videonu açmasın) */
    let fromTop = false, wheelAt = 0, wheelAbs = 0, wheelDir = 0, stepAt = 0;
    let target = 0, shown = 0; // sürüşdürmənin istədiyi və ekrandakı nisbət (0–1)
    let vel = 0; // hərəkətlərə bölünmüş videoda oynatma sürəti (nisbət/s, işarəli)
    let idlePhase = 0, wob = 0, wobDir = -1; // dayananda "nəfəs alma": faza (ms) və geri çəkilmə (s)
    let outShown = ''; // ekrana yazılmış --out
    let pending = 0; // video yüklənərkən istənən hərəkət (1/-1): hazır olan kimi oynayır, sürüşdürmə "itmir"
    let parked = false; // video yüklənməmiş səhifə aşağı sürüşdürülüb: yüklənən kimi video yuxarı çəkilib açılacaq
    const ctrl = new AbortController();
    shownRun = Math.max(shownRun, run);
    /** hərəkətlərin sonları (nisbət, 0–1): video yalnız bunlarda dayanır */
    const stops = BEATS ? [0, ...BEATS.map((b) => b / END), 1] : null;

    const close = () => {
      if (mode === 'closed') return;
      mode = 'closed';
      played = true;
      window.clearTimeout(timeout);
      root.classList.add('is-hidden');
      root.classList.remove('is-leaving', 'is-returning', 'is-loading');
      document.body.classList.add('is-arriving');
      window.setTimeout(() => document.body.classList.remove('is-arriving'), OUT_MS + 300);
    };
    /** görüntü tam bulanıqlaşıb temanın rənginə keçir, sonra örtük çəkilir */
    const leave = () => {
      if (mode !== 'open') return;
      mode = 'leaving';
      root.classList.add('is-leaving');
      timeout = window.setTimeout(close, OUT_MS);
    };
    /** video hələ yüklənir, istifadəçi isə səhifəni aşağı sürüşdürüb: giriş gizlənir, yükləmə davam edir, maskot gözlədir */
    const park = () => {
      parked = true;
      close();
      window.dispatchEvent(new Event(INTRO_WAIT));
      // çox uzun çəksə, gözləmə bitir (səhifə örtülməz)
      timeout = window.setTimeout(() => { if (!ready) unpark(true); }, LOAD_MS);
    };
    const unpark = (abort: boolean) => {
      if (!parked) return;
      parked = false;
      if (abort) ctrl.abort();
      window.dispatchEvent(new Event(INTRO_CANCEL));
    };
    /** video hazırdır: maskot aşağı uçur, ardınca video aşağıdan yuxarı çəkilir və giriş əvvəldən başlayır */
    const pullUp = () => {
      parked = false;
      window.clearTimeout(timeout);
      window.dispatchEvent(new Event(INTRO_READY));
      timeout = window.setTimeout(() => {
        if (mode !== 'closed') return;
        mode = 'open';
        shown = target = 0; vel = 0; finish = false;
        root.style.setProperty('--out', '0');
        root.classList.remove('is-hidden', 'is-leaving', 'is-returning');
        root.classList.add('is-pulling');
        window.setTimeout(() => root.classList.remove('is-pulling'), 900);
        window.scrollTo({ top: 0, behavior: 'instant' });
      }, PULL_DELAY);
    };
    /** sayt açıq ikən yuxarı sürüşdürəndə video sonundan (bulanıq, temanın rəngində) geri gəlir */
    const reopen = (): boolean => {
      if (mode !== 'closed' || !ready) return false;
      mode = 'open';
      shown = 1;
      // bulanıqlıqdan çıxış özü oynayır, sonra sürüşdürmə ilə geri gedir
      target = stops ? stops[stops.length - 2] : BLUR_FROM - 0.01;
      finish = false;
      root.style.setProperty('--out', '1');
      root.classList.remove('is-hidden', 'is-leaving');
      root.classList.add('is-returning');
      window.scrollTo({ top: 0, behavior: 'instant' });
      return true;
    };

    const push = (amount: number) => {
      if (!ready || mode !== 'open') return;
      target = Math.min(1, Math.max(0, target + amount));
      // maskotlar qapıya çatıb: marketə girişi özü tamamlayır
      if (amount > 0 && target >= AUTO_FROM) { target = 1; finish = true; }
      // geri sürüşdürəndə bulanıqlıqdan çıxış da özü tamamlanır
      if (amount < 0 && target > BLUR_FROM) target = BLUR_FROM - 0.01;
      if (amount < 0) finish = false;
    };
    /** növbəti (1) və ya əvvəlki (-1) hərəkətin sonuna qədər oynadır; oynayarkən təkrar sürüşdürmə bir hərəkət də əlavə edir */
    const step = (dir: number) => {
      if (!stops || mode !== 'open') return;
      if (!ready) { pending = dir; return; }
      const i = stops.findIndex((p) => p >= target - 1e-4);
      target = stops[Math.min(stops.length - 1, Math.max(0, i + dir))];
      // tərsinə dönəndə əvvəlki istiqamətdəki sürət dərhal sıfırlanır
      if (Math.sign(target - shown) !== Math.sign(vel)) vel = 0;
      finish = target === 1;
    };
    skipRef.current = () => { target = 1; leave(); };

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = last ? now - last : 16;
      last = now;
      if (!ready || mode === 'closed') return;
      if (stops) {
        // adi sürətlə oynayır (bir neçə hərəkət birdən istənibsə və ya geri gedəndə bir az tez): yumşaq başlayır,
        // hərəkətin sonuna yaxınlaşanda yavaşlayıb dayanır – kadr birdən donmur
        const dist = target - shown, gap = Math.abs(dist);
        const full = (Math.abs(dist) > 0.25 ? 1.8 : dist < 0 ? 1.5 : 1) / END;
        const want = gap < 1e-4 ? 0 : Math.sign(dist) * Math.min(full, Math.max(0.12 / END, Math.sqrt(2 * gap * 2.2 / END)));
        vel += (want - vel) * (1 - Math.exp(-dt / 160));
        const next = shown + vel * dt / 1000;
        // hədəfi keçmir
        if ((next - target) * Math.sign(dist) >= 0 || gap < 1e-4) { shown = target; vel = 0; } else shown = next;
      } else {
        shown += (target - shown) * (1 - Math.exp(-dt / SMOOTH_MS));
        if (Math.abs(target - shown) < 0.0005) shown = target;
      }
      let t = shown * END;
      // dayanıb: son an ətrafında yavaşca irəli-geri (donmuş kadr görünməsin); hərəkət başlayanda yumşaq sönür
      if (IDLE && stops && mode === 'open') {
        const resting = shown === target && target < 1;
        idlePhase = resting ? idlePhase + dt : 0;
        const want = resting ? IDLE * (1 - Math.cos((idlePhase / 2800) * 2 * Math.PI)) / 2 : 0;
        if (resting) wobDir = target === 0 ? 1 : -1; // başlanğıcda geriyə yer yoxdur – irəli
        wob = resting ? want : wob * Math.exp(-dt / 140);
        t = Math.min(END, Math.max(0, t + wobDir * wob));
      }
      // açar kadrlar sıxdır (hər 6 kadrda bir) – axtarış sürətlidir; əvvəlki bitməyibsə növbəti gözləyir
      if (!video.seeking && Math.abs(video.currentTime - t) > 1 / 48) video.currentTime = t;
      // --out yalnız dəyişəndə yazılır: hər kadr yazılan dəyişən bütün səhifənin üslubunu yenidən hesablatdırır
      const out = Math.min(1, Math.max(0, (shown - BLUR_FROM) / (1 - BLUR_FROM))).toFixed(3);
      if (out !== outShown) root.style.setProperty('--out', (outShown = out));
      // hərəkət bitib, növbəti sürüşdürmə gözlənilir
      root.classList.toggle('is-waiting', stops ? shown === target && target < 1 : target < 0.02);
      if (TALK) root.classList.toggle('is-talking', video.currentTime >= TALK[0] && video.currentTime < TALK[1]);
      // videonun örtmədiyi yer (telefonda yuxarı-aşağı, enli ekranda yanlar) onun öz bulanıq rəngləri ilə dolur
      if (ambient && drawnAt !== video.currentTime && !video.seeking) {
        drawnAt = video.currentTime;
        ambient.drawImage(video, 0, 0, ambient.canvas.width, ambient.canvas.height);
      }
      if (finish && shown >= 0.995) leave();
    };

    // video bütöv yüklənir (blob): sürüşdürəndə hər yerə dərhal keçmək olur, şəbəkə gözlənmir
    const fetchVideo = async () => {
      if (cached[version]) return cached[version];
      // ekranda videonun eni (cihaz pikseli; intro.css-dəki .intro__frame kimi): telefonda 720p bəs edir
      const w = root.clientWidth, h = root.clientHeight;
      const frameW = tall ? Math.max(w, h * ar) // ekranı tam örtür
        : w / h > (WIDE ? 1.587 : ar) ? Math.min(w, h * ar) : Math.min(Math.max(w, h * ar), Math.min(w, h * ar) * 1.12); // intro.css ilə eyni ölçü
      // yavaş bağlantıda (≤ 5 Mbit/s) böyük ekranda da yüngül versiya: giriş tez başlasın
      const downlink = (navigator as { connection?: { downlink?: number } }).connection?.downlink;
      const big = frameW * Math.min(window.devicePixelRatio, 2) > 1500 && !(downlink && downlink < 5);
      const res = await fetch(big ? SRC.hd : SRC.sd, { signal: ctrl.signal });
      if (!res.ok || !res.body) throw new Error('video');
      const total = Number(res.headers.get('content-length')) || 0;
      const reader = res.body.getReader();
      const parts: BlobPart[] = [];
      let got = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        parts.push(value);
        got += value.length;
        if (total) root.style.setProperty('--loaded', (got / total).toFixed(3));
      }
      return (cached[version] = URL.createObjectURL(new Blob(parts, { type: 'video/mp4' })));
    };
    const load = async () => {
      loading = true;
      video.src = await fetchVideo();
      await new Promise<void>((ok, fail) => {
        video.addEventListener('loadeddata', () => ok(), { once: true });
        video.addEventListener('error', () => fail(new Error('video')), { once: true });
      });
      // ilk açılışda qarşılama ekranı (loqo + mətn) tam oynasın, sonra video görünsün
      const hold = SPLASH_MS - (performance.now() - bornAt);
      if (mode === 'open' && !parked && hold > 0) await new Promise<void>((ok) => window.setTimeout(ok, hold));
      if (ctrl.signal.aborted) return;
      video.currentTime = mode === 'open' || parked ? 0 : END;
      ready = true;
      if (pending && mode === 'open') step(pending);
      pending = 0;
      // qarşılama ekranı kamera diafraqması kimi ortadan açılır, sonra video görünür
      if (root.classList.contains('is-loading') && mode === 'open' && !parked) {
        root.classList.add('is-opening');
        window.setTimeout(() => root.classList.remove('is-opening'), 2100);
      }
      root.classList.remove('is-loading');
      if (mode === 'open') window.clearTimeout(timeout);
      else if (parked) pullUp();
      // sayt açıq ikən yuxarı sürüşdürülüb, video indi hazırdır
      else if (window.scrollY <= 0 && performance.now() - wantedAt < 2500) reopen();
    };
    /** yükləmə alınmasa: giriş gedirsə sayt açılır, sonradan geri açılma olmur */
    const failed = () => { if (!ctrl.signal.aborted) { loading = false; close(); unpark(false); } };

    const net = (navigator as { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
    const slow = !!net && (net.saveData || /2g/.test(net.effectiveType ?? ''));
    const off = slow || prefersReducedMotion();
    if (mode === 'open') {
      // ünvanda bölmə varsa (#...), istifadəçi ora gedir – giriş göstərilmir (düymə ilə istənibsə göstərilir)
      const toSection = !replay && !!window.location.hash;
      if (!toSection) window.scrollTo({ top: 0, behavior: 'instant' });
      if (off || toSection) {
        mode = 'leaving';
        timeout = window.setTimeout(close, 0);
      } else {
        // arxa vərəqdə açılıbsa, vaxt vərəqə baxılandan sayılır
        const giveUp = () => {
          if (ready) return;
          if (document.hidden) timeout = window.setTimeout(giveUp, 1000);
          else { ctrl.abort(); close(); }
        };
        root.classList.add('is-loading');
        timeout = window.setTimeout(giveUp, LOAD_MS);
        load().catch(failed);
      }
    } else if (cached[version] && !off) load().catch(failed);
    raf = requestAnimationFrame(frame);

    /** sayt açıqdır, səhifənin başındayıq və istifadəçi yuxarı sürüşdürür: video geri açılır */
    const pull = (px: number) => {
      if (mode !== 'closed' || off || window.scrollY > 0 || !fromTop) { upPx = 0; return false; }
      upPx += px;
      if (upPx < RETURN_PX) return false;
      upPx = 0;
      wantedAt = performance.now();
      if (ready) return reopen();
      if (!loading) load().catch(failed);
      return false;
    };

    // giriş ekrandaykən səhifə sürüşmür: sürüşdürmə videonu irəli/geri aparır
    let touchY = 0, swipe = 0, ownTouch = false;
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey) return; // böyütmə
      const dy = e.deltaY * (e.deltaMode === 1 ? 33 : 1);
      // 250 ms fasilədən sonra gələn təkər hərəkəti yeni jestdir
      const now = performance.now();
      const fresh = now - wheelAt > 250;
      if (fresh) { fromTop = window.scrollY <= 0; upPx = 0; }
      wheelAt = now;
      if (mode === 'closed') { if (dy < 0 && pull(-dy)) e.preventDefault(); else if (dy > 0) upPx = 0; return; }
      e.preventDefault();
      // hərəkətlərə bölünmüş videoda bir jest (ətalət də daxil) – bir hərəkət
      if (stops) {
        // yeni jest: fasilədən sonra, istiqamət dəyişəndə, ətalət sönərkən qəfil güclənəndə (barmaq yenidən sürüşdürdü)
        // və ya hərəkət bitib dayanıbsa və təkər hələ də fırlanır (fasiləsiz fırlatmada video ilişib qalmasın)
        const abs = Math.abs(dy), dir = Math.sign(dy);
        const idle = shown === target && now - stepAt > 300;
        const again = fresh || dir !== wheelDir || (abs >= 8 && abs > wheelAbs * 1.6 && now - stepAt > 150) || (idle && abs >= 30);
        wheelAbs = abs;
        if (dir) wheelDir = dir;
        if (dir && again) { stepAt = now; step(dir); }
      } else push(dy / WHEEL_FULL);
    };
    const onTouchStart = (e: TouchEvent) => {
      touchY = e.touches[0].clientY; upPx = 0; swipe = 0; fromTop = window.scrollY <= 0;
      // küncdəki maskotu sürükləmək səhifəni sürüşdürmək deyil: video geri açılmasın
      ownTouch = !!(e.target as Element | null)?.closest?.('.marti');
    };
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length > 1 || ownTouch) return;
      const y = e.touches[0].clientY, dy = touchY - y;
      touchY = y;
      if (mode === 'closed') { if (dy < 0 && pull(-dy * 1.5)) e.preventDefault(); return; }
      e.preventDefault();
      if (!stops) { push(dy / (window.innerHeight * 2.4)); return; }
      // bir sürüşdürmə (barmaq qalxanadək) – bir hərəkət
      if (Math.abs(swipe) >= 40) return;
      swipe += dy;
      if (Math.abs(swipe) >= 40) step(Math.sign(swipe));
    };
    const onKey = (e: KeyboardEvent) => {
      if (mode === 'closed') {
        if (e.repeat || !['ArrowUp', 'PageUp', 'Home'].includes(e.key) || (e.target as Element).closest('input, textarea, select')) return;
        fromTop = window.scrollY <= 0;
        if (pull(RETURN_PX)) e.preventDefault();
        return;
      }
      if (e.key === 'Escape') { skipRef.current(); return; }
      const delta = ['ArrowDown', 'PageDown', ' '].includes(e.key) ? 0.1 : ['ArrowUp', 'PageUp'].includes(e.key) ? -0.1 : 0;
      if (!delta || (e.target as Element).closest('input, button, a, textarea')) return;
      e.preventDefault();
      if (stops) { if (!e.repeat) step(Math.sign(delta)); } else push(delta);
    };
    // başlıqdakı keçidlə səhifə aşağı gedərsə giriş bağlanır
    // video hələ yüklənirsə, giriş itmir: yüklənəndən sonra geri gəlir
    const onScroll = () => { if (mode === 'open' && window.scrollY > 40) { if (ready) close(); else park(); } };
    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: false });
    window.addEventListener('keydown', onKey);
    window.addEventListener('scroll', onScroll, { passive: true });

    return () => {
      if (parked) window.dispatchEvent(new Event(INTRO_CANCEL));
      ctrl.abort();
      cancelAnimationFrame(raf);
      window.clearTimeout(timeout);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('scroll', onScroll);
      video.removeEventListener('seeked', redraw);
      video.removeEventListener('loadeddata', redraw);
      video.removeAttribute('src');
      video.load();
    };
  }, [startOpen, version, run, replay, TALK, WIDE, TALL]);

  return (
    <div ref={rootRef} className={'intro' + (WIDE ? ' intro--wide' : '') + (TALL ? ' intro--tall' : '') + (startOpen ? ' is-loading' : ' is-hidden')}
      style={{ '--poster': `url(${POSTER})`, '--poster-tall': `url(${(TALL ?? VERSIONS[version]).poster})` } as CSSProperties}>
      {/* çərçivə videonun "cover" ölçüsündədir: köpük videodakı yerində qalır */}
      <canvas ref={ambientRef} className="intro__ambient" width={48} height={27} aria-hidden="true" />
      <div className="intro__frame">
        <video ref={videoRef} className="intro__video" muted playsInline preload="none"  aria-hidden="true" />
        {TALK && <svg className="intro__bubble" viewBox="0 0 1920 1080" aria-hidden="true"><path d={BUBBLE} /></svg>}
      </div>
      <span className="intro__veil" aria-hidden="true" />
      {/* video yüklənənədək qarşılama: loqo, hərf-hərf açılan ad və yüklənmə nöqtələri (ilk kadr – qalaktika və robot – yalnız video hazır olanda görünür) */}
      <div className="intro__loader" aria-hidden="true">
        <svg className="intro__logo" viewBox={MARK_VIEWBOX} preserveAspectRatio="xMidYMid meet">
          {/* footer-dakı loqo kimi: çərçivə çəkilir, ayaqlar yanır, "əla" işarəsi sol, sonra sağ qol uzanaraq çəkilir */}
          <rect className="intro__ghost" {...MARK_FRAME} />
          <path className="intro__ghost-tick" d={MARK_TICK} />
          <rect className="intro__frame2" pathLength={1} {...MARK_FRAME} />
          <path className="intro__legs" d={MARK_LEGS} />
          <path className="intro__tick" d={MARK_TICK} />
        </svg>
        <p className="intro__welcome">{[...'Megastore'].map((c, i) => <span key={i} style={{ '--k': i } as CSSProperties}>{c}</span>)}</p>
        <p className="intro__sub">Qəhrəmanlar hazırlanır<i>.</i><i>.</i><i>.</i></p>
      </div>
      {/* video başlayanda: kamera diafraqması – ortadan kənarlara 8 xətt, aralarında növbə ilə qırmızı və sarı pərlər, sonra mərkəzdən açılır */}
      <span className="intro__aperture" aria-hidden="true" />
      <span className="intro__bar" aria-hidden="true" />
      {/* düymə yox: sürüşdürməyi göstərən animasiyalı jest – kompüterdə siçan çarxı, telefonda barmaq sürüşməsi (klaviatura: ox / boşluq düymələri) */}
      <div className="intro__cue">
        <span className="sr-only">Davam etmək üçün sürüşdürün</span>
        <svg className="intro__cue-mouse" viewBox="0 0 28 44" aria-hidden="true"><rect className="intro__cue-body" x="2" y="2" width="24" height="40" rx="12" /><rect className="intro__cue-wheel" x="12.5" y="9" width="3" height="8" rx="1.5" /></svg>
        <span className="intro__cue-touch" aria-hidden="true"><i /></span>
        <svg className="intro__cue-arrows" viewBox="0 0 20 22" aria-hidden="true"><path d="m3 2 7 7 7-7" /><path d="m3 11 7 7 7-7" /></svg>
      </div>
      <button type="button" className="intro__skip" onClick={() => skipRef.current()}>Keç</button>
    </div>
  );
}
