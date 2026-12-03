/**
 * Oyunun 3D mağazası (three.js): birinci şəxsdən gəzinti, rəflərdən məhsul götürmək.
 * React tərəfi yalnız HUD-u idarə edir; səhnə `onPick`, `onHover`, `onZone` ilə xəbər verir.
 */
import * as THREE from 'three';
import { CHECKOUT, SHELF_FACES, type ShelfFace } from '@/data/game';

const FONT = '"Manrope", system-ui, "Segoe UI", sans-serif';
const EYE = 1.6;
const REACH = 3.4;
const BOUNDS = { x: 9.5, zMin: -11.6, zMax: 10.4 };

export type Move = 'forward' | 'back' | 'left' | 'right' | 'turnLeft' | 'turnRight';

export interface GameOptions {
  canvas: HTMLCanvasElement;
  info: (id: string) => { name: string; price: string };
  /** Məhsul götürüldü. `key` – rəfdəki konkret ədəd (geri qaytarmaq üçün) */
  onPick: (id: string, key: number) => void;
  onTooFar: () => void;
  onHover: (id: string | null, x: number, y: number) => void;
  onZone: (atCheckout: boolean) => void;
  onCheckoutClick: () => void;
}

export interface GameController {
  setMove: (m: Move, on: boolean) => void;
  putBack: (key: number) => void;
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
  const R = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  R.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
  R.shadowMap.enabled = true;
  R.shadowMap.type = THREE.PCFSoftShadowMap;
  R.shadowMap.autoUpdate = false; // səhnə statikdir – kölgə bir dəfə hesablanır
  const S = new THREE.Scene();
  S.background = new THREE.Color(0xd9ddda);
  S.fog = new THREE.Fog(0xd9ddda, 18, 48);
  const cam = new THREE.PerspectiveCamera(66, 1, 0.05, 80);
  cam.rotation.order = 'YXZ';

  S.add(new THREE.HemisphereLight(0xffffff, 0x8a857a, 0.72));
  const sun = new THREE.DirectionalLight(0xfff3df, 0.42);
  sun.position.set(5, 11, 6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -15, right: 15, top: 17, bottom: -17, near: 1, far: 32 });
  sun.shadow.bias = -0.0006;
  S.add(sun);

  /* ---------- köməkçilər ---------- */
  const mat = (color: string | number, extra: THREE.MeshStandardMaterialParameters = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.05, ...extra });
  const add = <T extends THREE.Object3D>(obj: T, x: number, y: number, z: number, parent: THREE.Object3D = S): T => {
    obj.position.set(x, y, z);
    parent.add(obj);
    return obj;
  };
  const box = (w: number, h: number, d: number, m: THREE.Material | THREE.Material[], x: number, y: number, z: number, parent?: THREE.Object3D, shadow = true) => {
    const q = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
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
    g.fillStyle = '#d6d2c8'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2200; i++) { g.fillStyle = Math.random() < 0.5 ? '#ffffff2c' : '#7d776b1f'; g.fillRect(Math.random() * 256, Math.random() * 256, 2, 2); }
    g.strokeStyle = '#b3aea2'; g.lineWidth = 2; g.strokeRect(0, 0, 256, 256);
  });
  floorMap.wrapS = floorMap.wrapT = THREE.RepeatWrapping;
  floorMap.repeat.set(22, 28);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(22, 28), mat(0xffffff, { map: floorMap, roughness: 0.28, metalness: 0.12 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  add(floor, 0, 0, -1);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(22, 28), new THREE.MeshBasicMaterial({ color: 0xcfd3cf }));
  ceil.rotation.x = Math.PI / 2;
  add(ceil, 0, 4.2, -1);
  const lamp = new THREE.MeshBasicMaterial({ color: 0xffffff });
  for (let x = -8; x <= 8; x += 4) for (let z = -12; z <= 10; z += 4.4) box(0.5, 0.05, 1.8, lamp, x, 4.17, z, undefined, false);
  const wall = mat(0xe8e5dc, { roughness: 0.92 });
  box(0.2, 4.2, 28, wall, -11, 2.1, -1, undefined, false);
  box(0.2, 4.2, 28, wall, 11, 2.1, -1, undefined, false);
  box(22, 4.2, 0.2, wall, 0, 2.1, -14, undefined, false);
  box(22, 4.2, 0.2, wall, 0, 2.1, 12, undefined, false);
  box(22, 0.5, 0.05, mat(0x1c7c3b), 0, 3.3, 11.86, undefined, false);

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
    box(L, face.kind === 'produce' ? 1.7 : 2.55, 0.05, face.kind === 'fridge' ? mat(0xcfe4ee) : white, 0, face.kind === 'produce' ? 0.85 : 1.275, -depth / 2, f);
    box(L, 0.18, depth, mat(0x2b302d), 0, 0.09, 0, f);
    levels.forEach((y) => {
      box(L, 0.04, depth, face.kind === 'produce' ? wood : white, 0, y - 0.02, 0, f);
      box(L, 0.06, 0.015, mat(0x1c7c3b), 0, y - 0.04, depth / 2 + 0.005, f, false);
      if (face.kind === 'produce') {
        box(L, 0.12, 0.03, wood, 0, y + 0.05, depth / 2 - 0.015, f);
      }
    });
    for (let x = -L / 2; x <= L / 2 + 0.01; x += L / 4) box(0.035, face.kind === 'produce' ? 1.7 : 2.55, 0.035, steel, x, face.kind === 'produce' ? 0.85 : 1.275, depth / 2 - 0.02, f);
    if (face.kind === 'fridge') {
      box(L, 0.22, depth + 0.14, mat(0xdfe7ea, { metalness: 0.4 }), 0, 2.66, 0.04, f);
      box(L, 0.04, 0.04, new THREE.MeshBasicMaterial({ color: 0xeafaff }), 0, 2.52, depth / 2, f, false);
    }
    const board = textPlane(face.sign, Math.min(3.6, L * 0.34), 0.4, face.color);
    add(board, 0, face.kind === 'produce' ? 2.35 : 3.02, depth / 2 - 0.2, f);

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
  const till = new THREE.Group();
  add(till, CHECKOUT.x, 0, CHECKOUT.z);
  box(2.6, 0.92, 0.9, mat(0xe5e1d8), 0, 0.46, 0, till);
  box(2.7, 0.07, 1, mat(0x2f3532, { roughness: 0.25, metalness: 0.3 }), 0, 0.955, 0, till);
  box(0.08, 0.35, 0.08, steel, 0.6, 1.15, 0, till);
  box(0.55, 0.38, 0.05, mat(0x14181a, { roughness: 0.15 }), 0.6, 1.45, 0, till);
  box(0.4, 0.12, 0.3, mat(0x23282a), -0.2, 1.05, 0.1, till);
  box(2.6, 0.18, 0.04, mat(0x1c7c3b), 0, 0.78, 0.46, till, false);
  add(textPlane('KASSA', 1.8, 0.42, '#7a2fa8'), 0, 2.75, 0, till);
  const tillBack = add(textPlane('KASSA', 1.8, 0.42, '#7a2fa8'), 0, 2.75, -0.01, till);
  tillBack.rotation.y = Math.PI;
  const tillHit = new THREE.Mesh(new THREE.BoxGeometry(2.7, 1.8, 1.1), hitMat);
  add(tillHit, 0, 0.9, 0, till);
  tillHit.userData.index = -1;
  hits.push(tillHit);

  // səbət dirəkləri və dekor
  for (let i = 0; i < 4; i++) box(0.55, 0.07, 0.42, mat(0x1c7c3b), -8.6, 0.12 + i * 0.09, 9.6, undefined, true);

  /* ---------- hərəkət ---------- */
  const solids = [
    ...[-5, 0, 5].map((x) => ({ x0: x - 0.92, x1: x + 0.92, z0: -8.05, z1: 4.05 })),
    { x0: CHECKOUT.x - 1.4, x1: CHECKOUT.x + 1.4, z0: CHECKOUT.z - 0.55, z1: CHECKOUT.z + 0.55 }
  ];
  const blocked = (x: number, z: number) => solids.some((b) => x > b.x0 - 0.28 && x < b.x1 + 0.28 && z > b.z0 - 0.28 && z < b.z1 + 0.28);
  const pos = new THREE.Vector3(-2.5, EYE, 9);
  let yaw = 0, pitch = -0.08;
  const moves = new Set<Move>();
  const KEYS: Record<string, Move> = { KeyW: 'forward', ArrowUp: 'forward', KeyS: 'back', ArrowDown: 'back', KeyA: 'left', KeyD: 'right', ArrowLeft: 'turnLeft', ArrowRight: 'turnRight', KeyQ: 'turnLeft', KeyE: 'turnRight' };
  let paused = true;
  const onKey = (down: boolean) => (e: KeyboardEvent) => {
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
  const cast = (clientX: number, clientY: number) => {
    const r = canvas.getBoundingClientRect();
    mouse.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(mouse, cam);
    // rəfin arxasındakı məhsul "görünməyən" sayılır: ən yaxın vuruş götürülür
    return ray.intersectObjects(hits.filter((h) => h.visible), false)[0];
  };
  const flying: { obj: THREE.Object3D; from: THREE.Vector3; t: number }[] = [];

  const down = (e: PointerEvent) => {
    if (paused) return;
    drag = { x: e.clientX, y: e.clientY, moved: false, id: e.pointerId };
    canvas.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent) => {
    hover = e.pointerType === 'mouse' ? { cx: e.clientX, cy: e.clientY } : null;
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 7) return;
    drag.moved = true;
    yaw += dx * 0.0045;
    pitch = Math.max(-0.75, Math.min(0.5, pitch + dy * 0.0035));
    drag.x = e.clientX; drag.y = e.clientY;
  };
  const up = (e: PointerEvent) => {
    const d = drag;
    drag = null;
    if (!d || d.moved || paused) return;
    const hit = cast(e.clientX, e.clientY);
    if (!hit) return;
    const index = hit.object.userData.index as number;
    if (hit.distance > (index < 0 ? 5 : REACH)) { o.onTooFar(); return; }
    if (index < 0) { o.onCheckoutClick(); return; }
    const item = items[index];
    setVisible(index, false);
    const clone = prototype(item.id).clone();
    item.matrix.decompose(clone.position, clone.quaternion, clone.scale);
    S.add(clone);
    flying.push({ obj: clone, from: clone.position.clone(), t: 0 });
    o.onPick(item.id, index);
  };
  const leave = () => { hover = null; o.onHover(null, 0, 0); };
  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', () => { drag = null; });
  canvas.addEventListener('pointerleave', leave);
  window.addEventListener('keydown', keyDown);
  window.addEventListener('keyup', keyUp);
  window.addEventListener('blur', clearMoves);

  const resize = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    R.setSize(w, h, false);
    cam.aspect = w / h;
    cam.fov = cam.aspect < 1 ? 84 : 66;
    cam.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();

  const clock = new THREE.Clock();
  let raf = 0, atTill = false, frames = 0;
  function frame() {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), 0.05);
    if (!paused) {
      yaw += ((moves.has('turnLeft') ? 1 : 0) - (moves.has('turnRight') ? 1 : 0)) * 1.9 * dt;
      const f = (moves.has('forward') ? 1 : 0) - (moves.has('back') ? 1 : 0);
      const s = (moves.has('right') ? 1 : 0) - (moves.has('left') ? 1 : 0);
      if (f || s) {
        const speed = (3.2 * dt) / Math.hypot(f, s);
        const nx = pos.x + (-Math.sin(yaw) * f + Math.cos(yaw) * s) * speed;
        const nz = pos.z + (-Math.cos(yaw) * f - Math.sin(yaw) * s) * speed;
        const cx = Math.max(-BOUNDS.x, Math.min(BOUNDS.x, nx));
        const cz = Math.max(BOUNDS.zMin, Math.min(BOUNDS.zMax, nz));
        if (!blocked(cx, pos.z)) pos.x = cx;
        if (!blocked(pos.x, cz)) pos.z = cz;
      }
    }
    cam.position.copy(pos);
    cam.rotation.set(pitch, yaw, 0);
    cam.updateMatrixWorld(true);

    const near = Math.hypot(pos.x - CHECKOUT.x, pos.z - CHECKOUT.z) < 3.2;
    if (near !== atTill) { atTill = near; o.onZone(near); }

    if (hover && !drag?.moved && !paused && frames % 3 === 0) {
      const hit = cast(hover.cx, hover.cy);
      const index = hit && hit.distance <= REACH ? (hit.object.userData.index as number) : -1;
      const r = canvas.getBoundingClientRect();
      o.onHover(index >= 0 ? items[index].id : null, hover.cx - r.left, hover.cy - r.top);
      canvas.style.cursor = index >= 0 ? 'pointer' : 'grab';
    }

    for (let i = flying.length - 1; i >= 0; i--) {
      const fl = flying[i];
      fl.t += dt / 0.45;
      const t = Math.min(fl.t, 1);
      const target = new THREE.Vector3(0, -0.55, -0.9).applyMatrix4(cam.matrixWorld);
      fl.obj.position.lerpVectors(fl.from, target, t * t * (3 - 2 * t));
      fl.obj.scale.setScalar(1 - 0.5 * t);
      if (t >= 1) { S.remove(fl.obj); flying.splice(i, 1); }
    }
    // fotolar yükləndikcə ilk saniyələrdə kölgə yenilənir
    if (frames < 90 && frames % 30 === 0) R.shadowMap.needsUpdate = true;
    frames++;
    R.render(S, cam);
  }
  frame();

  const show = (index: number) => setVisible(index, true);
  return {
    setMove(m, on) { if (on && !paused) moves.add(m); else moves.delete(m); },
    putBack: show,
    reset() { items.forEach((_, i) => show(i)); pos.set(-2.5, EYE, 9); yaw = 0; pitch = -0.08; moves.clear(); },
    setPaused(p) { paused = p; if (p) { moves.clear(); drag = null; o.onHover(null, 0, 0); } },
    dispose() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener('keydown', keyDown);
      window.removeEventListener('keyup', keyUp);
      window.removeEventListener('blur', clearMoves);
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerup', up);
      canvas.removeEventListener('pointerleave', leave);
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
