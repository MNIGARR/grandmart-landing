import type { ExpressionSpecification, GeoJSONSource, Map as MapLibreMap, StyleSpecification } from 'maplibre-gl';

type PaintArgs = Parameters<MapLibreMap['setPaintProperty']>;

/*
 * Filial xəritəsinin görünüşü. Altlıq: OpenFreeMap (açıq mənbə, OpenStreetMap məlumatı, API açarı tələb etmir).
 * Açıq rejimdə "positron", tünd rejimdə "dark" üslubu yüklənir və saytın isti palitrasına boyanır,
 * yaxınlaşanda binalar 3D qalxır, yer adları azərbaycanca yazılır.
 */

const STYLES = { light: 'https://tiles.openfreemap.org/styles/positron', dark: 'https://tiles.openfreemap.org/styles/dark' };

/** Saytın tokenlərinə (tokens.css) uyğun rənglər: xəritə səhifənin bir hissəsi kimi görünür */
const PALETTE = {
  light: {
    background: '#f8f1ec', water: '#cfe1e7', park: '#e3ead2', residential: '#f3e8e1', wood: '#dfe8cf', building: '#ecdfd6',
    extrude: '#efe3da', label: '#6d5e5b', halo: '#fffaf5'
  },
  dark: {
    background: '#161110', water: '#0f191d', park: '#182019', residential: '#1b1513', wood: '#19211a', building: '#251c1a',
    extrude: '#382a27', label: '#b6a5a2', halo: '#140f0e'
  }
} as const;

/** Sayt temasını oxuyur: əvvəl istifadəçinin seçimi (data-theme), yoxdursa sistem ayarı */
export function isDarkTheme(): boolean {
  const forced = document.documentElement.dataset.theme;
  if (forced === 'dark' || forced === 'light') return forced === 'dark';
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

export const styleUrl = (dark: boolean) => (dark ? STYLES.dark : STYLES.light);

/** Kafel serveri: səhifə açılan kimi əlaqə əvvəlcədən qurulur */
export const TILE_ORIGIN = 'https://tiles.openfreemap.org';

/**
 * Üslubu və onun kafel təsvirini (TileJSON) əvvəlcədən yükləyib birləşdirir: kitabxana gələnədək hazır olur,
 * MapLibre-nin özünün ardıcıl göndərdiyi iki sorğu aradan qalxır. Alınmasa ünvan qaytarılır – kitabxana özü yükləyər.
 */
export async function loadStyle(dark: boolean): Promise<StyleSpecification | string> {
  const url = styleUrl(dark);
  try {
    const style = (await (await fetch(url)).json()) as StyleSpecification;
    await Promise.all(Object.entries(style.sources).map(async ([id, src]) => {
      if (src.type !== 'vector' || !src.url) return;
      const tj = await (await fetch(src.url)).json();
      style.sources[id] = { type: 'vector', tiles: tj.tiles, minzoom: tj.minzoom, maxzoom: tj.maxzoom, bounds: tj.bounds, attribution: tj.attribution };
    }));
    return style;
  } catch {
    return url;
  }
}

/** Yer adı: əvvəlcə azərbaycanca ad, yoxdursa yerli ad (üslublar ingiliscəni göstərir) */
const AZ_NAME: ExpressionSpecification = ['coalesce', ['get', 'name:az'], ['get', 'name']];

const paint = (map: MapLibreMap, layer: string, prop: PaintArgs[1], value: PaintArgs[2]) => {
  if (map.getLayer(layer)) map.setPaintProperty(layer, prop, value);
};

/** Yüklənən üsluba brend rənglərini, azərbaycanca adları və 3D binaları əlavə edir. Hər üslub dəyişəndə yenidən çağırılır. */
export function applyBrandStyle(map: MapLibreMap, dark: boolean) {
  const c = dark ? PALETTE.dark : PALETTE.light;
  paint(map, 'background', 'background-color', c.background);
  paint(map, 'water', 'fill-color', c.water);
  paint(map, 'park', 'fill-color', c.park);
  paint(map, 'landuse_park', 'fill-color', c.park);
  paint(map, 'landuse_residential', 'fill-color', c.residential);
  paint(map, 'landcover_wood', 'fill-color', c.wood);
  paint(map, 'building', 'fill-color', c.building);

  let firstSymbol: string | undefined;
  for (const layer of map.getStyle().layers) {
    if (layer.type !== 'symbol') continue;
    firstSymbol ??= layer.id;
    const field = JSON.stringify(map.getLayoutProperty(layer.id, 'text-field') ?? '');
    // yalnız ad yazan qatlar: yol nömrələri (ref) və s. toxunulmaz qalır
    if (!field.includes('name')) continue;
    map.setLayoutProperty(layer.id, 'text-field', AZ_NAME);
    map.setPaintProperty(layer.id, 'text-color', c.label);
    map.setPaintProperty(layer.id, 'text-halo-color', c.halo);
  }

  if (!map.getLayer('smap-3d') && map.getSource('openmaptiles')) {
    map.addLayer({
      id: 'smap-3d',
      type: 'fill-extrusion',
      source: 'openmaptiles',
      'source-layer': 'building',
      minzoom: 14,
      paint: {
        'fill-extrusion-color': c.extrude,
        // 14-15 arası binalar yerdən yumşaq qalxır
        'fill-extrusion-height': ['interpolate', ['linear'], ['zoom'], 14, 0, 15.5, ['coalesce', ['get', 'render_height'], 8]],
        'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0],
        'fill-extrusion-opacity': 0.88,
        'fill-extrusion-vertical-gradient': true
      }
    }, firstSymbol);
  }
}

/** Xəritə idarəetmələrinin azərbaycanca mətnləri */
export const MAP_LOCALE = {
  'AttributionControl.ToggleAttribution': 'Mənbələri göstər',
  'AttributionControl.MapFeedback': 'Xəritə haqqında rəy',
  'FullscreenControl.Enter': 'Tam ekran',
  'FullscreenControl.Exit': 'Tam ekrandan çıx',
  'GeolocateControl.FindMyLocation': 'Yerimi tap',
  'GeolocateControl.LocationNotAvailable': 'Yer məlum deyil',
  'LogoControl.Title': 'MapLibre',
  'Map.Title': 'Megastore filiallarının xəritəsi',
  'Marker.Title': 'Nişan',
  'NavigationControl.ResetBearing': 'Şimala çevir',
  'NavigationControl.ZoomIn': 'Yaxınlaşdır',
  'NavigationControl.ZoomOut': 'Uzaqlaşdır',
  'Popup.Close': 'Bağla',
  'ScaleControl.Feet': 'ft',
  'ScaleControl.Meters': 'm',
  'ScaleControl.Kilometers': 'km',
  'ScaleControl.Miles': 'mil',
  'ScaleControl.NauticalMiles': 'dən. mil',
  'GlobeControl.Enable': 'Qlobusu aç',
  'GlobeControl.Disable': 'Qlobusu bağla',
  'TerrainControl.Enable': 'Relyefi aç',
  'TerrainControl.Disable': 'Relyefi bağla',
  'CooperativeGesturesHandler.WindowsHelpText': 'Xəritəni böyütmək üçün Ctrl düyməsini basıb sürüşdürün',
  'CooperativeGesturesHandler.MacHelpText': 'Xəritəni böyütmək üçün ⌘ düyməsini basıb sürüşdürün',
  'CooperativeGesturesHandler.MobileHelpText': 'Xəritəni hərəkət etdirmək üçün iki barmaqdan istifadə edin'
};

/* ── Marşrut xətti ── */

export type RouteMode = 'car' | 'foot';
const ROUTE_SRC = 'smap-route';
const ROUTE_LAYERS = ['smap-route-casing', 'smap-route-line'];

/**
 * Marşrutu xəritəyə çəkir (və ya yeniləyir). Maşın yolu bütöv qırmızı xətt, piyada yolu nöqtəli xəttdir;
 * altdakı enli "halo" xətti hər iki temada fondan ayırır. Üslub dəyişəndə yenidən çağırılır.
 */
export function drawRoute(map: MapLibreMap, coords: [number, number][], mode: RouteMode, dark: boolean) {
  const data = { type: 'Feature' as const, properties: {}, geometry: { type: 'LineString' as const, coordinates: coords } };
  const source = map.getSource<GeoJSONSource>(ROUTE_SRC);
  if (source) source.setData(data);
  else map.addSource(ROUTE_SRC, { type: 'geojson', data });
  if (!map.getLayer(ROUTE_LAYERS[0])) {
    map.addLayer({
      id: ROUTE_LAYERS[0], type: 'line', source: ROUTE_SRC,
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-width': ['interpolate', ['linear'], ['zoom'], 10, 7, 16, 14], 'line-opacity': 0.9 }
    });
    map.addLayer({
      id: ROUTE_LAYERS[1], type: 'line', source: ROUTE_SRC,
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': '#d71920', 'line-width': ['interpolate', ['linear'], ['zoom'], 10, 4, 16, 8] }
    });
  }
  map.setPaintProperty(ROUTE_LAYERS[0], 'line-color', dark ? '#140f0e' : '#ffffff');
  map.setPaintProperty(ROUTE_LAYERS[1], 'line-dasharray', mode === 'foot' ? [0, 1.8] : [1, 0]);
}

/** Marşrutu xəritədən silir */
export function clearRoute(map: MapLibreMap) {
  for (const id of ROUTE_LAYERS) if (map.getLayer(id)) map.removeLayer(id);
  if (map.getSource(ROUTE_SRC)) map.removeSource(ROUTE_SRC);
}
