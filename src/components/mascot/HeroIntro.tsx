'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { MARK_FRAME, MARK_LEGS, MARK_TICK, MARK_VIEWBOX } from '@/data/logo-mark';
import { prefersReducedMotion } from '@/hooks/useReducedMotion';
import { INTRO_CANCEL, INTRO_READY, INTRO_WAIT, PULL_DELAY } from '@/lib/intro';

/**
 * Sayt açılanda giriş videosu: maskotlar kosmosdan Yerə enib Megastore-a gəlir. Video sürüşdürmə ilə idarə olunur
 * (aşağı – irəli, yuxarı – geri). Maskotlar marketin qapısına yaxınlaşanda görüntü temanın rənginə (ağ/qara) bulanıqlaşaraq
 * keçir və sayt həmin bulanıqlıqdan açılır. Sayt açılandan sonra səhifənin ən yuxarısında yuxarı sürüşdürəndə video
 * eyni bulanıqlıqdan geri qayıdır və arxaya oynayır.
 */
type Version = {
  src: { hd: string; sd: string };
  poster: string;
  /** videonun son kadrı (s): maskotlar marketin qapısındadır, boş rəflər görünmür */
  end: number;
  /** 16:9-dan enli video (en/hündürlük): kompüterdə bütöv görünür, yuxarı-aşağıda tünd zolaq qalır (intro.css: .intro--wide) */
  wide?: number;
  /**
   * hərəkətlərin bitdiyi anlar (s): hər sürüşdürmə videonu növbəti ana qədər özü oynadır (yuxarı – əvvəlkinə geri).
   * Yoxdursa, video sürüşdürməni addım-addım izləyir.
   */
  beats?: number[];
  /** videonun üstündə hekayə danışan mətn: video bu aralıqda (s) olanda göstərilir */
  story?: StoryPart[];
  /** telefonun dik ekranı üçün ayrıca şaquli (9:16) video: ekran bu nisbətdən (en/hündürlük) dar olanda onu oynayır */
  tall?: Omit<Version, 'tall' | 'wide'>;
};
/**
 * Replikanın yeri (yalnız enli videoda): balonun mərkəzi videonun kadrına nisbətən faizlə (x – soldan, y – yuxarıdan).
 * to – danışan kadrdadırsa, onun yeri (eyni faizlərlə): quyruq həmin nöqtəyə tərəf dönür. Verilməsə quyruq danışanın öz tərəfinə
 * (kadrdan kənara) əyilir. Dik telefon videosunda yer CSS-dədir (intro.css: aspect-ratio < 0.7).
 */
type Place = { x: number; y: number; to?: { x: number; y: number } };
/** enli videonun ölçüsü: faizləri eyni vahidə gətirib quyruğun bucağını hesablamaq üçün */
const WIDE_W = 2200, WIDE_H = 940;
/**
 * lines: [an, danışan, mətn, kadrdan kənar, yer]. an – balonun açıldığı video saniyəsi (hərəkətlə eyni vaxtda); video dayanacaqda
 * dayanırsa, həmin parçanın bütün anları dayanacaqdan əvvəl olmalıdır. from isə ilk andan ~0.3 s tez olsun (balonlar əvvəlcədən qurulur).
 * 4-cü element 1: danışan kadrda görünmür (komikslərdəki kimi quyruq kadrın kənarına doğru olur).
 */
type StoryPart = { from: number; to: number; lines: [number, Who, string, (0 | 1)?, Place?][] };
/** telefon videosunda personajların dünyaya döndüyü an (s): replika onlarla birlikdə aşağı enir */
const TURN_AT = 2.9;
/** bu nisbətdən (en/hündürlük) dar ekranda şaquli video göstərilir (intro.css ilə eyni) */
const TALL_BELOW = 0.7;
/** videonun üstündə danışan personajlar: oğlan – Kapitan M, qız – MegaFlash, robot – MegaDost */
const WHO = { robot: 'MegaDost', oglan: 'Kapitan M', qiz: 'MegaFlash' } as const;
type Who = keyof typeof WHO;

/**
 * Komiks balonunun ölçüsü mətnə görə: mətn blokunu (sətirlərə bölünmüş halda) ölçür və onu içinə alan oval (ellips) hesablayır.
 * Qısa mətndə balon yumru, uzun mətndə daha uzanmış oval olur; içində artıq boşluq da, mətnin kənara çıxması da qalmır.
 * Ölçülər em ilə yazılır: ekran dəyişəndə balon şriftlə birlikdə düzgün miqyaslanır.
 */
function fitBubble(li: HTMLElement) {
  const t = li.querySelector('span');
  if (!t) return;
  const em = parseFloat(getComputedStyle(li).fontSize) || 16;
  // --wrap (intro.css): böyük ədəd – daha enli və alçaq balon
  const wrap = parseFloat(getComputedStyle(li).getPropertyValue('--wrap')) || 1.2;
  t.style.maxWidth = `${(Math.sqrt((t.textContent ?? '').length) * wrap).toFixed(2)}em`;
  li.style.scale = '1'; // giriş animasiyasının kiçiltməsi ölçməyə qarışmasın
  const range = document.createRange();
  range.selectNodeContents(t);
  const w = range.getBoundingClientRect().width / em, h = t.offsetHeight / em;
  li.style.scale = '';
  t.style.maxWidth = `${(w + 0.05).toFixed(2)}em`; // blok ən uzun sətrin eninə sıxılır – yoxsa mətn balonda sağa sürüşür
  // düzbucaqlının küncləri ellipsin içində qalsın deyə √2 (≈1,41) dəfədən bir az böyük
  // --side (intro.css): kiçik ədəd – balonun yanları daha çox kəsilir
  const side = parseFloat(getComputedStyle(li).getPropertyValue('--side')) || 1.46;
  li.style.width = `${(w * side + 0.8).toFixed(2)}em`;
  li.style.height = `${(h * 1.46 + 0.9).toFixed(2)}em`;
}
/**
 * replikalar (kompüter və telefon videosu ayrıdır: kadrlar fərqli vaxtlara düşür).
 * Enli videoda balonlar personajların üzünü və bədənini örtməsin deyə kadrın boş yerlərinə qoyulur: video dayandığı kadrlarda
 * (0.68 s – robot tək, 4.22 s – robotun yaxın planı) yanlardakı kosmos, sonda sol yuxarı səma.
 */
const ROBOT_R: Place = { x: 80, y: 30, to: { x: 62, y: 33 } }; // robotun sağında, quyruq onun başına doğru
const STORY_WIDE: StoryPart[] = [
  // 0.45 – robot yaxınlaşıb gülümsəyir
  { from: 0, to: 1.1, lines: [[0.45, 'robot', 'Salam! Mən MegaDost. Yeni səyahətə hazırsınız?', 0, ROBOT_R]] },
  // 2.2 – oğlan danışır · 3.0 – qız danışır · 3.75 – robot qulağına toxunur
  { from: 1.3, to: 4.5, lines: [[2.2, 'oglan', 'Bu həftənin ən yaxşı endirimlərini axtarırıq!', 1, { x: 15, y: 77 }], [3.0, 'qiz', 'Mən hazıram! Səndən sürətli kim var?', 1, { x: 85, y: 77 }], [3.75, 'robot', 'Siqnal alıram… Tapdım! Megastore! Gedək!', 0, { x: 85, y: 26, to: { x: 70, y: 30 } }]] },
  // uçuş: dünyaya doğru; yerə endikdən (≈7.5 s) sonra robot çatdıqlarını deyir (sol yuxarı səma boşdur; sağda Megastore lövhəsidir)
  { from: 7.5, to: 9.9, lines: [[7.9, 'robot', 'Çatdıq! Budur, Megastore!', 0, { x: 33, y: 20, to: { x: 47, y: 42 } }]] },
];
// telefon videosu: 1.28 s – üçü birlikdə kameraya gülümsəyir · 5.11 s – dünya və Megastore işarəsi · 7.11 s – yerə endilər
const STORY_TALL: StoryPart[] = [
  { from: 0, to: 1.7, lines: [[0.6, 'robot', 'Salam, dostlar! Mən MegaDost, sizin ağıllı köməkçinizəm.'], [1.0, 'oglan', 'Mən Kapitan M – ağır səbətlər mənə əmanət!'], [1.2, 'qiz', 'Mən MegaFlash – yeni kampaniyaları ilk mən tapıram!']] },
  // 2.0 – robotun gözləri yaşıllaşır · 2.9 – dünyaya dönürlər (balon onlarla birlikdə aşağı enir: is-low) · 4.25 – Megastore işarəsi çıxır
  { from: 1.75, to: 5.4, lines: [[2.05, 'robot', 'Sakit olun… Megastore-dan siqnal gəlir! Skan etdim! Ən yaxşı qiymətlər məhz burada.'], [4.7, 'qiz', 'Onda gecikməyək – şimşək kimi!'], [5.0, 'oglan', 'Səbətlər mənlikdir!']] },
  { from: 6.6, to: 8.9, lines: [[6.9, 'robot', 'Çatdıq! Budur, Megastore!']] },
];
const INTRO = {
  src: { hd: '/brand/intro3d-1080.mp4', sd: '/brand/intro3d-720.mp4' }, poster: '/brand/intro3-poster.webp', end: 10, wide: 2200 / 940,
  // robot yaxınlaşır · digərləri onun yanına gəlir · danışırlar · robot dünyanı skan edir · Yerə, marketin qarşısına enirlər · içəri (sayt)
  // dayanacaqlar: robot gəlir; digərləri gəlir, danışırlar, robot qulağına toxunur; sonra dünyanı skan edib ora uçma və yerə enmə sona qədər dayanmadan oynayır
  // dəqiq kadr vaxtları (videoda bu kadrlar tam (I) kadrdır: dayananda şəkil ən keyfiyyətli görünür)
  beats: [0.6792, 4.2208], story: STORY_WIDE,
  // telefonda: robot yaxınlaşır, digərləri gəlir · robot skan edir · dünyaya dönürlər, marketin yeri işarələnir · Yerə enirlər · qapıya gedib içəri girirlər (sayt)
  tall: { src: { hd: '/brand/intro4m-1080.mp4', sd: '/brand/intro4m-720.mp4' }, poster: '/brand/intro4m-poster.webp', end: 9, beats: [1.2767, 5.11, 7.11], story: STORY_TALL } } satisfies Version;
const { poster: POSTER, wide: WIDE, tall: TALL } = INTRO;
/** sürüşdürmə nisbəti: bu andan bulanıqlaşma başlayır; NEXT-dən sonra qalanı özü oynayır */
const BLUR_FROM = 0.86;
const AUTO_FROM = 0.9;
/** bütün video üçün lazım olan sürüşdürmə (px, siçan təkəri) */
const WHEEL_FULL = 2600;
/** videonun sürüşdürməyə çatma sürəti (ms): kiçik – daha sərt, böyük – daha yumşaq */
const SMOOTH_MS = 140;
/** oynatma sürəti (1 = videonun öz sürəti): bir az yavaş, amma ağır çəkilmiş kimi yox */
const SPEED = 0.8;
/** dayanacaqda sürüşdürülməyəndə: geri qayıtmazdan əvvəl, geri nöqtədə və dayanacaqda gözləmə (ms) */
const REST_MS = Infinity, LOW_MS = 150, HOME_MS = 250; // Infinity – dayanacaqda video dayanır; son hərəkətin geri qayıdıb təkrarlanması üçün: 400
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
let cached: string | undefined;
// səhifə yenilənəndə brauzer köhnə sürüşdürmə yerini bərpa etməsin – yoxsa giriş buraxılır
if (typeof window !== 'undefined' && window.location.pathname === '/' && !window.location.hash) window.history.scrollRestoration = 'manual';

/** giriş hazırda ekrandadırmı (maskot, slayd və s. üçün) */
export const introOpen = () => !!document.querySelector('.intro:not(.is-hidden)');

export function HeroIntro() {
  const [startOpen] = useState(() => !played);
  const rootRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const ambientRef = useRef<HTMLCanvasElement>(null);
  const storyRef = useRef<HTMLDivElement>(null);
  const skipRef = useRef<() => void>(() => {});

  useEffect(() => {
    const root = rootRef.current, video = videoRef.current;
    if (!root || !video) return;
    // dik telefon ekranında şaquli video (varsa) – ölçü, hərəkətlər və kadr fərqlidir
    const tall = root.clientWidth / Math.max(1, root.clientHeight) < TALL_BELOW;
    const { src: SRC, end: END, beats: BEATS, story: STORY } = tall ? TALL : INTRO;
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
    let autoplay = 0;
    // hekayə mətni: dəyişəndə əvvəlcə söndürülür, sonra yeni mətnlə yanır
    const story = storyRef.current, storyText = story?.firstElementChild as HTMLElement | null;
    let capIdx = -1, capTimer = 0;
    const setCap = (i: number) => {
      if (i === capIdx || !story || !storyText) return;
      capIdx = i;
      story.classList.remove('is-on');
      window.clearTimeout(capTimer);
      if (i >= 0 && STORY) capTimer = window.setTimeout(() => {
        storyText.replaceChildren(...STORY[i].lines.map(([at, who, text, off, place]) => {
          const li = document.createElement('li'), b = document.createElement('b');
          li.className = 'is-' + who + (off ? ' is-off' : '') + (place?.to ? ' tail-aim' : ''); li.dataset.at = String(at);
          if (place) { li.style.setProperty('--x', place.x + '%'); li.style.setProperty('--y', place.y + '%'); }
          // quyruğun bucağı (dərəcə, 0 – sağa, 90 – aşağı): balonun mərkəzindən danışanın yerinə
          if (place?.to) li.style.setProperty('--ta', `${Math.atan2((place.to.y - place.y) * WIDE_H, (place.to.x - place.x) * WIDE_W) * 180 / Math.PI}deg`);
          const t = document.createElement('span');
          b.textContent = WHO[who]; t.textContent = text.replace(/ – /g, '\u00A0– '); // tire sətrin əvvəlində tək qalmasın
          li.append(b, t);
          return li;
        }));
        story.dataset.scene = String(i); // dik telefonda balonların yeri səhnəyə görədir (intro.css)
        storyText.querySelectorAll('li').forEach((li) => fitBubble(li as HTMLElement));
        story.classList.add('is-on');
      }, 260);
    };
    let raf = 0, timeout = 0, last = 0, ready = false, loading = false, finish = false, upPx = 0, wantedAt = 0;
    /** yuxarı jest səhifə artıq başda dayananda başlayıb (aşağıdan sürətlə qalxanda ətalət videonu açmasın) */
    let fromTop = false, wheelAt = 0, wheelAbs = 0, wheelDir = 0, stepAt = 0;
    let target = 0, shown = 0; // sürüşdürmənin istədiyi və ekrandakı nisbət (0–1)
    let vel = 0; // hərəkətlərə bölünmüş videoda oynatma sürəti (nisbət/s, işarəli)
    // sürüşdürülməyəndə son hərəkət geri qayıdıb təkrarlanır: loopOn – dövr gedir, home – dayanacaq, low – geri qayıdış nöqtəsi
    let loopOn = false, home = 0, low = 0, restFor = 0;
    let outShown = ''; // ekrana yazılmış --out
    let pending = 0; // video yüklənərkən istənən hərəkət (1/-1): hazır olan kimi oynayır, sürüşdürmə "itmir"
    let parked = false; // video yüklənməmiş səhifə aşağı sürüşdürülüb: yüklənən kimi video yuxarı çəkilib açılacaq
    const ctrl = new AbortController();
    /** hərəkətlərin sonları (nisbət, 0–1): video yalnız bunlarda dayanır */
    const stops = BEATS ? [0, ...BEATS.map((b) => b / END), 1] : null;

    const close = () => {
      if (mode === 'closed') return;
      mode = 'closed';
      played = true;
      setCap(-1);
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
      // dövr gedirsə, əvvəlcə dayanacağa qayıdılır, sonra adi qaydada irəli/geri
      if (loopOn) { loopOn = false; target = home; }
      restFor = 0;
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
      if (!ready || mode === 'closed') { if (!video.paused) video.pause(); return; }
      let native = false; // irəli oynayarkən video özü oynayır (axtarışsız): kadrlar donmadan, bərabər gəlir
      if (stops) {
        // adi sürətlə oynayır (bir neçə hərəkət birdən istənibsə və ya geri gedəndə bir az tez): yumşaq başlayır,
        // hərəkətin sonuna yaxınlaşanda yavaşlayıb dayanır – kadr birdən donmur
        // dayanıb və sürüşdürülmür: hərəkət geri qayıdır və təkrarlanır
        if (!finish) {
          if (shown === target) {
            restFor += dt;
            const k = stops.findIndex((p) => Math.abs(p - target) < 1e-4);
            if (!loopOn && k >= 1 && k < stops.length - 1 && restFor > REST_MS) { loopOn = true; home = target; low = stops[k - 1]; target = low; restFor = 0; vel = 0; }
            else if (loopOn && restFor > (target === home ? HOME_MS : LOW_MS)) { target = target === home ? low : home; restFor = 0; vel = 0; }
          } else restFor = 0;
        }
        const dist = target - shown, gap = Math.abs(dist);
        const full = SPEED * (Math.abs(dist) > 0.25 ? 1.8 : dist < 0 ? 1.5 : 1) / END;
        const want = gap < 1e-4 ? 0 : Math.sign(dist) * Math.min(full, Math.max(0.12 / END, Math.sqrt(2 * gap * 2.2 / END)));
        vel += (want - vel) * (1 - Math.exp(-dt / 160));
        const rate = vel * END; // videonun saniyəsi / real saniyə
        if (dist > 1e-4 && rate > 0.18) {
          // irəli gedirik: brauzerin öz oynatması (hər kadr axtarış deyil). Sürət hədəfə yaxınlaşdıqca azalır, çatanda dayanır
          native = true;
          const wasPaused = video.paused;
          video.playbackRate = Math.min(4, Math.max(0.18, rate));
          if (wasPaused) { if (!video.seeking) video.play().catch(() => {}); }
          const cur = video.currentTime / END;
          if (cur >= target - 1e-4) { video.pause(); video.currentTime = target * END; shown = target; vel = 0; native = false; }
          else shown = Math.min(target, Math.max(shown, cur));
        } else {
          if (!video.paused) video.pause();
          const next = shown + vel * dt / 1000;
          // hədəfi keçmir
          if ((next - target) * Math.sign(dist) >= 0 || gap < 1e-4) { shown = target; vel = 0; } else shown = next;
        }
      } else {
        shown += (target - shown) * (1 - Math.exp(-dt / SMOOTH_MS));
        if (Math.abs(target - shown) < 0.0005) shown = target;
      }
      const t = shown * END;
      // açar kadrlar sıxdır (hər 6 kadrda bir) – axtarış sürətlidir; əvvəlki bitməyibsə növbəti gözləyir
      if (!native && !video.seeking && Math.abs(video.currentTime - t) > 1 / 48) video.currentTime = t;
      // --out yalnız dəyişəndə yazılır: hər kadr yazılan dəyişən bütün səhifənin üslubunu yenidən hesablatdırır
      const out = Math.min(1, Math.max(0, (shown - BLUR_FROM) / (1 - BLUR_FROM))).toFixed(3);
      if (out !== outShown) root.style.setProperty('--out', (outShown = out));
      // hərəkət bitib, növbəti sürüşdürmə gözlənilir
      root.classList.toggle('is-waiting', stops ? (loopOn || shown === target) && target < 1 : target < 0.02);
      if (STORY) {
        const ct = video.currentTime;
        story?.classList.toggle('is-low', ct >= TURN_AT);
        setCap(STORY.findIndex((c) => ct >= c.from && ct <= c.to));
        // hər balon öz anında açılır; geri sürüşdürəndə həmin andan əvvəl yenidən yox olur
        for (const li of storyText?.children ?? []) li.classList.toggle('is-said', ct >= Number((li as HTMLElement).dataset.at));
      }
      // videonun örtmədiyi yer (telefonda yuxarı-aşağı, enli ekranda yanlar) onun öz bulanıq rəngləri ilə dolur
      if (ambient && drawnAt !== video.currentTime && !video.seeking) {
        drawnAt = video.currentTime;
        ambient.drawImage(video, 0, 0, ambient.canvas.width, ambient.canvas.height);
      }
      if (finish && shown >= 0.995) leave();
    };

    // video bütöv yüklənir (blob): sürüşdürəndə hər yerə dərhal keçmək olur, şəbəkə gözlənmir
    const fetchVideo = async () => {
      if (cached) return cached;
      // ekranda videonun eni (cihaz pikseli; intro.css-dəki .intro__frame kimi): telefonda 720p bəs edir
      const w = root.clientWidth, h = root.clientHeight;
      const frameW = tall ? Math.max(w, h * ar) // ekranı tam örtür
        : w / h > (WIDE ? 1.587 : ar) ? Math.min(w, h * ar) : Math.min(Math.max(w, h * ar), Math.min(w, h * ar) * 1.12); // intro.css ilə eyni ölçü
      // yavaş bağlantıda (≤ 5 Mbit/s) böyük ekranda da yüngül versiya: giriş tez başlasın
      const downlink = (navigator as { connection?: { downlink?: number } }).connection?.downlink;
      const big = frameW * Math.min(window.devicePixelRatio, 2) > 1500 && !(downlink && downlink < 5);
      const res = await fetch(big ? SRC.hd : SRC.sd, { signal: ctrl.signal });
      if (!res.ok || !res.body) throw new Error('video');
      const reader = res.body.getReader();
      const parts: BlobPart[] = [];
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        parts.push(value);
      }
      return (cached = URL.createObjectURL(new Blob(parts, { type: 'video/mp4' })));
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
      // qarşılama ekranı çəkilir, video görünür; ilk hərəkət özü oynayır: robot yaxınlaşıb dayanana (ilk hərəkətin sonuna) qədər, sonra sürüşdürməni gözləyir
      if (root.classList.contains('is-loading') && mode === 'open' && !parked && stops) autoplay = window.setTimeout(() => { if (mode === 'open' && target === 0 && shown === 0) step(1); }, 500);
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
      // ünvanda bölmə varsa (#...), istifadəçi ora gedir – giriş göstərilmir
      const toSection = !!window.location.hash;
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
    } else if (cached && !off) load().catch(failed);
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
        const idle = (shown === target || loopOn) && now - stepAt > 300;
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
      window.clearTimeout(autoplay);
      window.clearTimeout(capTimer);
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
  }, [startOpen]);

  return (
    <div ref={rootRef} className={'intro' + (WIDE ? ' intro--wide' : '') + ' intro--tall' + (startOpen ? ' is-loading' : ' is-hidden')}
      style={{ '--poster': `url(${POSTER})`, '--poster-tall': `url(${TALL.poster})` } as CSSProperties}>
      {/* çərçivə videonun "cover" ölçüsündədir: köpük videodakı yerində qalır */}
      <canvas ref={ambientRef} className="intro__ambient" width={48} height={27} aria-hidden="true" />
      <div className="intro__frame">
        <video ref={videoRef} className="intro__video" muted playsInline preload="none"  aria-hidden="true" />
      </div>
      <span className="intro__veil" aria-hidden="true" />
      {/* videonun üstündə hekayəni danışan mətn (video vaxtına görə dəyişir) */}
      <div ref={storyRef} className="intro__story" aria-live="polite"><ul /></div>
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
      {/* düymə yox: sürüşdürməyi göstərən animasiyalı jest – kompüterdə siçan çarxı, telefonda barmaq sürüşməsi (klaviatura: ox / boşluq düymələri) */}
      <div className="intro__cue">
        <span className="sr-only">Davam etmək üçün sürüşdürün</span>
        <svg className="intro__cue-mouse" viewBox="0 0 28 44" aria-hidden="true"><rect className="intro__cue-body" x="2" y="2" width="24" height="40" rx="12" /><rect className="intro__cue-wheel" x="12.5" y="9" width="3" height="8" rx="1.5" /></svg>
        <span className="intro__cue-touch" aria-hidden="true"><i /></span>
        <svg className="intro__cue-arrows" viewBox="0 0 20 22" aria-hidden="true"><path d="m3 2 7 7 7-7" /><path d="m3 11 7 7 7-7" /></svg>
      </div>
      <button type="button" className="intro__skip" onClick={() => skipRef.current()}>Keç<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5.5v13l9.5-6.5z" /><path d="M16 5h2.6v14H16z" /></svg></button>
    </div>
  );
}
