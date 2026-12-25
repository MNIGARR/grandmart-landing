'use client';

import { useEffect, useRef, useState } from 'react';
import { preconnect } from 'react-dom';
import type { LngLatBoundsLike, Map as MapLibreMap, Marker } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { MapEmbed } from '@/components/service/MapEmbed';
import { RouteMenu } from '@/components/service/RouteMenu';
import { MAP_LOCALE, TILE_ORIGIN, applyBrandStyle, clearRoute, drawRoute, loadStyle, type RouteMode } from '@/components/service/mapStyle';
import { MARK_FRAME, MARK_LEGS, MARK_TICK, MARK_VIEWBOX } from '@/data/logo-mark';
import { prefersReducedMotion } from '@/hooks/useReducedMotion';
import { SERVICE, STORE_BRANDS } from '@/data/service';

const C = SERVICE.contact;
const T = C.map;
const STORES = C.network;

/** İki nöqtə arasındakı məsafə (km): ən yaxın filial və ümumi görünüş üçün */
function distanceKm([lng1, lat1]: readonly [number, number], [lng2, lat2]: readonly [number, number]) {
  const r = Math.PI / 180;
  const a = Math.sin(((lat2 - lat1) * r) / 2) ** 2 + Math.cos(lat1 * r) * Math.cos(lat2 * r) * Math.sin(((lng2 - lng1) * r) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(a));
}

/** "Bütün marketlər" görünüşü: bütün filialları (Quba, Gəncə daxil) əhatə edən sahə; sıx yerlərdə pinlər nöqtəyə çevrilir (TINY_ZOOM) */
const BOUNDS = STORES.reduce<[[number, number], [number, number]]>(
  ([[w, s], [e, n]], { at: [lng, lat] }) => [[Math.min(w, lng), Math.min(s, lat)], [Math.max(e, lng), Math.max(n, lat)]],
  [[180, 90], [-180, -90]]
) as LngLatBoundsLike;
// yuxarıda üzən panel və pinlərin hündürlüyü, sağda idarəetmə düymələri üçün yer
const PADDING = { top: 120, bottom: 36, left: 40, right: 64 };
/** Xəritə üslubu bu müddətdə gəlməsə Google xəritəsi göstərilir (WebGL yoxdursa dərhal) */
const LOAD_TIMEOUT = 15000;
/** Bu zumdan uzaqda pinlər kiçik rəngli nöqtəyə çevrilir: Bakıda yanaşı duran filiallar bir-birini örtmür, hər brend görünür */
const TINY_ZOOM = 10;

/** Marşrut: OSRM (açıq mənbə), openstreetmap.org-un da istifadə etdiyi FOSSGIS serveri – açar tələb etmir */
const OSRM: Record<RouteMode, string> = {
  car: 'https://routing.openstreetmap.de/routed-car/route/v1/driving',
  foot: 'https://routing.openstreetmap.de/routed-foot/route/v1/driving'
};
/** Marşrutun kənar boşluqları: yuxarıda seçilmiş pin və adı, aşağıda marşrut paneli üçün yer; alçaq xəritədə kiçilir */
function routePadding(map: MapLibreMap) {
  const h = map.getContainer().clientHeight;
  return { top: Math.min(150, h * 0.3), bottom: Math.min(112, h * 0.25), left: 48, right: 72 };
}
const MODES: RouteMode[] = ['car', 'foot'];
const MODE_ICON: Record<RouteMode, string> = {
  car: 'M5 17h14M6.5 17v2M17.5 17v2M4 17v-4.5L6 7h12l2 5.5V17M4 12.5h16M7.5 14.5h1M15.5 14.5h1',
  foot: 'M13 4.5a1.5 1.5 0 1 0 0-.01M10 21l2-6 3 3v3M12 15l-1-5 3-1 2 4 2 1M11 10l-3 2-1 3'
};

/** "≈ 1 saat 5 dəq" və "14,9 km" */
function formatTrip(meters: number, seconds: number) {
  const min = Math.max(1, Math.round(seconds / 60));
  const time = min < 60 ? `${min} ${T.min}` : `${Math.floor(min / 60)} ${T.hour}${min % 60 ? ` ${min % 60} ${T.min}` : ''}`;
  // azərbaycanca onluq ayırıcı vergüldür: 14,9 km
  const dist = meters < 1000 ? `${Math.round(meters / 10) * 10} ${T.m}` : `${String(Math.round(meters / 100) / 10).replace('.', ',')} ${T.km}`;
  return { time, dist };
}

/** Filialın kamerası: dəqiq yeri bilinməyən filialda bina səviyyəsinə enmirik */
function storeCamera(index: number) {
  const store = STORES[index];
  // yuxarıdakı panel xəritənin üst hissəsini örtür: filial mərkəzdən bir az aşağıda göstərilir
  return { center: [...store.at] as [number, number], zoom: store.approx ? 13.6 : 16.6, pitch: store.approx ? 35 : 62, bearing: -28, offset: [0, 56] as [number, number] };
}

/** Megastore nişanı ilə filial pini: qırmızı pin, ağ "M", sarı işarə */
const PIN_SVG = `<svg viewBox="0 0 44 56" aria-hidden="true"><path class="smap__pin-body" d="M22 54.5C22 54.5 4 35.2 4 22a18 18 0 0 1 36 0c0 13.2-18 32.5-18 32.5Z"/><svg x="10" y="9.5" width="24" height="26" viewBox="${MARK_VIEWBOX}"><rect class="smap__pin-frame" x="${MARK_FRAME.x}" y="${MARK_FRAME.y}" width="${MARK_FRAME.width}" height="${MARK_FRAME.height}" rx="${MARK_FRAME.rx}"/><path class="smap__pin-legs" d="${MARK_LEGS}"/><path class="smap__pin-tick" d="${MARK_TICK}"/></svg></svg>`;


/** Qrupun digər marketləri: brendin rəngində pin, ortada loqonun nişanı (rəngli nişan ağ dairədə) */
const markPin = ({ src, plate }: { src: string; plate: boolean }) => `<svg viewBox="0 0 44 56" aria-hidden="true"><path class="smap__pin-body" d="M22 54.5C22 54.5 4 35.2 4 22a18 18 0 0 1 36 0c0 13.2-18 32.5-18 32.5Z"/>${plate
  ? `<circle class="smap__pin-plate" cx="22" cy="22" r="14.5"/><image class="smap__pin-logo" href="${src}" x="11.5" y="11.5" width="21" height="21"/>`
  : `<image class="smap__pin-logo" href="${src}" x="10" y="10" width="24" height="24"/>`}</svg>`;

function makePin(store: (typeof STORES)[number]) {
  const brand = STORE_BRANDS[store.brand];
  const el = document.createElement('button');
  el.type = 'button';
  el.className = 'smap__pin';
  el.dataset.brand = store.brand;
  // Megastore saytın öz rəngindədir (CSS), qalanları brend rəngini dəyişənlə alır
  if (store.brand !== 'megastore') el.style.setProperty('--pin', brand.color);
  el.setAttribute('aria-label', `${brand.name} ${store.name}`);
  el.setAttribute('aria-pressed', 'false');
  // böyüdülən hissə ayrıca qatdadır: düymənin öz transform-u MapLibre-nin mövqe hesabına məxsusdur
  const body = document.createElement('span');
  body.className = 'smap__pin-in';
  body.innerHTML = store.brand === 'megastore' ? PIN_SVG : markPin(brand.mark);
  if (store.open24) {
    const badge = document.createElement('span');
    badge.className = 'smap__pin-24';
    badge.textContent = '24';
    body.append(badge);
  }
  const name = document.createElement('span');
  name.className = 'smap__pin-name';
  name.textContent = store.name;
  el.append(body, name);
  return el;
}

interface Trip { index: number; mode: RouteMode; meters: number; seconds: number }

interface Props {
  /** Seçilən filialın sırası; null – bütün filiallar */
  selected: number | null;
  onSelect: (index: number | null) => void;
  /** Xəritə yüklənə bilməsə göstərilən Google xəritəsinin ünvanı */
  fallbackSrc: string;
  title: string;
}

/**
 * Filiallar xəritəsi: MapLibre GL (açıq mənbə) + OpenFreeMap altlığı. Pinə basanda filial seçilir,
 * siyahıdan seçiləndə xəritə 3D binaların arasına uçur, "Ən yaxın filial" istifadəçinin yerinə görə seçir.
 */
export function StoreMap({ selected, onSelect, fallbackSrc, title }: Props) {
  // kafel serveri ilə əlaqə HTML-in başında açılır: kitabxana yüklənənədək hazır olur
  preconnect(TILE_ORIGIN, { crossOrigin: 'anonymous' });
  const boxRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const pinsRef = useRef<HTMLButtonElement[]>([]);
  const youRef = useRef<Marker | null>(null);
  const libRef = useRef<typeof import('maplibre-gl') | null>(null);
  const onSelectRef = useRef(onSelect);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [note, setNote] = useState('');
  const [trip, setTrip] = useState<Trip | null>(null);
  // başqa filial seçiləndə marşrut paneli sıfırlanır (xətti seçim effekti silir)
  const [shownFor, setShownFor] = useState(selected);
  if (shownFor !== selected) {
    setShownFor(selected);
    setTrip(null);
  }
  /** çəkilmiş marşrutun xətti: üslub yenidən yüklənəndə yenidən çəkmək üçün */
  const lineRef = useRef<{ coords: [number, number][]; mode: RouteMode } | null>(null);
  const animRef = useRef(0);
  /** köhnə sorğunun cavabı yenisinin üstünə yazılmasın */
  const tokenRef = useRef(0);
  const modeRef = useRef<RouteMode>('car');

  useEffect(() => { onSelectRef.current = onSelect; }, [onSelect]);

  // xəritə bir dəfə qurulur; saytın temasından asılı olmayaraq həmişə açıq üslubdadır
  useEffect(() => {
    let cancelled = false;
    let map: MapLibreMap | null = null;
    // üslub serverdən gəlməyibsə (şəbəkə, xidmət əlçatmazdır) ehtiyat xəritəyə keçilir; kafellərin yavaş yüklənməsi səbəb deyil
    const timer = window.setTimeout(() => {
      if (cancelled) return;
      map?.remove();
      map = mapRef.current = null;
      setFailed(true);
    }, LOAD_TIMEOUT);

    // kitabxana və üslub eyni anda yüklənir (əvvəl ardıcıl idi)
    Promise.all([import('maplibre-gl'), loadStyle()]).then(([lib, style]) => {
      if (cancelled || !boxRef.current) return;
      libRef.current = lib;
      // kitabxana işçi faylının yerini özü hesablayır, bundler isə onu tanımır: faylı aşkar göstəririk
      lib.setWorkerUrl(new URL('maplibre-gl/dist/maplibre-gl-worker.mjs', import.meta.url).href);
      try {
        map = new lib.Map({
          container: boxRef.current,
          style,
          bounds: BOUNDS,
          fitBoundsOptions: { padding: PADDING },
          attributionControl: false,
          cooperativeGestures: true,
          locale: MAP_LOCALE,
          maxPitch: 70,
          // dar ekranda bütün ölkə (Gəncə – Quba – Bakı) sığsın
          minZoom: 5
        });
      } catch {
        setFailed(true);
        return;
      }
      mapRef.current = map;
      map.addControl(new lib.NavigationControl({ visualizePitch: true }), 'top-right');
      map.addControl(new lib.FullscreenControl(), 'top-right');
      map.addControl(new lib.AttributionControl({ compact: true }), 'bottom-right');
      map.on('style.load', () => {
        applyBrandStyle(map!);
        if (lineRef.current) drawRoute(map!, lineRef.current.coords, lineRef.current.mode);
      });
      // üslublar spraytda olmayan şəkillərə istinad edir (naxış, nöqtə): boş şəkil konsol xəbərdarlığının qarşısını alır
      map.setMissingStyleImageResolver((id) => {
        if (!map!.hasImage(id)) map!.addImage(id, { width: 1, height: 1, data: new Uint8Array(4) });
      });
      // üslub gələn kimi xəritə göstərilir: bütün kafellərin yüklənməsini gözləmədən yerində açılır
      map.once('style.load', () => { window.clearTimeout(timer); setReady(true); });
      // uzaq zumda pinlər kiçilir, daha uzaqda nöqtəyə çevrilir: sıx yerləşən filiallar bir-birini örtməsin
      const syncFar = () => {
        const zoom = map!.getZoom();
        map!.getContainer().classList.toggle('is-far', zoom < 12);
        map!.getContainer().classList.toggle('is-tiny', zoom < TINY_ZOOM);
      };
      map.on('zoom', syncFar);
      syncFar();
      map.once('load', () => {
        // dar xəritədə mənbə yazısı düymələri örtməsin: "i" düyməsinə yığılır, basanda açılır
        if (map!.getContainer().clientWidth < 480) map!.getContainer().querySelector('.maplibregl-compact-show')?.classList.remove('maplibregl-compact-show');
      });

      pinsRef.current = STORES.map((store, i) => {
        const el = makePin(store);
        el.addEventListener('click', (e) => { e.stopPropagation(); onSelectRef.current(i); });
        new lib.Marker({ element: el, anchor: 'bottom' }).setLngLat([...store.at]).addTo(map!);
        return el;
      });
    }).catch(() => { if (!cancelled) setFailed(true); });

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      cancelAnimationFrame(animRef.current);
      map?.remove();
      mapRef.current = null;
      pinsRef.current = [];
      youRef.current = null;
    };
  }, []);

  // seçim dəyişəndə: pin vurğulanır, kamera filiala uçur və ya hamısını göstərir
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    pinsRef.current.forEach((el, i) => {
      const on = i === selected;
      el.classList.toggle('is-active', on);
      el.setAttribute('aria-pressed', String(on));
      el.parentElement?.style.setProperty('z-index', on ? '2' : '');
    });
    // başqa filial seçildi: köhnə marşrut xəritədən silinir
    tokenRef.current++;
    cancelAnimationFrame(animRef.current);
    lineRef.current = null;
    clearRoute(map);
    const still = prefersReducedMotion();
    if (selected === null) {
      map.fitBounds(BOUNDS, { padding: PADDING, pitch: 0, bearing: 0, duration: still ? 0 : 1600 });
      return;
    }
    const camera = storeCamera(selected);
    if (still) map.jumpTo(camera);
    else map.flyTo({ ...camera, speed: 1.1, curve: 1.5, essential: true });
  }, [selected, ready]);

  /** İstifadəçinin yeri (brauzer icazə istəyir); son 5 dəqiqənin yeri təkrar soruşulmadan götürülür */
  function getPosition() {
    return new Promise<[number, number]>((resolve, reject) => {
      if (!('geolocation' in navigator)) { reject(new Error('geolocation')); return; }
      navigator.geolocation.getCurrentPosition(
        ({ coords }) => resolve([coords.longitude, coords.latitude]),
        reject,
        { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 }
      );
    });
  }

  /** "Siz buradasınız" nöqtəsi */
  function placeYou(here: [number, number]) {
    const map = mapRef.current;
    const lib = libRef.current;
    if (!map || !lib) return;
    if (!youRef.current) {
      const dot = document.createElement('span');
      dot.className = 'smap__you';
      dot.title = T.you;
      youRef.current = new lib.Marker({ element: dot });
    }
    youRef.current.setLngLat(here).addTo(map);
  }

  async function locate() {
    if (!mapRef.current) return;
    setNote(T.locating);
    try {
      const here = await getPosition();
      placeYou(here);
      let best = 0;
      STORES.forEach((s, i) => { if (distanceKm(here, s.at) < distanceKm(here, STORES[best].at)) best = i; });
      setNote('');
      onSelectRef.current(best);
    } catch {
      setNote(T.noLocation);
    }
  }

  /** Marşrut xətti başlanğıcdan filiala doğru "axaraq" çəkilir */
  function animateLine(map: MapLibreMap, coords: [number, number][], mode: RouteMode) {
    cancelAnimationFrame(animRef.current);
    if (prefersReducedMotion() || coords.length < 3) { drawRoute(map, coords, mode); return; }
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / 1200);
      const n = Math.max(2, Math.ceil(coords.length * (1 - (1 - t) ** 3)));
      drawRoute(map, coords.slice(0, n), mode);
      if (t < 1) animRef.current = requestAnimationFrame(step);
    };
    animRef.current = requestAnimationFrame(step);
  }

  /** İstifadəçinin yerindən filiala marşrut: xəritədə çəkilir, vaxt və məsafə paneldə göstərilir */
  async function route(index: number, mode: RouteMode = modeRef.current) {
    // ehtiyat (Google) xəritəsi göstərilirsə burada çəkiləcək xəritə yoxdur
    if (!mapRef.current) return;
    const token = ++tokenRef.current;
    modeRef.current = mode;
    setNote(T.locating);
    let here: [number, number];
    try { here = await getPosition(); } catch { if (token === tokenRef.current) setNote(T.noLocation); return; }
    if (token !== tokenRef.current) return;
    placeYou(here);
    setNote(T.routing);
    try {
      const res = await fetch(`${OSRM[mode]}/${here.join(',')};${STORES[index].at.join(',')}?overview=full&geometries=geojson`);
      const json = await res.json();
      const best = json?.routes?.[0];
      if (json?.code !== 'Ok' || !best) throw new Error(json?.code ?? 'route');
      const map = mapRef.current;
      if (token !== tokenRef.current || !map) return;
      const coords = best.geometry.coordinates as [number, number][];
      lineRef.current = { coords, mode };
      setTrip({ index, mode, meters: best.distance, seconds: best.duration });
      setNote('');
      animateLine(map, coords, mode);
      const box = coords.reduce<[[number, number], [number, number]]>(
        ([[w, s], [e, n]], [x, y]) => [[Math.min(w, x), Math.min(s, y)], [Math.max(e, x), Math.max(n, y)]],
        [[180, 90], [-180, -90]]
      );
      map.fitBounds(box, { padding: routePadding(map), pitch: 0, bearing: 0, maxZoom: 16, duration: prefersReducedMotion() ? 0 : 1400 });
    } catch {
      if (token === tokenRef.current) setNote(T.noRoute);
    }
  }

  function closeRoute() {
    const map = mapRef.current;
    tokenRef.current++;
    cancelAnimationFrame(animRef.current);
    lineRef.current = null;
    setTrip(null);
    if (!map) return;
    clearRoute(map);
    if (selected !== null) map.flyTo({ ...storeCamera(selected), duration: prefersReducedMotion() ? 0 : 1400, essential: true });
  }

  // qısa bildiriş bir neçə saniyədən sonra itir
  useEffect(() => {
    if (!note || note === T.locating || note === T.routing) return;
    const t = window.setTimeout(() => setNote(''), 3500);
    return () => window.clearTimeout(t);
  }, [note]);

  const store = selected === null ? null : STORES[selected];
  /** Waze / Google Maps axtarışı: ad, ünvan və şəhər */
  const brandName = store ? STORE_BRANDS[store.brand].name : '';
  const place = store ? `${brandName} ${store.name}${store.address ? `, ${store.address}` : ''}, ${store.city ?? 'Bakı'}` : '';

  // seçilmiş filial (və ya "bütün filiallar") paneli: xəritənin üstündə üzür, ehtiyat xəritədə isə onun üstündə durur
  const panel = (
    <div className={`svc__pick${failed ? '' : ' smap__panel'}${trip ? ' has-trip' : ''}`}>
      <div className="svc__pick-text">
        <strong>{store ? `${brandName} | ${store.name}` : C.allLabel}</strong>
        <small>{store ? store.address : C.allText(STORES.length)}</small>
      </div>
      {store ? (
        <>
          {store.open24 ? <em className="svc__tag">{C.open24}</em> : null}
          <RouteMenu place={place} label={C.route} mapLabel={failed ? undefined : T.onMap} onMap={failed ? undefined : () => void route(selected!)} />
          <button type="button" className="smap__panel-x" aria-label={T.showAll} title={T.showAll} onClick={() => onSelect(null)}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
          </button>
        </>
      ) : failed ? null : (
        <button type="button" className="smap__btn" onClick={locate} disabled={!ready}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="7" /><circle cx="12" cy="12" r="2.5" fill="currentColor" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3" /></svg>
          {T.nearest}
        </button>
      )}
      {/* boş olanda görünmür (CSS :empty), amma ekran oxuyucusu üçün həmişə yerindədir */}
      <p className="smap__note" role="status">{note}</p>
    </div>
  );

  if (failed) return <>{panel}<MapEmbed src={fallbackSrc} title={title} /></>;

  const shown = trip;
  const summary = shown ? formatTrip(shown.meters, shown.seconds) : null;

  return (
    <div className={`svc__mapbox smap${ready ? ' is-loaded' : ''}`}>
      <div className="svc__mapsk" aria-hidden="true"><i /><span>{T.loading}</span></div>
      <div ref={boxRef} className="smap__canvas" />
      {panel}
      {shown && summary ? (
        <div className="smap__trip">
          <div className="smap__modes" role="group" aria-label={T.modesLabel}>
            {MODES.map((m) => (
              <button key={m} type="button" aria-pressed={shown.mode === m} onClick={() => { if (shown.mode !== m) void route(shown.index, m); }}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={MODE_ICON[m]} /></svg>
                {T.modes[m]}
              </button>
            ))}
          </div>
          <p className="smap__trip-sum"><strong>≈ {summary.time}</strong><span>{summary.dist} · {STORE_BRANDS[STORES[shown.index].brand].name} {STORES[shown.index].name}</span></p>
          <button type="button" className="smap__trip-x" aria-label={T.closeRoute} onClick={closeRoute}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
          </button>
        </div>
      ) : null}
    </div>
  );
}
