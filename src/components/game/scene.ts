/**
 * Oyunun 3D mağazası (three.js): birinci şəxsdən gəzinti, rəflərdən məhsul götürmək.
 * React tərəfi yalnız HUD-u idarə edir; səhnə `onPick`, `onHover`, `onZone` ilə xəbər verir.
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { CHECKOUT, SHELF_FACES, type ShelfFace } from '@/data/game';
import { MASCOTS, type MascotId } from '@/lib/mascot';

/**
 * Kassanın yanındakı maskotların 3D modelləri. Hələ hazır deyil: public/models/ boşdur, ona görə burada heç nə yoxdur və
 * şəkil lövhəsi qalır (olmayan faylı sorğulamaq 404 verirdi). Model hazır olanda faylı public/models/ qovluğuna qoyub
 * bura əlavə edin: { robot: '/models/megatron.glb', oglan: '/models/superm.glb', qiz: '/models/kapitanm.glb' }
 */
const MODEL_OF: Partial<Record<MascotId, string>> = {};
const MODEL_H = 1.7;

const FONT = '"Manrope", system-ui, "Segoe UI", sans-serif';
const EYE = 1.6;
const REACH = 3.4;
const BOUNDS = { x: 9.5, zMin: -11.6, zMax: 10.4 };
/** Siçanla baxış (brauzer FPS oyunlarındakı kimi): 1 piksel hərəkət = bu qədər radian, gecikməsiz */
const MOUSE = 0.0022;
const PITCH = 1.2;
const WALK = 4.4;
const clampPitch = (v: number) => Math.max(-PITCH, Math.min(PITCH, v));

export type Move = 'forward' | 'back' | 'left' | 'right' | 'turnLeft' | 'turnRight';

interface GameOptions {
  canvas: HTMLCanvasElement;
  info: (id: string) => { name: string; price: string };
  /** Məhsul götürüldü. `key` – rəfdəki konkret ədəd (geri qaytarmaq üçün) */
  onPick: (id: string, key: number) => void;
  onTooFar: () => void;
  onHover: (id: string | null, x: number, y: number) => void;
  onZone: (atCheckout: boolean) => void;
  onCheckoutClick: () => void;
  /** siçan oyuna kilidləndi / buraxıldı (Esc) */
  onLock: (locked: boolean) => void;
  /** məhsul rəfdən çıxıb gözün qarşısına gəldi (baxış kartı); null – baxış bitdi */
  onInspect: (id: string | null, key: number) => void;
  /** Backspace / sağ klik: arabadakı sonuncu məhsulu rəfə qaytarmaq istəyi */
  onUndo: () => void;
}

export interface GameController {
  /** siçanı oyuna kilidləyir – yalnız istifadəçinin klikindən çağırılmalıdır */
  lock: () => void;
  setMove: (m: Move, on: boolean) => void;
  /** ekran cövstikası: x – sağa/sola, y – irəli/geri, hər biri -1..1 */
  setStick: (x: number, y: number) => void;
  putBack: (key: number) => void;
  /** baxılan məhsulu arabaya atır / rəfə qaytarır */
  confirm: () => void;
  release: () => void;
  /** arabadakı məhsulları lentə qoyur, kassir barkodlarını oxudur; bitəndə onDone */
  checkout: (onScan: (id: string) => void, onDone: () => void) => void;
  /** oxunmuş məhsulları arabaya qaytarır (siyahı düz olmayanda) */
  unscan: () => void;
  reset: () => void;
  setPaused: (paused: boolean) => void;
  dispose: () => void;
}

type Shape = 'carton' | 'bottle' | 'jar' | 'tray' | 'roll' | 'fruit' | 'banana';
const SPEC: Record<string, { shape: Shape; w: number; h: number; d: number; color: string }> = {
  apple: { shape: 'fruit', w: 0.17, h: 0.16, d: 0.17, color: '#c8202f' },
  orange: { shape: 'fruit', w: 0.18, h: 0.17, d: 0.18, color: '#f58a0a' },
  tomato: { shape: 'fruit', w: 0.16, h: 0.13, d: 0.16, color: '#e0301e' },
  banana: { shape: 'banana', w: 0.34, h: 0.14, d: 0.16, color: '#f2c81f' },
  milk: { shape: 'bottle', w: 0.17, h: 0.42, d: 0.17, color: '#f4f6f8' },
  cheese: { shape: 'tray', w: 0.36, h: 0.1, d: 0.3, color: '#f3efe2' },
  beef: { shape: 'tray', w: 0.4, h: 0.08, d: 0.3, color: '#1c1c1e' },
  chicken: { shape: 'tray', w: 0.4, h: 0.09, d: 0.3, color: '#e9ecee' },
  rice: { shape: 'carton', w: 0.28, h: 0.4, d: 0.14, color: '#c9a227' },
  pasta: { shape: 'carton', w: 0.2, h: 0.42, d: 0.09, color: '#c2410c' },
  honey: { shape: 'jar', w: 0.2, h: 0.26, d: 0.2, color: '#d98e04' },
  chocolate: { shape: 'carton', w: 0.22, h: 0.34, d: 0.05, color: '#6b2f12' },
  tea: { shape: 'carton', w: 0.22, h: 0.3, d: 0.14, color: '#a50f15' },
  coffee: { shape: 'carton', w: 0.2, h: 0.34, d: 0.12, color: '#4a2c1a' },
  water: { shape: 'bottle', w: 0.15, h: 0.46, d: 0.15, color: '#bfe3f5' },
  juice: { shape: 'carton', w: 0.18, h: 0.4, d: 0.14, color: '#ea580c' },
  dishsoap: { shape: 'bottle', w: 0.17, h: 0.4, d: 0.17, color: '#22a05a' },
  detergent: { shape: 'carton', w: 0.34, h: 0.42, d: 0.2, color: '#0e7490' },
  towel: { shape: 'roll', w: 0.26, h: 0.34, d: 0.26, color: '#f7f7f4' },
  sponge: { shape: 'carton', w: 0.24, h: 0.2, d: 0.09, color: '#d6a31a' },
  shampoo: { shape: 'bottle', w: 0.15, h: 0.4, d: 0.15, color: '#e8e8f0' },
  toothpaste: { shape: 'carton', w: 0.3, h: 0.12, d: 0.08, color: '#1d4ed8' },
  soap: { shape: 'carton', w: 0.22, h: 0.14, d: 0.12, color: '#7c3aed' },
  razor: { shape: 'carton', w: 0.2, h: 0.3, d: 0.05, color: '#334155' }
};

export function createGame(o: GameOptions): GameController {
  const { canvas } = o;
  // telefonda yüngül rejim: kölgəsiz, hamarlamasız və daha az piksellə
  const lite = window.matchMedia('(pointer: coarse)').matches;
  const R = new THREE.WebGLRenderer({ canvas, antialias: !lite, powerPreference: 'high-performance' });
  R.setPixelRatio(Math.min(window.devicePixelRatio || 1, lite ? 1.15 : 1.6));
  R.shadowMap.enabled = !lite;
  R.shadowMap.type = THREE.PCFSoftShadowMap;
  R.shadowMap.autoUpdate = false; // səhnə statikdir – kölgə bir dəfə hesablanır
  const S = new THREE.Scene();
  S.background = new THREE.Color(0xd9ddda);
  S.fog = new THREE.Fog(0xd9ddda, 18, 48);
  const cam = new THREE.PerspectiveCamera(66, 1, 0.05, 80);
  cam.rotation.order = 'YXZ';

  // yumşaq otaq işığı: parlaq səthlərdə real əksolunma, kölgələr isə yumşaq
  const pmrem = new THREE.PMREMGenerator(R);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  S.add(new THREE.HemisphereLight(0xfffaf5, 0x8a857a, 0.66));
  const sun = new THREE.DirectionalLight(0xfff3df, 0.42);
  sun.position.set(5, 11, 6);
  sun.castShadow = !lite;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -15, right: 15, top: 17, bottom: -17, near: 1, far: 32 });
  sun.shadow.bias = -0.0006;
  sun.shadow.radius = 4;
  S.add(sun);

  /* ---------- köməkçilər ---------- */
  const mat = (color: string | number, extra: THREE.MeshStandardMaterialParameters = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.05, envMap: envTex, envMapIntensity: 0.18, ...extra });
  const add = <T extends THREE.Object3D>(obj: T, x: number, y: number, z: number, parent: THREE.Object3D = S): T => {
    obj.position.set(x, y, z);
    parent.add(obj);
    return obj;
  };
  // kənarları azca yumrulanmış qutular: sərt kəsik kənarlar real görünmür
  const geos = new Map<string, THREE.BufferGeometry>();
  const boxGeo = (w: number, h: number, d: number) => {
    const key = `${w}|${h}|${d}`;
    let g = geos.get(key);
    if (!g) {
      const m = Math.min(w, h, d);
      g = m >= 0.04 ? new RoundedBoxGeometry(w, h, d, 2, Math.min(0.03, m * 0.3)) : new THREE.BoxGeometry(w, h, d);
      geos.set(key, g);
    }
    return g;
  };
  const box = (w: number, h: number, d: number, m: THREE.Material | THREE.Material[], x: number, y: number, z: number, parent?: THREE.Object3D, shadow = true) => {
    const q = new THREE.Mesh(boxGeo(w, h, d), m);
    q.castShadow = shadow;
    q.receiveShadow = true;
    return add(q, x, y, z, parent);
  };
  const canvasTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    draw(c.getContext('2d') as CanvasRenderingContext2D);
    const t = new THREE.CanvasTexture(c);
    t.anisotropy = 8;
    return t;
  };
  /** Foto sonradan yüklənəndə tekstura yenidən çəkilir */
  const photoTex = (w: number, h: number, id: string, draw: (g: CanvasRenderingContext2D, img: HTMLImageElement | null) => void) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d') as CanvasRenderingContext2D;
    const t = new THREE.CanvasTexture(c);
    t.anisotropy = 8;
    draw(g, null);
    const img = new Image();
    img.onload = () => { draw(g, img); t.needsUpdate = true; };
    img.src = `/products/${id}.jpg`;
    return t;
  };
  const cover = (g: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, w: number, h: number) => {
    const k = Math.max(w / img.width, h / img.height);
    const sw = w / k, sh = h / k;
    g.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, x, y, w, h);
  };

  /* ---------- otaq ---------- */
  const floorMap = canvasTex(256, 256, (g) => {
    g.fillStyle = '#ecebe6'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2200; i++) { g.fillStyle = Math.random() < 0.5 ? '#ffffff2c' : '#7d776b1f'; g.fillRect(Math.random() * 256, Math.random() * 256, 2, 2); }
    g.strokeStyle = '#cfcbc1'; g.lineWidth = 2; g.strokeRect(0, 0, 256, 256);
  });
  floorMap.wrapS = floorMap.wrapT = THREE.RepeatWrapping;
  floorMap.repeat.set(22, 28);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(22, 28), mat(0xffffff, { map: floorMap, roughness: 0.3, metalness: 0.05, envMapIntensity: 0.1 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  add(floor, 0, 0, -1);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(22, 28), new THREE.MeshBasicMaterial({ color: 0xcfd3cf }));
  ceil.rotation.x = Math.PI / 2;
  add(ceil, 0, 4.2, -1);
  const lamp = new THREE.MeshBasicMaterial({ color: 0xffffff });
  for (let x = -8; x <= 8; x += 4) for (let z = -12; z <= 10; z += 4.4) box(0.5, 0.05, 1.8, lamp, x, 4.17, z, undefined, false);
  const wall = mat(0xf4f2ed, { roughness: 0.92 });
  box(0.2, 4.2, 28, wall, -11, 2.1, -1, undefined, false);
  box(0.2, 4.2, 28, wall, 11, 2.1, -1, undefined, false);
  box(22, 4.2, 0.2, wall, 0, 2.1, -14, undefined, false);
  box(22, 4.2, 0.2, wall, 0, 2.1, 12, undefined, false);
  box(22, 0.5, 0.05, mat(0xd71920), 0, 3.3, 11.86, undefined, false);

  const textPlane = (text: string, w: number, h: number, bg: string, fg = '#fff') => {
    const map = canvasTex(1024, Math.round((1024 * h) / w), (g) => {
      const H = g.canvas.height;
      g.fillStyle = bg; g.fillRect(0, 0, 1024, H);
      g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
      let size = H * 0.56;
      g.font = `800 ${size}px ${FONT}`;
      while (g.measureText(text).width > 940) g.font = `800 ${(size -= 4)}px ${FONT}`;
      g.fillText(text, 512, H / 2 + 4);
    });
    return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map }));
  };
  add(textPlane('MEGASTORE', 6, 0.9, '#d71920'), 0, 3.3, 11.8).rotation.y = Math.PI;

  /* ---------- məhsul modelləri ---------- */
  const prototypes = new Map<string, THREE.Group>();
  function prototype(id: string): THREE.Group {
    const cached = prototypes.get(id);
    if (cached) return cached;
    const s = SPEC[id];
    const g = new THREE.Group();
    const name = o.info(id).name.split(',')[0].split(' (')[0];
    const label = (w: number, h: number) => photoTex(w, h, id, (c, img) => {
      c.fillStyle = s.color; c.fillRect(0, 0, w, h);
      if (img) cover(c, img, w * 0.06, h * 0.3, w * 0.88, h * 0.64);
      c.fillStyle = '#fffffff2'; c.fillRect(w * 0.06, h * 0.05, w * 0.88, h * 0.22);
      c.fillStyle = '#221716'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = `800 ${h * 0.085}px ${FONT}`; c.fillText(name, w / 2, h * 0.13, w * 0.82);
      c.fillStyle = '#d71920'; c.font = `700 ${h * 0.055}px ${FONT}`; c.fillText('MEGASTORE', w / 2, h * 0.22);
    });
    const cast = (m: THREE.Mesh) => { m.castShadow = true; m.receiveShadow = true; g.add(m); return m; };
    if (s.shape === 'carton') {
      const side = mat(s.color);
      const front = new THREE.MeshStandardMaterial({ map: label(256, Math.min(512, Math.max(128, Math.round((256 * s.h) / s.w)))), roughness: 0.45 });
      cast(new THREE.Mesh(new THREE.BoxGeometry(s.w, s.h, s.d), [side, side, side, side, front, front])).position.y = s.h / 2;
    } else if (s.shape === 'bottle' || s.shape === 'jar') {
      const r = s.w / 2;
      const neck = s.shape === 'jar' ? r * 0.78 : r * 0.36;
      const pts = [[0, 0], [r * 0.95, 0], [r, s.h * 0.05], [r, s.h * 0.68], [neck, s.h * 0.84], [neck, s.h * 0.92], [0, s.h * 0.92]].map(([x, y]) => new THREE.Vector2(x, y));
      const glass = id === 'water' ? { transparent: true, opacity: 0.72 } : {};
      cast(new THREE.Mesh(new THREE.LatheGeometry(pts, 24), mat(s.color, { roughness: 0.18, metalness: 0.12, ...glass })));
      const wrap = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.015, r * 1.015, s.h * 0.4, 24, 1, true, -Math.PI / 2, Math.PI), new THREE.MeshStandardMaterial({ map: label(256, 220), roughness: 0.5 }));
      wrap.position.y = s.h * 0.36;
      g.add(wrap);
      cast(new THREE.Mesh(new THREE.CylinderGeometry(neck * 1.12, neck * 1.12, s.h * 0.1, 18), mat(s.shape === 'jar' ? 0xc9a227 : 0x1d4ed8, { metalness: 0.45, roughness: 0.3 }))).position.y = s.h * 0.95;
    } else if (s.shape === 'tray') {
      cast(new THREE.Mesh(new THREE.BoxGeometry(s.w, s.h * 0.6, s.d), mat(s.color, { roughness: 0.4 }))).position.y = s.h * 0.3;
      const film = new THREE.Mesh(new THREE.PlaneGeometry(s.w * 0.9, s.d * 0.9), new THREE.MeshStandardMaterial({
        roughness: 0.15, metalness: 0.1,
        map: photoTex(320, 240, id, (c, img) => {
          c.fillStyle = '#d9c9b8'; c.fillRect(0, 0, 320, 240);
          if (img) cover(c, img, 0, 0, 320, 240);
          c.fillStyle = '#fffffff0'; c.fillRect(16, 180, 190, 46);
          c.fillStyle = '#221716'; c.font = `800 24px ${FONT}`; c.textBaseline = 'middle'; c.fillText(name, 26, 204, 170);
        })
      }));
      film.rotation.x = -Math.PI / 2;
      film.position.y = s.h * 0.62;
      g.add(film);
    } else if (s.shape === 'roll') {
      cast(new THREE.Mesh(new THREE.CylinderGeometry(s.w / 2, s.w / 2, s.h, 28), mat(s.color, { roughness: 0.95 }))).position.y = s.h / 2;
      const band = new THREE.Mesh(new THREE.CylinderGeometry(s.w / 2 + 0.003, s.w / 2 + 0.003, s.h * 0.55, 28, 1, true, -Math.PI / 2, Math.PI), new THREE.MeshStandardMaterial({ map: label(256, 220) }));
      band.position.y = s.h / 2;
      g.add(band);
      cast(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, s.h + 0.004, 16), mat(0x8a7a62))).position.y = s.h / 2;
    } else if (s.shape === 'banana') {
      const m = mat(s.color, { roughness: 0.5 });
      for (let i = 0; i < 4; i++) {
        const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(-0.16, 0.09, 0), new THREE.Vector3(0, -0.03, 0), new THREE.Vector3(0.16, 0.1, 0));
        const b = cast(new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.028, 8), m));
        b.position.set(0, 0.005 + (i % 2) * 0.015, -0.055 + i * 0.037);
      }
      cast(new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.04, 0.14), mat(0x5b4a1d))).position.set(0.17, 0.11, 0);
    } else {
      const fruit = cast(new THREE.Mesh(new THREE.SphereGeometry(s.w / 2, 24, 18), mat(s.color, { roughness: id === 'orange' ? 0.7 : 0.28 })));
      fruit.scale.y = s.h / s.w;
      fruit.position.y = s.h / 2;
      cast(new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.009, 0.04, 6), mat(0x4d6b22))).position.y = s.h + 0.01;
    }
    prototypes.set(id, g);
    return g;
  }

  /* ---------- rəflər və məhsulların düzülməsi ---------- */
  const items: { id: string; slot: number; matrix: THREE.Matrix4; hit: THREE.Mesh }[] = [];
  /** məhsul id → bütün ədədlərin dünya matrisləri (instancing – rəflər dolu olsa da çəkiliş yüngül qalır) */
  const placed = new Map<string, THREE.Matrix4[]>();
  const instances = new Map<string, { mesh: THREE.InstancedMesh; local: THREE.Matrix4 }[]>();
  /** Rəfə bir ədəd qoyur; siyahıdakı nömrəsini və dünya matrisini qaytarır */
  const stock = (id: string, parent: THREE.Object3D, x: number, y: number, z: number) => {
    const world = new THREE.Matrix4().makeTranslation(x, y, z).premultiply(parent.matrixWorld);
    const list = placed.get(id) ?? [];
    list.push(world);
    placed.set(id, list);
    return { slot: list.length - 1, matrix: world };
  };
  const hits: THREE.Mesh[] = [];
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });
  const white = mat(0xf2f3f1, { roughness: 0.4, metalness: 0.18 });
  const steel = mat(0x8f9692, { metalness: 0.65, roughness: 0.32 });
  const wood = mat(0xb07d4a, { roughness: 0.82 });
const backDark = mat(0x2c2b2e, { roughness: 0.6 });
const frameDark = mat(0x2a2a2d, { metalness: 0.4, roughness: 0.45 });

  function priceStrip(id: string, width: number) {
    const info = o.info(id);
    const map = canvasTex(512, 96, (g) => {
      g.fillStyle = '#ffd23f'; g.fillRect(0, 0, 512, 96);
      g.fillStyle = '#1f1a05'; g.textBaseline = 'middle';
      g.font = `600 34px ${FONT}`; g.fillText(info.name, 16, 50, 320);
      g.textAlign = 'right'; g.font = `800 48px ${FONT}`; g.fillText(info.price, 496, 50);
    });
    return new THREE.Mesh(new THREE.PlaneGeometry(width, width * 0.1875), new THREE.MeshBasicMaterial({ map }));
  }

  function buildFace(face: ShelfFace) {
    // lokal koordinat: x – rəf boyunca, +z – alıcıya tərəf
    const f = new THREE.Group();
    f.position.set(face.x, 0, face.z);
    f.rotation.y = face.facing === '+x' ? Math.PI / 2 : face.facing === '-x' ? -Math.PI / 2 : 0;
    S.add(f);
    f.updateMatrixWorld(true);
    const L = face.length;
    const depth = 0.58;
    const levels = face.kind === 'produce' ? [0.55, 1.15] : [0.2, 0.78, 1.36, 1.94];
    box(L, face.kind === 'produce' ? 1.7 : 2.55, 0.05, face.kind === 'fridge' ? mat(0xcfe4ee) : face.kind === 'shelf' ? backDark : white, 0, face.kind === 'produce' ? 0.85 : 1.275, -depth / 2, f);
    box(L, 0.18, depth, mat(0x2b302d), 0, 0.09, 0, f);
    levels.forEach((y) => {
      box(L, 0.04, depth, face.kind === 'produce' ? wood : white, 0, y - 0.02, 0, f);
      box(L, 0.06, 0.015, mat(0xd71920), 0, y - 0.04, depth / 2 + 0.005, f, false);
      if (face.kind === 'produce') {
        box(L, 0.12, 0.03, wood, 0, y + 0.05, depth / 2 - 0.015, f);
      }
    });
    for (let x = -L / 2; x <= L / 2 + 0.01; x += L / 4) box(0.035, face.kind === 'produce' ? 1.7 : 2.55, 0.035, face.kind === 'shelf' ? frameDark : steel, x, face.kind === 'produce' ? 0.85 : 1.275, depth / 2 - 0.02, f);
    if (face.kind === 'fridge') {
      box(L, 0.22, depth + 0.14, mat(0xdfe7ea, { metalness: 0.4 }), 0, 2.66, 0.04, f);
      box(L, 0.04, 0.04, new THREE.MeshBasicMaterial({ color: 0xeafaff }), 0, 2.52, depth / 2, f, false);
    }
    const board = textPlane(face.sign, Math.min(3.6, L * 0.34), 0.4, face.color);
    // rəf başlığı: tünd çərçivə üstündə kateqoriya lövhəsi
    if (face.kind === 'shelf') box(L, 0.46, depth + 0.04, frameDark, 0, 2.77, 0, f);
    add(board, 0, face.kind === 'produce' ? 2.35 : face.kind === 'shelf' ? 2.77 : 3.02, face.kind === 'shelf' ? depth / 2 + 0.03 : depth / 2 - 0.2, f);

    const seg = L / face.ids.length;
    face.ids.forEach((id, i) => {
      const s = SPEC[id];
      const start = -L / 2 + i * seg;
      const gap = s.shape === 'fruit' ? 0.012 : 0.035;
      const count = Math.max(1, Math.floor((seg - 0.12) / (s.w + gap)));
      const used = count * (s.w + gap);
      const at = (k: number) => start + (seg - used) / 2 + k * (s.w + gap) + s.w / 2;
      const front = depth / 2 - s.d / 2 - 0.05;
      const loose = s.shape === 'fruit';
      levels.forEach((y) => {
        // ən yuxarı rəf əl çatmır – yalnız dekor
        const reachable = y < 1.7;
        for (let k = 0; k < count; k++) {
          const x = at(k);
          const piece = stock(id, f, x, y, front);
          // arxa sıra (dərinlik hissi)
          if (s.d < 0.24) stock(id, f, x + (loose ? 0.04 : 0), y + (loose ? 0.03 : 0), front - s.d - 0.015);
          if (loose) stock(id, f, x - 0.02, y, front - 2 * (s.d + 0.015));
          if (!reachable) continue;
          const tall = Math.max(s.h, 0.18);
          const hit = new THREE.Mesh(new THREE.BoxGeometry(s.w + gap, tall + 0.04, s.d + 0.06), hitMat);
          add(hit, x, y + tall / 2, front, f);
          hit.userData.index = items.length;
          hits.push(hit);
          items.push({ id, ...piece, hit });
        }
        add(priceStrip(id, 0.72), start + seg / 2, y - 0.1, depth / 2 + 0.02, f);
      });
    });
  }
  SHELF_FACES.forEach(buildFace);

  placed.forEach((matrices, id) => {
    const proto = prototype(id);
    const parts = (proto.children as THREE.Mesh[]).map((child) => {
      child.updateMatrix();
      const inst = new THREE.InstancedMesh(child.geometry, child.material, matrices.length);
      inst.castShadow = child.castShadow;
      inst.receiveShadow = true;
      inst.frustumCulled = false; // nümunələr bütün mağazaya yayılıb
      matrices.forEach((m, i) => inst.setMatrixAt(i, new THREE.Matrix4().multiplyMatrices(m, child.matrix)));
      S.add(inst);
      return { mesh: inst, local: child.matrix.clone() };
    });
    instances.set(id, parts);
  });
  const HIDDEN = new THREE.Matrix4().makeScale(0, 0, 0);
  const setVisible = (index: number, on: boolean) => {
    const it = items[index];
    if (!it) return;
    instances.get(it.id)?.forEach((p) => {
      p.mesh.setMatrixAt(it.slot, on ? new THREE.Matrix4().multiplyMatrices(it.matrix, p.local) : HIDDEN);
      p.mesh.instanceMatrix.needsUpdate = true;
    });
    it.hit.visible = on;
  };

  /* ---------- kassa ---------- */
  const TILL_X = CHECKOUT.x + 0.6;
  const SCAN_X = -0.2; // skanerin piştaxta daxilindəki yeri
  const PAD = { x0: 6.0, x1: 7.3, z0: CHECKOUT.z - 1.05, z1: CHECKOUT.z + 1.05 };
  const till = new THREE.Group();
  // piştaxta divara paralel durur, kassir divarla piştaxta arasındadır; alıcı -x tərəfdən yaxınlaşır
  add(till, TILL_X, 0, CHECKOUT.z);
  till.rotation.y = -Math.PI / 2;
  box(2.6, 0.92, 0.9, mat(0xe5e1d8), 0, 0.46, 0, till);
  box(2.7, 0.07, 1, mat(0x2f3532, { roughness: 0.25, metalness: 0.3 }), 0, 0.955, 0, till);
  box(0.08, 0.35, 0.08, steel, 0.6, 1.15, 0, till);
  box(0.55, 0.38, 0.05, mat(0x14181a, { roughness: 0.15 }), 0.6, 1.45, 0, till);
  box(0.4, 0.12, 0.3, mat(0x23282a), -0.2, 1.05, 0.1, till);
  box(2.6, 0.18, 0.04, mat(0xd71920), 0, 0.78, 0.46, till, false);
  add(textPlane('KASSA', 1.8, 0.42, '#d71920', '#ffd23f'), 0, 2.75, 0, till);
  const tillBack = add(textPlane('KASSA', 1.8, 0.42, '#d71920', '#ffd23f'), 0, 2.75, -0.01, till);
  tillBack.rotation.y = Math.PI;
  const tillHit = new THREE.Mesh(new THREE.BoxGeometry(2.7, 1.8, 1.1), hitMat);
  add(tillHit, 0, 0.9, 0, till);
  tillHit.userData.index = -1;
  hits.push(tillHit);

  // konveyer lenti və kassir (alıcılar +z tərəfdən yaxınlaşır, kassir arxadadır)
  const belt = mat(0x1b1d1f, { roughness: 0.8 });
  box(1.15, 0.05, 0.5, belt, -0.6, 1.0, 0.12, till);
  for (let i = 0; i < 6; i++) box(1.15, 0.052, 0.018, mat(0x3a3d40), -0.6, 1.0, -0.1 + i * 0.08, till, false);
  [-0.17, 0.37].forEach((z) => box(1.2, 0.07, 0.03, mat(0xffd23f, { metalness: 0.3 }), -0.6, 1.03, z, till, false));
  // barkod skaneri (lentin sonunda), qırmızı lazer xətti və məhsulların düşdüyü kağız torba
  box(0.16, 0.012, 0.36, mat(0x0b0d0e, { roughness: 0.2, metalness: 0.4 }), SCAN_X, 1.03, 0.12, till, false);
  const laser = add(new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.012, 0.36), new THREE.MeshBasicMaterial({ color: 0xff2a2a })), SCAN_X, 1.045, 0.12, till);
  laser.visible = false;
  box(0.3, 0.32, 0.22, mat(0xb98a55, { roughness: 0.9 }), 0.95, 1.15, 0.12, till);
  // alıcının dayanacağı zona: yalnız burada ödəniş qəbul olunur
  const padMat = mat(0xffd23f, { roughness: 0.6 });
  box(PAD.x1 - PAD.x0, 0.006, PAD.z1 - PAD.z0, new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.22, depthWrite: false }), (PAD.x0 + PAD.x1) / 2, 0.008, (PAD.z0 + PAD.z1) / 2, undefined, false);
  [[(PAD.x0 + PAD.x1) / 2, PAD.z0, PAD.x1 - PAD.x0, 0.05], [(PAD.x0 + PAD.x1) / 2, PAD.z1, PAD.x1 - PAD.x0, 0.05], [PAD.x0, (PAD.z0 + PAD.z1) / 2, 0.05, PAD.z1 - PAD.z0], [PAD.x1, (PAD.z0 + PAD.z1) / 2, 0.05, PAD.z1 - PAD.z0]]
    .forEach(([x, z, w, d]) => box(w, 0.012, d, padMat, x, 0.012, z, undefined, false));
  const cashier = add(new THREE.Group(), 0.35, 0, -1.0, till);
  const skin = mat(0xf0c9a0, { roughness: 0.7 }), shirt = mat(0xffd23f, { roughness: 0.65 }), cap = mat(0xd71920, { roughness: 0.6 });
  box(0.3, 0.85, 0.2, mat(0x23262b), 0, 0.43, 0, cashier);
  box(0.46, 0.62, 0.26, shirt, 0, 1.16, 0, cashier);
  box(0.47, 0.1, 0.27, cap, 0, 0.98, 0, cashier, false);
  box(0.12, 0.1, 0.01, white, -0.1, 1.3, 0.135, cashier, false);
  let cashArm: THREE.Mesh | null = null;
  [-1, 1].forEach((side) => {
    const arm = box(0.1, 0.5, 0.1, shirt, side * 0.29, 1.2, 0.1, cashier);
    arm.rotation.x = -(side < 0 ? 1.05 : 0.7);
    if (side > 0) cashArm = arm;
  });
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 20, 14), skin);
  head.castShadow = true;
  add(head, 0, 1.62, 0, cashier);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.14, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat(0x3a2a20));
  add(hair, 0, 1.64, -0.01, cashier).rotation.x = -0.25;
  box(0.3, 0.05, 0.3, cap, 0, 1.75, 0.01, cashier, false);
  box(0.24, 0.025, 0.14, cap, 0, 1.74, 0.17, cashier, false);
  [-0.045, 0.045].forEach((x) => add(new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 6), mat(0x111111)), x, 1.63, 0.125, cashier));
  const hello = canvasTex(512, 160, (g) => {
    g.fillStyle = '#fff'; g.beginPath(); g.roundRect(6, 6, 500, 118, 28); g.fill();
    g.beginPath(); g.moveTo(236, 120); g.lineTo(262, 156); g.lineTo(284, 120); g.fill();
    g.fillStyle = '#221716'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 40px ${FONT}`;
    g.fillText('Salam! Xoş gəlmisiniz.', 256, 66, 460);
  });
  add(new THREE.Mesh(new THREE.PlaneGeometry(1.05, 0.33), new THREE.MeshBasicMaterial({ map: hello, transparent: true })), 0.35, 2.25, -0.7, till);

  // səbət dirəkləri və dekor
  for (let i = 0; i < 4; i++) box(0.55, 0.07, 0.42, mat(0xd71920), -8.6, 0.12 + i * 0.09, 9.6, undefined, true);

  /* ---------- bəzək: posterlər, rəf sonu stendləri, yolka, arabalar, giriş ---------- */
  const imagePlane = (src: string, w: number, h: number) => {
    const map = new THREE.TextureLoader().load(src, () => { R.shadowMap.needsUpdate = true; });
    map.anisotropy = 8;
    return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map }));
  };
  const red = mat(0xd71920), gold = mat(0xffd23f, { metalness: 0.3, roughness: 0.35 }), dark = mat(0x2b2224);

  // divarlar boyu marka zolaqları
  ([[-10.88, -1, Math.PI / 2, 28], [10.88, -1, -Math.PI / 2, 28], [0, -13.88, 0, 22], [0, 11.88, Math.PI, 22]] as const).forEach(([x, z, ry, len]) => {
    const g = add(new THREE.Group(), x, 0, z);
    g.rotation.y = ry;
    box(len, 0.34, 0.02, red, 0, 3.86, 0, g, false);
    box(len, 0.07, 0.02, gold, 0, 3.64, 0, g, false);
    box(len, 0.22, 0.02, red, 0, 0.11, 0, g, false);
  });

  // kampaniya posterləri (çərçivəli)
  const poster = (src: string, w: number, x: number, y: number, z: number, ry: number) => {
    const h = w * (1184 / 2200);
    const g = add(new THREE.Group(), x, y, z);
    g.rotation.y = ry;
    box(w + 0.16, h + 0.16, 0.05, gold, 0, 0, 0, g, false);
    add(imagePlane(src, w, h), 0, 0, 0.035, g);
  };
  poster('/banners/mega-endirim.webp', 4.4, 10.85, 2.15, 0, -Math.PI / 2);
  poster('/banners/mega-baba.webp', 4.4, 10.85, 2.15, -7, -Math.PI / 2);
  poster('/banners/mega-baba.webp', 4, -6.4, 1.9, 11.84, Math.PI);
  poster('/banners/mega-endirim.webp', 4, 5, 1.9, 11.84, Math.PI);

  // giriş: şüşə qapı
  const glass = new THREE.MeshStandardMaterial({ color: 0xbfe6f5, transparent: true, opacity: 0.55, roughness: 0.08, metalness: 0.3 });
  [-0.85, 0.85].forEach((x) => {
    box(1.6, 2.6, 0.04, glass, x - 0.6, 1.3, 11.82, undefined, false);
    box(0.05, 0.7, 0.06, steel, x < 0 ? -0.72 : -0.48, 1.2, 11.78, undefined, false);
  });
  [-2.3, -0.6, 1.1].forEach((x) => box(0.1, 2.7, 0.1, dark, x, 1.35, 11.82, undefined, false));
  box(3.5, 0.12, 0.12, dark, -0.6, 2.72, 11.82, undefined, false);

  // döşəmədə kassaya gedən oxlar
  const arrowMap = canvasTex(128, 128, (g) => {
    g.fillStyle = '#ffd23f';
    g.beginPath(); g.moveTo(64, 10); g.lineTo(116, 66); g.lineTo(88, 66); g.lineTo(88, 118); g.lineTo(40, 118); g.lineTo(40, 66); g.lineTo(12, 66); g.closePath(); g.fill();
  });
  const arrowMat = new THREE.MeshBasicMaterial({ map: arrowMap, transparent: true, opacity: 0.8, depthWrite: false });
  [5.7, 6.4].forEach((x) => {
    const a = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.6), arrowMat);
    a.rotation.set(-Math.PI / 2, 0, -Math.PI / 2);
    add(a, x, 0.012, CHECKOUT.z + 0.55);
  });

  // rəf sonu stendləri: endirim qutuları və lövhə
  const boxColors = [0xd71920, 0xffd23f, 0x1c7c3b, 0x0e7490].map((c) => mat(c, { roughness: 0.4 }));
  [-5, 0, 5].forEach((x, n) => {
    box(1.5, 0.16, 0.55, wood, x, 0.08, 4.36);
    [4, 3, 2].forEach((count, row) => {
      for (let i = 0; i < count; i++) {
        const px = x + (i - (count - 1) / 2) * 0.34;
        box(0.3, 0.3, 0.3, boxColors[(n + row + i) % boxColors.length], px, 0.31 + row * 0.31, 4.36);
        box(0.18, 0.1, 0.005, white, px, 0.31 + row * 0.31, 4.513, undefined, false);
      }
    });
    add(textPlane(['ENDİRİM −50%', 'HƏFTƏNİN TƏKLİFİ', 'YENİ İL SOVQATI'][n], 1.5, 0.36, '#d71920', '#ffe27a'), x, 1.62, 4.1);
  });

  // Yeni il yolkası və hədiyyələr
  const tree = add(new THREE.Group(), -8.2, 0, 5.8);
  box(0.24, 0.5, 0.24, mat(0x6b4423), 0, 0.25, 0, tree);
  const needles = mat(0x17653a, { roughness: 0.85 });
  const bulbs = [0xff4040, 0xffd23f, 0x4fc3ff, 0xffffff].map((c) => new THREE.MeshBasicMaterial({ color: c }));
  const bulb = new THREE.SphereGeometry(0.055, 10, 8);
  ([[0.95, 1.1, 0.95], [0.74, 0.95, 1.55], [0.52, 0.85, 2.15]] as const).forEach(([r, h, y], level) => {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(r, h, 24), needles);
    cone.castShadow = true;
    add(cone, 0, y, 0, tree);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + level;
      const at = 0.2 + (i % 3) * 0.2;
      add(new THREE.Mesh(bulb, bulbs[(i + level) % bulbs.length]), Math.cos(a) * r * (1 - at) * 1.04, y - h / 2 + at * h, Math.sin(a) * r * (1 - at) * 1.04, tree);
    }
  });
  add(new THREE.Mesh(new THREE.OctahedronGeometry(0.17), new THREE.MeshBasicMaterial({ color: 0xffd23f })), 0, 2.72, 0, tree);
  ([[0.75, 0.55, 0.36], [-0.7, 0.6, 0.3], [0.1, 0.9, 0.26]] as const).forEach(([x, z, size], i) => {
    box(size, size, size, boxColors[i], x, size / 2, z, tree);
    box(size * 1.02, size * 1.02, size * 0.16, white, x, size / 2, z, tree);
  });

  // alış-veriş arabaları
  const wire = mat(0xb9c0c4, { metalness: 0.8, roughness: 0.28 });
  [7.2, 8].forEach((z) => {
    const cart = add(new THREE.Group(), -8.7, 0, z);
    box(0.8, 0.03, 0.5, wire, 0, 0.55, 0, cart);
    [-0.25, 0.25].forEach((side) => [0.68, 0.8, 0.92].forEach((y) => box(0.8, 0.025, 0.02, wire, 0, y, side, cart)));
    [-0.4, 0.4].forEach((end) => {
      [0.68, 0.8, 0.92].forEach((y) => box(0.02, 0.025, 0.5, wire, end, y, 0, cart));
      [-0.25, 0.25].forEach((side) => {
        box(0.025, 0.8, 0.025, wire, end, 0.52, side, cart);
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.04, 14), dark);
        wheel.rotation.x = Math.PI / 2;
        add(wheel, end, 0.07, side, cart);
      });
    });
    box(0.05, 0.05, 0.56, red, 0.48, 0.98, 0, cart);
  });

  // rəf cərgələrinin başında tavandan asılan kateqoriya lövhələri
  [-5, 0, 5].forEach((gx) => {
    const text = SHELF_FACES.filter((face) => face.kind === 'shelf' && Math.abs(face.x - gx) < 1).sort((a, b) => a.x - b.x).map((face) => face.sign).join('  ·  ');
    ([[4.55, 0], [-8.6, Math.PI]] as const).forEach(([z, ry]) => {
      const g = add(new THREE.Group(), gx, 3.25, z);
      g.rotation.y = ry;
      box(2.5, 0.6, 0.06, dark, 0, 0, 0, g, false);
      box(2.5, 0.05, 0.07, gold, 0, -0.32, 0, g, false);
      add(textPlane(text, 2.36, 0.46, '#d71920'), 0, 0, 0.035, g);
      const back = add(textPlane(text, 2.36, 0.46, '#d71920'), 0, 0, -0.035, g);
      back.rotation.y = Math.PI;
      [-1, 1].forEach((side) => box(0.03, 0.7, 0.03, steel, side * 1.1, 0.65, 0, g, false));
    });
  });

  /* ---------- birinci şəxsin arabası (ekranın altında; divar/rəfə girib kəsilməsin deyə həmişə üstdə çəkilir) ---------- */
  S.add(cam);
  const overlay = <T extends THREE.Material>(m: T) => { m.depthTest = false; return m; };
  const redO = overlay(mat(0xd71920, { roughness: 0.35 }));
  const cartG = add(new THREE.Group(), 0, -0.4, -1.05, cam);
  const cartBase = { s: 0.72, y: -0.4 };
  let cartBump = 0; // məhsul düşəndə araba azca yırğalanır
  cartG.rotation.x = 0.4;
  const ob = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number) => {
    const q = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    q.renderOrder = 20;
    return add(q, x, y, z, cartG);
  };
  /** iki nöqtə arasında dəyirmi boru (məftil / dəstək) */
  const tube = (a: THREE.Vector3, b: THREE.Vector3, r: number, m: THREE.Material) => {
    const len = a.distanceTo(b);
    const q = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 6), m);
    q.position.copy(a).add(b).multiplyScalar(0.5);
    q.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
    q.renderOrder = 20;
    cartG.add(q);
    return q;
  };
  const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const chrome = overlay(mat(0xe6ebee, { metalness: 0.35, roughness: 0.35, envMapIntensity: 0.6 }));
  const yellowO = overlay(mat(0xffd23f, { roughness: 0.4 }));
  // taban: yarışıq plastik + məftil şəbəkəsi
  ob(0.74, 0.014, 0.5, overlay(mat(0x8f979b, { transparent: true, opacity: 0.5, roughness: 0.5 })), 0, 0, 0);
  for (let i = -3; i <= 3; i++) tube(V(i * 0.115, 0.006, -0.25), V(i * 0.115, 0.006, 0.25), 0.004, chrome);
  for (let k = -2; k <= 2; k++) tube(V(-0.37, 0.006, k * 0.1), V(0.37, 0.006, k * 0.1), 0.004, chrome);
  // yuxarı genişlənən dörd divar: şaquli məftillər və üfüqi halqalar
  const BW = 0.37, BD = 0.25, TW = 0.45, TD = 0.31, H = 0.28;
  const corner = (sx: number, sz: number, top: boolean) => (top ? V(sx * TW, H, sz * TD) : V(sx * BW, 0, sz * BD));
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) tube(corner(sx, sz, false), corner(sx, sz, true), 0.009, chrome);
  const lerp3 = (a: THREE.Vector3, b: THREE.Vector3, t: number) => a.clone().lerp(b, t);
  const cartWall = (c0: [number, number], c1: [number, number], n: number) => {
    const b0 = corner(c0[0], c0[1], false), b1 = corner(c1[0], c1[1], false), t0 = corner(c0[0], c0[1], true), t1 = corner(c1[0], c1[1], true);
    for (let k = 1; k < n; k++) tube(lerp3(b0, b1, k / n), lerp3(t0, t1, k / n), 0.0045, chrome);
    for (const h of [0.34, 0.68]) tube(lerp3(b0, t0, h), lerp3(b1, t1, h), 0.0045, chrome);
  };
  cartWall([-1, -1], [1, -1], 8); // ön
  cartWall([-1, 1], [1, 1], 8); // arxa (alıcıya yaxın)
  cartWall([-1, -1], [-1, 1], 5);
  cartWall([1, -1], [1, 1], 5);
  // yuxarı halqa
  for (const [a, b] of [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]] as const) tube(corner(a[0], a[1], true), corner(b[0], b[1], true), 0.012, chrome);
  // tutacaq: qırmızı plastik, iki dəstəklə; ortasında sarı zolaq
  const hy = H + 0.13, hz = TD + 0.1;
  tube(V(-0.36, H, TD), V(-0.36, hy, hz), 0.012, chrome);
  tube(V(0.36, H, TD), V(0.36, hy, hz), 0.012, chrome);
  tube(V(-0.47, hy, hz), V(0.47, hy, hz), 0.026, redO);
  tube(V(-0.1, hy, hz), V(0.1, hy, hz), 0.03, yellowO);
  // alt çərçivə
  tube(V(-BW, -0.02, -BD), V(-BW, -0.02, BD), 0.01, chrome);
  tube(V(BW, -0.02, -BD), V(BW, -0.02, BD), 0.01, chrome);

  // 3D maskotlar: bir dəfə yüklənir; hazır olanda şəkil lövhəsi dəyişir, xəta olarsa lövhə qalır
  const standees: { rig: THREE.Group; base: THREE.Vector3; ph: number; mixer?: THREE.AnimationMixer }[] = [];
  let gltfLoader: Promise<import('three/examples/jsm/loaders/GLTFLoader.js').GLTFLoader> | null = null;
  const getLoader = () => (gltfLoader ??= Promise.all([
    import('three/examples/jsm/loaders/GLTFLoader.js'),
    // @ts-expect-error – paketin bu faylı tip bəyanatı olmadan göndərilir
    import('three/examples/jsm/libs/meshopt_decoder.module.js')
  ]).then(([{ GLTFLoader }, { MeshoptDecoder }]) => new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)));
  const loadStandee = (url: string, x: number, plane: THREE.Object3D) => {
    getLoader()
      .then((l) => l.loadAsync(url))
      .then((g) => {
        if (disposed) return;
        const model = g.scene;
        const b0 = new THREE.Box3().setFromObject(model);
        const k = MODEL_H / Math.max(b0.max.y - b0.min.y, 1e-3);
        model.scale.multiplyScalar(k);
        const b1 = new THREE.Box3().setFromObject(model);
        // ayaqlar postamentin üstünə (y=0.12), ortası postamentin ortasına oturur
        model.position.set(-(b1.min.x + b1.max.x) / 2, -b1.min.y, -(b1.min.z + b1.max.z) / 2);
        model.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
        const rig = new THREE.Group();
        rig.add(model);
        rig.position.set(x, 0.12, 7.05);
        rig.rotation.y = Math.atan2(-1 - x, 9 - 7.05); // oyunçunun gəldiyi tərəfə baxır (billboard deyil)
        S.add(rig);
        const st: (typeof standees)[number] = { rig, base: rig.scale.clone(), ph: x * 2.3 };
        if (g.animations.length) { st.mixer = new THREE.AnimationMixer(model); st.mixer.clipAction(g.animations[0]).play(); }
        standees.push(st);
        plane.parent?.remove(plane);
        R.shadowMap.needsUpdate = true;
      })
      .catch(() => { /* fayl yoxdur və ya xətalıdır – köhnə lövhə qalır */ });
  };

  // kassanın yanında növbə ilə duran maskotlar (saytdakılarla eyni): hər birinin duruş kadrı, 320x360
  Object.values(MASCOTS).forEach((m, i) => {
    const sheet = new Image();
    const map = canvasTex(320, 360, () => {});
    sheet.onload = () => {
      (map.image as HTMLCanvasElement).getContext('2d')?.drawImage(sheet, 0, 0, 320, 360, 0, 0, 320, 360);
      map.needsUpdate = true;
    };
    sheet.src = `${m.sheets}/idle.webp`;
    const x = 3.7 + i * 1.05;
    const plane = add(new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.35), new THREE.MeshBasicMaterial({ map, alphaTest: 0.4, transparent: true, side: THREE.DoubleSide })), x, 0.8, 7.05);
    box(0.7, 0.12, 0.35, red, x, 0.06, 7.05);
    const model = MODEL_OF[(Object.keys(MASCOTS) as MascotId[])[i]];
    if (model) loadStandee(model, x, plane);
  });

  /* ---------- baxılan məhsulun çərçivəsi ---------- */
  const unit = new THREE.BoxGeometry(1, 1, 1);
  const glow = new THREE.LineSegments(new THREE.EdgesGeometry(unit), new THREE.LineBasicMaterial({ color: 0xffd23f }));
  glow.add(new THREE.Mesh(unit, new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.22, depthWrite: false })));
  glow.visible = false;
  S.add(glow);
  const mark = (index: number) => {
    const hit = index >= 0 ? items[index].hit : null;
    glow.visible = !!hit;
    if (!hit) return;
    hit.matrixWorld.decompose(glow.position, glow.quaternion, glow.scale);
    const p = (hit.geometry as THREE.BoxGeometry).parameters;
    glow.scale.set(p.width, p.height, p.depth);
  };

  /* ---------- hərəkət ---------- */
  const solids = [
    ...[-5, 0, 5].map((x) => ({ x0: x - 0.92, x1: x + 0.92, z0: -8.05, z1: 4.65 })),
    { x0: -9.2, x1: -7.2, z0: 4.8, z1: 6.8 }, // yolka
    { x0: -9.2, x1: -8.2, z0: 6.8, z1: 8.4 }, // arabalar
    { x0: 3.2, x1: 6.0, z0: 6.85, z1: 7.25 }, // kassanın yanındakı maskot lövhələri
    { x0: TILL_X - 0.55, x1: BOUNDS.x + 1, z0: CHECKOUT.z - 1.45, z1: CHECKOUT.z + 1.45 } // piştaxta + kassirin işçi sahəsi
  ];
  const blocked = (x: number, z: number) => solids.some((b) => x > b.x0 - 0.28 && x < b.x1 + 0.28 && z > b.z0 - 0.28 && z < b.z1 + 0.28);
  const pos = new THREE.Vector3(-2.5, EYE, 9);
  let yaw = 0, pitch = -0.08;
  const moves = new Set<Move>();
  const stick = { x: 0, y: 0 };
  const KEYS: Record<string, Move> = { KeyW: 'forward', ArrowUp: 'forward', KeyS: 'back', ArrowDown: 'back', KeyA: 'left', KeyD: 'right', ArrowLeft: 'turnLeft', ArrowRight: 'turnRight', KeyQ: 'turnLeft', KeyE: 'turnRight' };
  let paused = true;
  const onKey = (down: boolean) => (e: KeyboardEvent) => {
    // baxılan məhsul: Enter / Boşluq – arabaya, Backspace – rəfə qaytar
    if (down && !held && !paused && e.code === 'Backspace') { e.preventDefault(); o.onUndo(); return; }
    if (down && held && !paused && (e.code === 'Enter' || e.code === 'Space' || e.code === 'Backspace')) {
      e.preventDefault();
      if (e.code === 'Backspace') release(); else confirm();
      return;
    }
    const m = KEYS[e.code];
    if (!m || (down && paused)) return;
    e.preventDefault();
    if (down) moves.add(m); else moves.delete(m);
  };
  const keyDown = onKey(true), keyUp = onKey(false);
  const clearMoves = () => moves.clear();

  const ray = new THREE.Raycaster();
  const mouse = new THREE.Vector2();
  let drag: { x: number; y: number; moved: boolean; id: number } | null = null;
  let hover: { cx: number; cy: number } | null = null;
  /** siçan kilidi dəstəklənmirsə siçan da barmaq kimi sürüşdürür */
  const noLock = !canvas.requestPointerLock || !window.matchMedia('(pointer: fine)').matches;
  const locked = () => document.pointerLockElement === canvas;
  const lock = () => {
    if (noLock || locked()) return;
    // xam hərəkət (sistemin sürətləndirməsi olmadan); dəstəklənmirsə adi kilid
    const plain = () => Promise.resolve(canvas.requestPointerLock()).catch(() => {});
    try {
      const raw = canvas.requestPointerLock({ unadjustedMovement: true }) as unknown as Promise<void> | undefined;
      raw?.catch((e: DOMException) => { if (e.name === 'NotSupportedError') plain(); });
    } catch { plain(); }
  };
  const lockChange = () => {
    drag = null;
    if (!locked()) { moves.clear(); mark(-1); o.onHover(null, 0, 0); }
    o.onLock(locked());
  };
  const lockError = () => { if (!document.hasFocus()) return; o.onLock(false); };
  const look = (e: MouseEvent) => {
    if (paused || !locked()) return;
    // bəzi brauzerlərdə nadir hallarda çox böyük sıçrayış gəlir – kəsilir
    const dx = Math.max(-300, Math.min(300, e.movementX)), dy = Math.max(-300, Math.min(300, e.movementY));
    yaw -= dx * MOUSE;
    pitch = clampPitch(pitch - dy * MOUSE);
  };
  /** klik/toxunuş: göstərilən nöqtədəki məhsulu götürür */
  const take = (clientX: number, clientY: number) => {
    // məhsul gözün qarşısındadırsa, klik onu arabaya atır
    if (held) { confirm(); return; }
    const hit = cast(clientX, clientY);
    if (!hit) return;
    const index = hit.object.userData.index as number;
    if (hit.distance > (index < 0 ? 5 : REACH)) { o.onTooFar(); return; }
    if (index < 0) { document.exitPointerLock?.(); o.onCheckoutClick(); return; }
    beginHold(index);
  };
  const center = () => {
    const r = canvas.getBoundingClientRect();
    return { cx: r.left + r.width / 2, cy: r.top + r.height / 2 };
  };
  const cast = (clientX: number, clientY: number) => {
    const r = canvas.getBoundingClientRect();
    mouse.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(mouse, cam);
    // rəfin arxasındakı məhsul "görünməyən" sayılır: ən yaxın vuruş götürülür
    // rəfin arxa tərəfindəki məhsul arxa divarın içindən götürülməsin: yalnız üzü bizə baxanlar
    return ray.intersectObjects(hits.filter((h) => h.visible), false)
      .find((i) => (i.object.userData.index as number) < 0 || !i.object.parent || i.object.parent.worldToLocal(cam.position.clone()).z > 0);
  };
  const ease = (t: number) => t * t * (3 - 2 * t);
  const detach = (x?: THREE.Object3D) => x?.parent?.remove(x);
  interface Fly { arc?: number; obj: THREE.Object3D; from: THREE.Vector3; to: () => THREE.Vector3; s0: number; s1: number; q0: THREE.Quaternion; q1?: THREE.Quaternion; t: number; dur: number; done: () => void }
  const flying: Fly[] = [];
  const tasks: { t: number; fn: () => void }[] = [];
  let scanPulse = 0;
  let scanning = false;
  let audio: AudioContext | null = null;
  const beep = () => {
    try {
      audio ??= new AudioContext();
      const osc = audio.createOscillator(), g = audio.createGain();
      osc.type = 'square'; osc.frequency.value = 1900; g.gain.value = 0.05;
      osc.connect(g).connect(audio.destination);
      osc.start(); osc.stop(audio.currentTime + 0.09);
    } catch { /* səs olmasa da oyun davam edir */ }
  };
  const beltClones: THREE.Object3D[] = [];
  /** rəfdəki ədəd klonlanır; materiallar ayrıca olur və həmişə üstdə çəkilir (rəfə/divara batmasın) */
  const overlayClone = (src: THREE.Object3D) => {
    const c = src.clone();
    c.traverse((n) => {
      const m = n as THREE.Mesh;
      if (!m.isMesh) return;
      const one = (x: THREE.Material) => { const y = x.clone(); y.depthTest = false; return y; };
      m.material = Array.isArray(m.material) ? m.material.map(one) : one(m.material);
      m.renderOrder = 30;
      m.castShadow = false;
    });
    return c;
  };
  interface Held { index: number; id: string; holder: THREE.Group; t: number; spin: number; base: number }
  let held: Held | null = null;
  const HOLD_AT = new THREE.Vector3(-0.12, -0.02, -0.95);
  /** arabadakı məhsullar: açar – rəfdəki ədədin nömrəsi */
  const cartItems = new Map<number, THREE.Object3D>();
  const inCart = new Set<number>();
  const cartPoint = (n: number) => new THREE.Vector3((((n * 37) % 100) / 100 - 0.5) * 0.55, 0.06 + Math.min(5, cartItems.size) * 0.018, (((n * 57) % 100) / 100 - 0.5) * 0.28);
  function beginHold(index: number) {
    const item = items[index], spec = SPEC[item.id];
    setVisible(index, false);
    const holder = new THREE.Group();
    const model = overlayClone(prototype(item.id));
    model.position.y = -spec.h / 2;
    holder.add(model);
    item.matrix.decompose(holder.position, holder.quaternion, holder.scale);
    holder.position.y += spec.h / 2;
    holder.scale.setScalar(1);
    S.add(holder);
    held = { index, id: item.id, holder, t: 0, spin: 0, base: Math.max(1, Math.min(3, 0.4 / Math.max(spec.w, spec.h, spec.d))) };
    o.onInspect(item.id, index);
  }
  function confirm() {
    if (!held) return;
    const h = held;
    held = null;
    o.onInspect(null, -1);
    inCart.add(h.index);
    o.onPick(h.id, h.index);
    flying.push({
      obj: h.holder, from: h.holder.position.clone(), to: () => cartG.localToWorld(cartPoint(h.index)), s0: h.holder.scale.x, s1: 0.55, q0: h.holder.quaternion.clone(), t: 0, dur: 0.45,
      done: () => {
        detach(h.holder);
        if (!inCart.has(h.index)) return; // uçuş zamanı geri qaytarılıbsa, arabaya düşmür
        h.holder.scale.setScalar(0.55);
        h.holder.position.copy(cartPoint(h.index));
        h.holder.rotation.set(0, h.index * 2.1, 0);
        cartG.add(h.holder);
        cartItems.set(h.index, h.holder);
        cartBump = 1;
      }
    });
  }
  function release() {
    if (!held) return;
    const h = held, item = items[h.index];
    held = null;
    o.onInspect(null, -1);
    const to = new THREE.Vector3(), q1 = new THREE.Quaternion();
    item.matrix.decompose(to, q1, new THREE.Vector3());
    to.y += SPEC[h.id].h / 2;
    flying.push({ obj: h.holder, from: h.holder.position.clone(), to: () => to, s0: h.holder.scale.x, s1: 1, q0: h.holder.quaternion.clone(), q1, t: 0, dur: 0.4, done: () => { S.remove(h.holder); setVisible(h.index, true); } });
  }

  const down = (e: PointerEvent) => {
    if (paused) return;
    if (e.button === 2) { if (held) release(); else o.onUndo(); return; }
    if (e.button !== 0) return;
    if (e.pointerType === 'mouse' && !noLock) {
      // kilidli halda nişangahdakı götürülür; kilid yoxdursa ilk klik oyuna qaytarır
      if (locked()) { const c = center(); take(c.cx, c.cy); } else lock();
      return;
    }
    drag = { x: e.clientX, y: e.clientY, moved: false, id: e.pointerId };
    canvas.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent) => {
    hover = e.pointerType === 'mouse' && noLock ? { cx: e.clientX, cy: e.clientY } : null;
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 7) return;
    drag.moved = true;
    yaw += dx * 0.0045;
    pitch = clampPitch(pitch + dy * 0.0035);
    drag.x = e.clientX; drag.y = e.clientY;
  };
  const up = (e: PointerEvent) => {
    const d = drag;
    drag = null;
    if (d && !d.moved && !paused) take(e.clientX, e.clientY);
  };
  const leave = () => { hover = null; mark(-1); o.onHover(null, 0, 0); };
  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', () => { drag = null; });
  canvas.addEventListener('pointerleave', leave);
  // ekran kənarından sürüşdürmə brauzerin "geri" jestinə çevrilməsin
  const hold = (e: TouchEvent) => e.preventDefault();
  canvas.addEventListener('touchstart', hold, { passive: false });
  const noMenu = (e: Event) => e.preventDefault();
  canvas.addEventListener('contextmenu', noMenu);
  document.addEventListener('pointerlockchange', lockChange);
  document.addEventListener('pointerlockerror', lockError);
  document.addEventListener('mousemove', look);
  window.addEventListener('keydown', keyDown);
  window.addEventListener('keyup', keyUp);
  window.addEventListener('blur', clearMoves);

  const resize = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    R.setSize(w, h, false);
    cam.aspect = w / h;
    cam.fov = cam.aspect < 1 ? 84 : 66;
    // dar ekranda görüş bucağı geniş olur: araba da kiçik çəkilir
    cartBase.s = cam.aspect < 1 ? 0.46 : 0.72;
    cartBase.y = cam.aspect < 1 ? -0.5 : -0.4;
    cam.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();

  const pace = { f: 0, s: 0 };
  const clock = new THREE.Clock();
  let raf = 0, atTill = false, frames = 0, disposed = false;
  function frame() {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), 0.05);
    if (scanning) {
      // kassir barkod oxuyarkən kamera lentə baxır, hərəkət dayanır
      const p = till.localToWorld(new THREE.Vector3(-0.5, 1.0, 0.1));
      const ty = Math.atan2(-(p.x - pos.x), -(p.z - pos.z));
      let d = ty - yaw;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      const k = 1 - Math.exp(-dt * 5);
      yaw += d * k;
      pitch += (-0.3 - pitch) * k;
      pace.f = pace.s = 0;
    } else if (!paused) {
      yaw += ((moves.has('turnLeft') ? 1 : 0) - (moves.has('turnRight') ? 1 : 0)) * 1.9 * dt;
      let f = (moves.has('forward') ? 1 : 0) - (moves.has('back') ? 1 : 0);
      let s = (moves.has('right') ? 1 : 0) - (moves.has('left') ? 1 : 0);
      let speed = f || s ? WALK / Math.hypot(f, s) : 0;
      if (stick.x || stick.y) { f = stick.y; s = stick.x; speed = WALK; } // analoq: əyilmə qədər sürət
      const ease = 1 - Math.exp(-dt * 14);
      pace.f += (f * speed - pace.f) * ease;
      pace.s += (s * speed - pace.s) * ease;
      if (Math.abs(pace.f) + Math.abs(pace.s) > 0.01) {
        const nx = pos.x + (-Math.sin(yaw) * pace.f + Math.cos(yaw) * pace.s) * dt;
        const nz = pos.z + (-Math.cos(yaw) * pace.f - Math.sin(yaw) * pace.s) * dt;
        const cx = Math.max(-BOUNDS.x, Math.min(BOUNDS.x, nx));
        const cz = Math.max(BOUNDS.zMin, Math.min(BOUNDS.zMax, nz));
        if (!blocked(cx, pos.z)) pos.x = cx;
        if (!blocked(pos.x, cz)) pos.z = cz;
      }
    }
    cam.position.copy(pos);
    cam.rotation.set(pitch, yaw, 0);
    cam.updateMatrixWorld(true);

    const near = pos.x > PAD.x0 && pos.x < PAD.x1 + 0.1 && pos.z > PAD.z0 && pos.z < PAD.z1;
    if (near !== atTill) { atTill = near; o.onZone(near); }

    // nişangahın (kilid yoxdursa kursorun) altındakı məhsul işıqlanır
    const aim = locked() ? center() : hover;
    if (held) {
      // məhsul gözün qarşısına gəlir, böyüyür və yavaş fırlanır
      held.t = Math.min(1, held.t + dt / 0.5);
      held.spin += dt * 1.1;
      const k = 1 - Math.exp(-dt * 9);
      held.holder.position.lerp(HOLD_AT.clone().applyMatrix4(cam.matrixWorld), k);
      held.holder.scale.setScalar(1 + (held.base - 1) * ease(held.t));
      held.holder.quaternion.slerp(cam.quaternion.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0.18, held.spin, 0))), k);
      if (frames % 2 === 0) { mark(-1); o.onHover(null, 0, 0); }
    } else if (aim && !drag?.moved && !paused && frames % 2 === 0) {
      const hit = cast(aim.cx, aim.cy);
      const index = hit && hit.distance <= REACH ? (hit.object.userData.index as number) : -1;
      mark(index);
      const r = canvas.getBoundingClientRect();
      o.onHover(index >= 0 ? items[index].id : null, aim.cx - r.left, aim.cy - r.top);
      canvas.style.cursor = index >= 0 ? 'pointer' : 'default';
    }

    cartBump = Math.max(0, cartBump - dt * 3.2);
    const bump = Math.sin(cartBump * Math.PI);
    cartG.scale.setScalar(cartBase.s * (1 + bump * 0.04));
    cartG.position.y = cartBase.y - bump * 0.03;
    for (let i = tasks.length - 1; i >= 0; i--) {
      tasks[i].t -= dt;
      if (tasks[i].t <= 0) { const [{ fn }] = tasks.splice(i, 1); fn(); }
    }
    if (scanPulse > 0) {
      scanPulse = Math.max(0, scanPulse - dt);
      const k = 1 - scanPulse / 0.45;
      laser.visible = scanPulse > 0.05 && Math.floor(k * 8) % 2 === 0;
      if (cashArm) cashArm.rotation.x = -0.7 - Math.sin(Math.PI * k) * 0.55;
    } else if (cashArm) { cashArm.rotation.x = -0.7; laser.visible = false; }
    for (let i = flying.length - 1; i >= 0; i--) {
      const fl = flying[i];
      fl.t += dt / fl.dur;
      const t = Math.min(fl.t, 1), e = ease(t);
      fl.obj.position.lerpVectors(fl.from, fl.to(), e);
      fl.obj.position.y += Math.sin(Math.PI * t) * (fl.arc ?? 0.12);
      fl.obj.scale.setScalar(fl.s0 + (fl.s1 - fl.s0) * e);
      if (fl.q1) fl.obj.quaternion.slerpQuaternions(fl.q0, fl.q1, e);
      if (t >= 1) { flying.splice(i, 1); fl.done(); }
    }
    // fotolar yükləndikcə ilk saniyələrdə kölgə yenilənir
    if (frames < 90 && frames % 30 === 0) R.shadowMap.needsUpdate = true;
    // maskotların yüngül idle hərəkəti: nəfəs (scale y ±1%) və yırğalanma; hazır animasiya varsa o oynayır
    if (standees.length) {
      const t = performance.now() / 1000;
      for (const st of standees) {
        if (st.mixer) st.mixer.update(dt);
        else {
          st.rig.rotation.z = Math.sin(t * 0.9 + st.ph) * 0.025;
          st.rig.rotation.x = Math.sin(t * 0.6 + st.ph) * 0.01;
        }
        st.rig.scale.y = st.base.y * (1 + Math.sin(t * 1.6 + st.ph) * 0.01);
      }
      if (!lite && frames % 12 === 0 && Math.hypot(pos.x - 5, pos.z - 7) < 9) R.shadowMap.needsUpdate = true;
    }
    frames++;
    R.render(S, cam);
  }
  frame();

  const show = (index: number) => setVisible(index, true);
  return {
    lock,
    setStick(x, y) { stick.x = paused ? 0 : x; stick.y = paused ? 0 : y; },
    setMove(m, on) { if (on && !paused) moves.add(m); else moves.delete(m); },
    confirm,
    release,
    putBack(key) {
      inCart.delete(key);
      const h = cartItems.get(key);
      cartItems.delete(key);
      if (!h) { show(key); return; }
      // arabadan rəfdəki öz yerinə geri uçur
      const from = new THREE.Vector3(), q0 = new THREE.Quaternion(), sc = new THREE.Vector3();
      h.updateWorldMatrix(true, false);
      h.matrixWorld.decompose(from, q0, sc);
      detach(h);
      h.position.copy(from);
      h.quaternion.copy(q0);
      h.scale.copy(sc);
      S.add(h);
      const it = items[key], to = new THREE.Vector3(), q1 = new THREE.Quaternion();
      it.matrix.decompose(to, q1, new THREE.Vector3());
      to.y += SPEC[it.id].h / 2;
      flying.push({ obj: h, from, to: () => to, s0: sc.x, s1: 1, q0, q1, t: 0, dur: 0.5, done: () => { S.remove(h); show(key); } });
    },
    checkout(onScan, onDone0) {
      const list = [...cartItems.keys()];
      if (!list.length) { onDone0(); return; }
      scanning = true;
      moves.clear(); stick.x = stick.y = 0;
      const onDone = () => { scanning = false; onDone0(); };
      cartItems.forEach((x) => { x.visible = false; });
      const start = new THREE.Vector3(-1.0, 0, 0.12), scan = new THREE.Vector3(SCAN_X, 0, 0.12), end = new THREE.Vector3(0.05, 0, 0.12), bag = new THREE.Vector3(0.95, 0, 0.12);
      const tq = till.quaternion.clone();
      list.forEach((key, n) => {
        const id = items[key].id, spec = SPEC[id], lift = 1.025 + spec.h / 2;
        tasks.push({ t: n * 1.3, fn: () => {
          const h = new THREE.Group(), m = prototype(id).clone();
          m.position.y = -spec.h / 2;
          h.add(m);
          cartG.getWorldPosition(h.position);
          S.add(h);
          beltClones.push(h);
          const at = (v: THREE.Vector3, y = lift) => new THREE.Vector3(v.x, y, v.z);
          flying.push({ obj: h, from: h.position.clone(), to: () => till.localToWorld(at(start)), s0: 0.55, s1: 1, q0: h.quaternion.clone(), q1: tq, t: 0, dur: 0.5, done: () => {
            S.remove(h); till.add(h); h.position.copy(at(start)); h.quaternion.identity(); h.scale.setScalar(1);
            // lentlə skanerə
            flying.push({ obj: h, arc: 0, from: h.position.clone(), to: () => at(scan), s0: 1, s1: 1, q0: h.quaternion.clone(), t: 0, dur: 0.55, done: () => {
              beep(); scanPulse = 0.45; onScan(id);
              tasks.push({ t: 0.5, fn: () => {
                flying.push({ obj: h, arc: 0, from: h.position.clone(), to: () => at(end), s0: 1, s1: 1, q0: h.quaternion.clone(), t: 0, dur: 0.3, done: () => {
                  flying.push({ obj: h, arc: 0.18, from: h.position.clone(), to: () => at(bag, 1.3), s0: 1, s1: 0.25, q0: h.quaternion.clone(), t: 0, dur: 0.45, done: () => {
                    till.remove(h);
                    if (n === list.length - 1) tasks.push({ t: 0.3, fn: onDone });
                  } });
                } });
              } });
            } });
          } });
        } });
      });
    },
    unscan() { cartItems.forEach((x) => { x.visible = true; }); },
    reset() {
      tasks.length = 0; scanPulse = 0; scanning = false;
      beltClones.splice(0).forEach((x) => detach(x));
      cartItems.forEach((x) => { x.visible = true; });
      detach(held?.holder);
      held = null;
      flying.splice(0).forEach((fl) => detach(fl.obj));
      cartItems.forEach((x) => detach(x));
      cartItems.clear();
      inCart.clear();
      items.forEach((_, i) => show(i)); pos.set(-2.5, EYE, 9); yaw = 0; pitch = -0.08; pace.f = pace.s = 0; moves.clear(); },
    setPaused(p) {
      paused = p;
      if (p && held) { const h = held; held = null; S.remove(h.holder); setVisible(h.index, true); o.onInspect(null, -1); }
      if (p) { moves.clear(); stick.x = stick.y = 0; drag = null; hover = null; pace.f = pace.s = 0; mark(-1); o.onHover(null, 0, 0); if (locked()) document.exitPointerLock(); } },
    dispose() {
      disposed = true;
      void audio?.close();
      cancelAnimationFrame(raf);
      ro.disconnect();
      document.removeEventListener('pointerlockchange', lockChange);
      document.removeEventListener('pointerlockerror', lockError);
      document.removeEventListener('mousemove', look);
      if (locked()) document.exitPointerLock();
      window.removeEventListener('keydown', keyDown);
      window.removeEventListener('keyup', keyUp);
      window.removeEventListener('blur', clearMoves);
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerup', up);
      canvas.removeEventListener('pointerleave', leave);
      canvas.removeEventListener('touchstart', hold);
      canvas.removeEventListener('contextmenu', noMenu);
      S.traverse((obj) => {
        const m = obj as THREE.Mesh;
        m.geometry?.dispose();
        const list = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
        list.forEach((x) => { (x as THREE.MeshStandardMaterial).map?.dispose(); x.dispose(); });
      });
      R.dispose();
    }
  };
}
