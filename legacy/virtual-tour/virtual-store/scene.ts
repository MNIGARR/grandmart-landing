/**
 * Virtual mağazanın 3D səhnəsi (three.js).
 * Kamera səhifənin scroll vəziyyətinə görə rəflər arasında irəliləyir; məhsul klikləndikdə və ya
 * sürüşdürülüb 3D arabaya buraxıldıqda `onAdd` çağırılır (saytın real səbətinə yazılır).
 */
import * as THREE from 'three';

const START_Z = 2;
const MIN_Z = -55;
const SHELF_LEVELS = [0.3, 1.3, 2.3];
const LEVEL_PATTERN = [1, 1, 2, 2, 1];
const FONT = '"Manrope", system-ui, "Segoe UI", sans-serif';

export interface SceneStop {
  z: number;
  yaw: number;
  ids: readonly string[];
  sign?: string;
  signColor?: string;
}
export type TipMode = 'idle' | 'move' | 'drop';

export interface SceneOptions {
  stage: HTMLElement;
  canvas: HTMLCanvasElement;
  /** Hündürlüyü scroll məsafəsini təyin edən konteyner (içində sticky stage) */
  track: HTMLElement;
  tip: HTMLElement;
  stops: readonly SceneStop[];
  priceTag: (productId: string) => { name: string; price: string; old: string };
  fillTip: (el: HTMLElement, productId: string, mode: TipMode) => void;
  onAdd: (productId: string) => void;
  onStop: (index: number) => void;
  onProgress: (progress: number) => void;
  reduced: () => boolean;
}

export interface SceneController {
  setActive: (active: boolean) => void;
  add: (productId: string) => void;
  goTo: (stopIndex: number) => void;
  renderOnce: () => void;
  clearCart: () => void;
  /** Yığılmış məhsulların altındakı işıq yaşıl olur */
  setCollected: (ids: readonly string[]) => void;
  dispose: () => void;
}

interface Placed {
  id: string;
  side: 1 | -1;
  z: number;
  level: number;
  group: THREE.Group;
  baseY: number;
  baseRot: number;
}
interface FlyData { t: number; from: THREE.Vector3; p: Placed }
interface ReturnData { back: number; from: THREE.Vector3; p: Placed }

export function createScene(o: SceneOptions): SceneController {
  const { stage, canvas, track } = o;
  const R = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  R.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  const S = new THREE.Scene();
  S.background = new THREE.Color(0xdfe3df);
  S.fog = new THREE.Fog(0xdfe3df, 16, 62);
  const cam = new THREE.PerspectiveCamera(62, 1, 0.1, 100);
  cam.rotation.order = 'YXZ';
  cam.position.set(0, 1.7, START_Z);
  S.add(cam);
  S.add(new THREE.HemisphereLight(0xffffff, 0x8f8a7e, 0.78));
  const sun = new THREE.DirectionalLight(0xfff4e0, 0.28);
  sun.position.set(2, 6, 3);
  S.add(sun);
  const headLight = new THREE.PointLight(0xfff2d6, 0.35, 16, 1.6);
  headLight.position.set(0, 2.6, -2);
  cam.add(headLight);

  /* ---------- köməkçilər ---------- */
  const mat = (color: number, extra: THREE.MeshStandardMaterialParameters = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0.05, ...extra });
  const mesh = (g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => {
    const q = new THREE.Mesh(g, m);
    q.position.set(x, y, z);
    return q;
  };
  const box = (w: number, h: number, d: number, m: THREE.Material, x = 0, y = 0, z = 0) => mesh(new THREE.BoxGeometry(w, h, d), m, x, y, z);
  const cyl = (a: number, b: number, h: number, m: THREE.Material, x = 0, y = 0, z = 0) => mesh(new THREE.CylinderGeometry(a, b, h, 24), m, x, y, z);
  const sphere = (r: number, m: THREE.Material, x: number, y: number, z: number) => mesh(new THREE.SphereGeometry(r, 24, 18), m, x, y, z);
  const texture = (w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    draw(c.getContext('2d') as CanvasRenderingContext2D, w, h);
    const t = new THREE.CanvasTexture(c);
    t.anisotropy = 8;
    return t;
  };

  /* ---------- döşəmə, tavan, divarlar ---------- */
  const floorTex = texture(256, 256, (g, w, h) => {
    g.fillStyle = '#d9d6ce'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 1400; i++) { g.fillStyle = Math.random() < 0.5 ? '#ffffff30' : '#8d887c22'; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
    g.strokeStyle = '#bbb7ad'; g.lineWidth = 2; g.strokeRect(0, 0, w, h);
  });
  floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping;
  floorTex.repeat.set(6, 54);
  const floor = mesh(new THREE.PlaneGeometry(8.2, 72), mat(0xffffff, { map: floorTex, metalness: 0.12, roughness: 0.32 }), 0, 0, -32);
  floor.rotation.x = -Math.PI / 2;
  S.add(floor);
  const ceiling = mesh(new THREE.PlaneGeometry(8.2, 72), new THREE.MeshBasicMaterial({ color: 0xd5d8d4 }), 0, 4.2, -32);
  ceiling.rotation.x = Math.PI / 2;
  S.add(ceiling);
  const lampMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const lampFrame = new THREE.MeshBasicMaterial({ color: 0xb4b9b5 });
  for (let z = 0; z > -66; z -= 4) [-1.5, 1.5].forEach((x) => { S.add(box(0.56, 0.04, 2.2, lampFrame, x, 4.18, z)); S.add(box(0.44, 0.04, 2.08, lampMat, x, 4.165, z)); });
  // döşəmədə işıq əksi
  const shine = texture(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 2, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
  const shineMat = new THREE.MeshBasicMaterial({ map: shine, transparent: true, depthWrite: false });
  for (let z = -2; z > -64; z -= 4) [-1.5, 1.5].forEach((x) => { const q = mesh(new THREE.PlaneGeometry(1.1, 2.6), shineMat, x, 0.005, z); q.rotation.x = -Math.PI / 2; S.add(q); });

  /* ---------- rəflər ---------- */
  const wallMat = mat(0xe9e7e0, { roughness: 0.9 });
  const shelfMat = mat(0xf3f4f2, { roughness: 0.45, metalness: 0.15 });
  const edgeMat = mat(0x1f8a46, { roughness: 0.4 });
  const postMat = mat(0x9aa19d, { metalness: 0.6, roughness: 0.35 });
  const shade = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.14, depthWrite: false });
  ([-1, 1] as const).forEach((s) => {
    S.add(box(0.1, 4.2, 72, wallMat, s * 4.1, 2.1, -32));
    SHELF_LEVELS.forEach((t) => {
      S.add(box(1, 0.07, 60, shelfMat, s * 3.55, t - 0.035, -32));
      S.add(box(0.03, 0.09, 60, edgeMat, s * 3.04, t - 0.045, -32));
      S.add(box(0.5, 0.005, 60, shade, s * 3.8, t + 0.003, -32));
    });
    S.add(box(1.1, 0.09, 60, shelfMat, s * 3.55, 3.4, -32));
    S.add(box(0.12, 0.28, 60, mat(0x2b2f2d), s * 3.12, 0.12, -32));
    for (let z = -2; z >= -62; z -= 6) S.add(box(0.05, 3.4, 0.07, postMat, s * 3.03, 1.7, z));
  });

  /* ---------- məhsulların yerləşməsi (hər dayanacaq üçün) ---------- */
  const layout: { id: string; side: 1 | -1; z: number; level: number }[] = [];
  o.stops.forEach((st) => st.ids.forEach((id, i) => {
    layout.push({ id, side: i % 2 ? -1 : 1, z: st.z - 4 - i * 1.15, level: LEVEL_PATTERN[i % LEVEL_PATTERN.length] });
  }));
  const free = (s: number, level: number, z: number) => !layout.some((p) => p.side === s && p.level === level && Math.abs(p.z - z) < 0.75);

  /* ---------- real foto ilə qablaşdırmalar ---------- */
  const PACKS: [string, string][] = [
    ['coffee', '#5b3a22'], ['rice', '#b8901f'], ['pasta', '#c2410c'], ['honey', '#a16207'], ['chocolate', '#6b2f12'],
    ['tea', '#166534'], ['juice', '#ea580c'], ['milk', '#1d4ed8'], ['detergent', '#0e7490'], ['soap', '#7c3aed']
  ];
  const packTexture = (id: string, color: string) => {
    const canvasEl = document.createElement('canvas');
    canvasEl.width = 128; canvasEl.height = 192;
    const g = canvasEl.getContext('2d') as CanvasRenderingContext2D;
    const t = new THREE.CanvasTexture(canvasEl);
    t.anisotropy = 4;
    const paint = (img?: HTMLImageElement) => {
      g.fillStyle = color; g.fillRect(0, 0, 128, 192);
      g.fillStyle = '#ffffffee'; g.fillRect(8, 10, 112, 30);
      g.fillStyle = color; g.font = `800 15px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('GRANDMART', 64, 26);
      if (img) {
        const size = Math.min(img.width, img.height);
        g.drawImage(img, (img.width - size) / 2, (img.height - size) / 2, size, size, 8, 52, 112, 112);
      }
      g.fillStyle = '#ffffff55'; g.fillRect(8, 172, 112, 8);
      t.needsUpdate = true;
    };
    paint();
    const img = new Image();
    img.onload = () => paint(img);
    img.src = `/products/${id}.jpg`;
    return t;
  };
  const slots: { d: number; m: THREE.Matrix4 }[] = [];
  const dummy = new THREE.Object3D();
  ([-1, 1] as const).forEach((s) => SHELF_LEVELS.forEach((level, l) => {
    let z = -3;
    while (z > -62) {
      const d = Math.floor(Math.random() * PACKS.length);
      const facings = 2 + Math.floor(Math.random() * 4);
      const h = 0.42 + Math.random() * 0.3;
      const w = 0.24 + Math.random() * 0.08;
      for (let f = 0; f < facings && z > -62; f++) {
        // meyvə bölməsində alt iki rəf yeşiklər üçün saxlanılır
        const produce = z > -15 && l < 2;
        if (!produce && free(s, l, z)) {
          dummy.position.set(s * 3.36, level + h / 2, z);
          dummy.scale.set(0.3, h, w);
          dummy.updateMatrix();
          slots.push({ d, m: dummy.matrix.clone() });
        }
        z -= w + 0.03;
      }
      z -= 0.08;
    }
  }));
  const unit = new THREE.BoxGeometry(1, 1, 1);
  PACKS.forEach(([id, color], d) => {
    const own = slots.filter((x) => x.d === d);
    if (!own.length) return;
    const inst = new THREE.InstancedMesh(unit, new THREE.MeshLambertMaterial({ map: packTexture(id, color) }), own.length);
    own.forEach((x, i) => inst.setMatrixAt(i, x.m));
    S.add(inst);
  });

  /* ---------- taxta yeşiklərdə meyvə-tərəvəz ---------- */
  const crateMat = mat(0xb98552, { roughness: 0.85 });
  const fruitColors = [0xd7263d, 0xf59f0a, 0x84b82a, 0xe63b2e, 0xf4c51c];
  const fruits: THREE.Matrix4[][] = fruitColors.map(() => []);
  let n = 0;
  ([-1, 1] as const).forEach((s) => SHELF_LEVELS.slice(0, 2).forEach((level, l) => {
    for (let z = -3.4; z > -15; z -= 1.05) {
      if (!free(s, l, z)) continue;
      S.add(box(0.04, 0.2, 0.96, crateMat, s * 3.1, level + 0.1, z));
      S.add(box(0.7, 0.2, 0.04, crateMat, s * 3.45, level + 0.1, z + 0.48));
      S.add(box(0.7, 0.2, 0.04, crateMat, s * 3.45, level + 0.1, z - 0.48));
      const kind = n++ % fruitColors.length;
      for (let a = 0; a < 4; a++) for (let b = 0; b < 5; b++) {
        dummy.position.set(s * (3.18 + a * 0.16), level + 0.13 + a * 0.035 + Math.random() * 0.03, z - 0.36 + b * 0.18);
        dummy.scale.setScalar(0.9 + Math.random() * 0.2);
        dummy.updateMatrix();
        fruits[kind].push(dummy.matrix.clone());
      }
    }
  }));
  const fruitGeo = new THREE.SphereGeometry(0.09, 14, 10);
  fruits.forEach((list, k) => {
    const inst = new THREE.InstancedMesh(fruitGeo, mat(fruitColors[k], { roughness: 0.38 }), list.length);
    list.forEach((m, i) => inst.setMatrixAt(i, m));
    S.add(inst);
  });

  /* ---------- seçilə bilən məhsulların qiymət etiketləri ---------- */
  layout.forEach((l) => {
    const info = o.priceTag(l.id);
    const map = texture(384, 128, (g, W, H) => {
      g.fillStyle = '#ffd23f'; g.fillRect(0, 0, W, H);
      g.fillStyle = '#1f1a05'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = `600 34px ${FONT}`; g.fillText(info.name, W / 2, 34, W - 20);
      g.font = `800 56px ${FONT}`; g.fillText(info.price, W * 0.36, 88, W * 0.62);
      g.font = `600 36px ${FONT}`; g.fillStyle = '#7a6412'; g.fillText(info.old, W * 0.8, 90, W * 0.34);
      g.fillRect(W * 0.8 - g.measureText(info.old).width / 2, 89, g.measureText(info.old).width, 3);
    });
    const tag = mesh(new THREE.PlaneGeometry(0.66, 0.22), new THREE.MeshBasicMaterial({ map }), l.side * 3.0, SHELF_LEVELS[l.level] - 0.12, l.z);
    tag.rotation.y = (-l.side * Math.PI) / 2;
    S.add(tag);
  });

  /* ---------- lövhələr ---------- */
  function sign(text: string, x: number, y: number, z: number, w: number, h: number, color: string) {
    const map = texture(1024, Math.round((1024 * h) / w), (g, W, H) => {
      g.fillStyle = color; g.fillRect(0, 0, W, H);
      g.fillStyle = '#fff';
      let size = H * 0.52;
      g.font = `700 ${size}px ${FONT}`;
      while (g.measureText(text).width > W * 0.9) g.font = `700 ${(size -= 4)}px ${FONT}`;
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(text, W / 2, H / 2 + 3);
    });
    S.add(mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map }), x, y, z));
  }
  o.stops.forEach((st) => {
    if (!st.sign) return;
    sign(st.sign, 0, 3.55, st.z - 9, 4.2, 0.56, st.signColor ?? '#1e8f4e');
    [-1.7, 1.7].forEach((x) => S.add(box(0.02, 0.4, 0.02, postMat, x, 4, st.z - 9)));
  });
  sign('GRANDMART', 0, 2.5, -66, 8, 2, '#1c7c3b');
  S.add(mesh(new THREE.PlaneGeometry(8.2, 4.2), new THREE.MeshBasicMaterial({ color: 0xe4e2da }), 0, 2.1, -66.1));
  [-2.4, 2.4].forEach((x) => {
    S.add(box(1.5, 0.95, 3, mat(0xe7e4dc), x, 0.48, -61));
    S.add(box(1.56, 0.07, 3.06, mat(0x3a403d, { roughness: 0.3 }), x, 0.99, -61));
    S.add(box(0.5, 0.36, 0.06, mat(0x161a18), x, 1.35, -60.6));
  });

  /* ---------- məhsul modelləri ---------- */
  function label(text: string, bg: string, fg: string, w: number, h: number, z: number, y: number) {
    const lines = text.split('\n');
    const map = texture(256, Math.round((256 * h) / w), (g, W, H) => {
      g.fillStyle = bg; g.fillRect(0, 0, W, H);
      g.fillStyle = fg; g.font = `800 ${H * (lines.length > 1 ? 0.3 : 0.4)}px ${FONT}`;
      g.textAlign = 'center'; g.textBaseline = 'middle';
      lines.forEach((s, i) => g.fillText(s, W / 2, (H * (i + 0.5)) / lines.length));
    });
    return mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ roughness: 0.6, map }), 0, y, z);
  }
  function glass(color: number, opacity: number, roughness = 0.15) {
    return mat(color, { transparent: true, opacity, roughness });
  }
  function buildModel(id: string): THREE.Group {
    const g = new THREE.Group();
    const A = (x: THREE.Object3D) => g.add(x);
    const heap = (m: THREE.Material, r: number) => [[-0.11, 0, 0.04], [0.11, 0, 0.04], [0, 0, -0.1], [0, 0.17, 0]].forEach((p) => A(sphere(r, m, p[0], r + p[1], p[2])));
    switch (id) {
      case 'apple': heap(mat(0xd7263d, { roughness: 0.3 }), 0.1); break;
      case 'orange': heap(mat(0xff9f1c, { roughness: 0.8 }), 0.1); break;
      case 'tomato': heap(mat(0xe63b2e, { roughness: 0.3 }), 0.095); A(cyl(0.03, 0.03, 0.02, mat(0x2d8a3e), 0, 0.4, 0)); break;
      case 'milk':
        A(box(0.26, 0.34, 0.18, mat(0xffffff), 0, 0.17, 0)); A(box(0.26, 0.08, 0.18, mat(0x2f7de1), 0, 0.38, 0));
        A(cyl(0.03, 0.03, 0.04, mat(0x2f7de1), 0.07, 0.44, 0)); A(label('SÜD\n3.2%', '#2f7de1', '#fff', 0.2, 0.24, 0.092, 0.19)); break;
      case 'juice':
        A(box(0.22, 0.36, 0.16, mat(0xff8a1f), 0, 0.18, 0)); A(box(0.22, 0.04, 0.16, mat(0xfff3c4), 0, 0.38, 0));
        A(label('ŞİRƏ\n100%', '#ffd166', '#c2410c', 0.18, 0.22, 0.082, 0.18)); break;
      case 'rice': A(box(0.26, 0.36, 0.1, mat(0xf2e6c9), 0, 0.18, 0)); A(label('DÜYÜ\nBASMATİ', '#c9a227', '#2b1608', 0.22, 0.26, 0.052, 0.2)); break;
      case 'pasta': A(box(0.2, 0.34, 0.07, mat(0xffc233), 0, 0.17, 0)); A(label('MAKARON', '#e8590c', '#fff', 0.17, 0.24, 0.037, 0.18)); break;
      case 'chocolate': A(box(0.22, 0.3, 0.04, mat(0x5a2d12), 0, 0.15, 0)); A(label('ŞOKOLAD', '#7a3b17', '#fff', 0.18, 0.24, 0.022, 0.15)); break;
      case 'coffee':
        A(cyl(0.1, 0.1, 0.28, mat(0x4a2c1a), 0, 0.14, 0)); A(cyl(0.105, 0.105, 0.04, mat(0x111111), 0, 0.3, 0));
        A(label('QƏHVƏ', '#c9a227', '#2b1608', 0.15, 0.12, 0.101, 0.14)); break;
      case 'honey':
        A(cyl(0.09, 0.09, 0.15, glass(0xe9a007, 0.92, 0.1), 0, 0.075, 0)); A(cyl(0.095, 0.095, 0.03, mat(0xd4af37, { metalness: 0.6 }), 0, 0.165, 0));
        A(label('BAL', '#fff3c4', '#9a5b00', 0.12, 0.08, 0.092, 0.08)); break;
      case 'tea': A(box(0.18, 0.26, 0.1, mat(0x1f7a4d), 0, 0.13, 0)); A(label('ÇAY', '#f1e3b4', '#1f7a4d', 0.15, 0.16, 0.052, 0.14)); break;
      case 'water':
        A(cyl(0.06, 0.06, 0.28, glass(0x9fd8ff, 0.7, 0.05), 0, 0.14, 0)); A(cyl(0.025, 0.04, 0.06, glass(0x9fd8ff, 0.7), 0, 0.31, 0));
        A(cyl(0.028, 0.028, 0.03, mat(0x1d6fd8), 0, 0.355, 0)); A(label('SU', '#1d6fd8', '#fff', 0.1, 0.1, 0.062, 0.12)); break;
      default: A(box(0.2, 0.28, 0.12, mat(0x2ecc71), 0, 0.14, 0));
    }
    return g;
  }

  const hitTargets: THREE.Mesh[] = [];
  const placed: Placed[] = layout.map((l, index) => {
    const group = buildModel(l.id);
    group.scale.setScalar(1.55);
    group.position.set(l.side * 3.55, SHELF_LEVELS[l.level], l.z);
    const baseRot = (-l.side * Math.PI) / 3;
    group.rotation.y = baseRot;
    S.add(group);
    // Hover zamanı məhsul qalxır – sabit, görünməyən toxunuş sahəsi titrəməni aradan qaldırır
    const proxy = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.8, 0.6), new THREE.MeshBasicMaterial({ visible: false }));
    proxy.position.set(l.side * 3.55, SHELF_LEVELS[l.level] + 0.38, l.z);
    proxy.userData.index = index;
    S.add(proxy);
    hitTargets.push(proxy);
    return { ...l, group, baseY: group.position.y, baseRot };
  });

  /* ---------- 3D araba: xrom tor səbət, yaşıl tutacaq ---------- */
  const cart = new THREE.Group();
  cam.add(cart);
  cart.position.set(0, -0.78, -1.9);
  cart.rotation.x = 0.3;
  const chrome = mat(0xc9d0d3, { metalness: 0.75, roughness: 0.28 });
  const grip = mat(0x1f8a46, { roughness: 0.45 });
  const rod = (a: THREE.Vector3, b: THREE.Vector3, r = 0.006, m: THREE.Material = chrome) => {
    const dir = b.clone().sub(a);
    const q = new THREE.Mesh(new THREE.CylinderGeometry(r, r, dir.length(), 6), m);
    q.position.copy(a).addScaledVector(dir, 0.5);
    q.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    cart.add(q);
  };
  const V3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  // alt (dar) və üst (geniş) çərçivə
  const low = [V3(-0.36, 0, -0.22), V3(0.36, 0, -0.22), V3(0.36, 0, 0.22), V3(-0.36, 0, 0.22)];
  const top = [V3(-0.47, 0.3, -0.31), V3(0.47, 0.3, -0.31), V3(0.47, 0.3, 0.29), V3(-0.47, 0.3, 0.29)];
  for (let side = 0; side < 4; side++) {
    const a = side, b = (side + 1) % 4;
    rod(low[a], low[b], 0.009);
    rod(top[a], top[b], 0.016);
    const count = side % 2 ? 7 : 11;
    for (let i = 0; i <= count; i++) rod(low[a].clone().lerp(low[b], i / count), top[a].clone().lerp(top[b], i / count));
    rod(low[a].clone().lerp(top[a], 0.52), low[b].clone().lerp(top[b], 0.52));
  }
  for (let i = 1; i < 10; i++) rod(low[0].clone().lerp(low[1], i / 10), low[3].clone().lerp(low[2], i / 10));
  rod(V3(-0.44, 0.44, 0.4), V3(0.44, 0.44, 0.4), 0.028, grip);
  [-0.44, 0.44].forEach((x) => rod(V3(x, 0.3, 0.29), V3(x, 0.44, 0.4), 0.014));
  const kept: THREE.Object3D[] = [];
  // tapşırıq məhsullarının arxasında döyünən işıq halqası
  const glowMap = texture(128, 128, (g) => {
    const gr = g.createRadialGradient(64, 64, 8, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.55, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  });
  const glows = placed.map((p) => {
    const q = mesh(new THREE.PlaneGeometry(1.15, 1.15), new THREE.MeshBasicMaterial({ map: glowMap, color: 0xffc21f, transparent: true, depthWrite: false }), p.side * 3.95, p.baseY + 0.36, p.z);
    q.rotation.y = (-p.side * Math.PI) / 2;
    S.add(q);
    return { id: p.id, q };
  });
  let shake = 0;

  /* ---------- scroll → kamera ---------- */
  const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
  const stickyTop = () => parseFloat(getComputedStyle(stage).top) || 0;
  function progress() {
    const r = track.getBoundingClientRect();
    return clamp01((stickyTop() - r.top) / Math.max(1, r.height - stage.offsetHeight));
  }
  const zOfProgress = (p: number) => START_Z + p * (MIN_Z - START_Z);
  const progressOfZ = (z: number) => (START_Z - z) / (START_Z - MIN_Z);

  function goTo(i: number) {
    const st = o.stops[i];
    if (!st) return;
    const r = track.getBoundingClientRect();
    const total = Math.max(1, r.height - stage.offsetHeight);
    window.scrollTo({ top: window.scrollY + r.top - stickyTop() + progressOfZ(st.z) * total, behavior: o.reduced() ? 'auto' : 'smooth' });
  }

  /* ---------- siçan / toxunuş ---------- */
  const mouse = new THREE.Vector2(0, 0);
  const raycaster = new THREE.Raycaster();
  const tmp = new THREE.Vector3();
  let over = false;
  let hovered: Placed | null = null;
  let px = 0;
  let py = 0;
  let active = false;
  let currentStop = -1;
  let drag: { p: Placed; sx: number; sy: number; moved: boolean; clone: THREE.Object3D | null; touch: boolean } | null = null;
  const flights: THREE.Object3D[] = [];
  const returning: THREE.Object3D[] = [];

  const setMouse = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    px = e.clientX - r.left;
    py = e.clientY - r.top;
    mouse.set((px / r.width) * 2 - 1, -(py / r.height) * 2 + 1);
  };
  const inZone = () => mouse.y < -0.2 && Math.abs(mouse.x) < 0.45;
  function pick() {
    raycaster.setFromCamera(mouse, cam);
    const hit = raycaster.intersectObjects(hitTargets, false)[0];
    hovered = hit && hit.distance < 24 ? placed[hit.object.userData.index as number] : null;
  }
  const cloneOf = (p: Placed) => {
    const m = p.group.clone(true);
    p.group.getWorldPosition(m.position);
    return m;
  };
  const sendFly = (m: THREE.Object3D, p: Placed) => {
    m.userData = { t: 0, from: m.position.clone(), p } satisfies FlyData;
    flights.push(m);
  };
  const addProduct = (p: Placed) => {
    const m = cloneOf(p);
    m.position.y += 0.25;
    S.add(m);
    sendFly(m, p);
  };
  const sendBack = (m: THREE.Object3D, p: Placed) => {
    m.userData = { back: 0, from: m.position.clone(), p } satisfies ReturnData;
    returning.push(m);
  };

  const onMove = (e: PointerEvent) => {
    over = true;
    setMouse(e);
    if (drag && !drag.moved && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 10) {
      drag.moved = true;
      drag.clone = cloneOf(drag.p);
      S.add(drag.clone);
    }
  };
  const onLeave = () => { over = false; if (!drag) hovered = null; };
  const onDown = (e: PointerEvent) => {
    setMouse(e);
    pick();
    if (!hovered) return;
    if (e.pointerType === 'mouse' && e.button === 0) {
      drag = { p: hovered, sx: e.clientX, sy: e.clientY, moved: false, clone: null, touch: false };
      canvas.setPointerCapture(e.pointerId);
    } else if (e.pointerType !== 'mouse') {
      drag = { p: hovered, sx: e.clientX, sy: e.clientY, moved: false, clone: null, touch: true };
    }
  };
  const onUp = (e: PointerEvent) => {
    const d = drag;
    drag = null;
    if (!d) return;
    if (d.touch && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) > 12) return; // scroll idi, klik deyil
    if (!d.moved) addProduct(d.p);
    else if (d.clone) { if (inZone()) sendFly(d.clone, d.p); else sendBack(d.clone, d.p); }
  };
  const onCancel = () => {
    const d = drag;
    drag = null;
    if (d?.clone) sendBack(d.clone, d.p);
  };
  const onContext = (e: Event) => e.preventDefault();
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerleave', onLeave);
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', onCancel);
  canvas.addEventListener('contextmenu', onContext);

  /* ---------- ölçü ---------- */
  function resize() {
    const w = stage.clientWidth;
    const h = stage.clientHeight;
    if (!w || !h) return;
    R.setSize(w, h, false);
    cam.aspect = w / h;
    cam.fov = cam.aspect < 1 ? 80 : 62;
    cam.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(resize);
  ro.observe(stage);
  resize();

  /* ---------- dövr ---------- */
  const clock = new THREE.Clock();
  let time = 0;
  let raf = 0;
  const setStop = (i: number) => { if (i !== currentStop) { currentStop = i; o.onStop(i); } };

  function frame() {
    raf = active ? requestAnimationFrame(frame) : 0;
    const dt = Math.min(clock.getDelta(), 0.05);
    const k = 1 - Math.exp(-dt * 3.5);
    time += dt;
    const reduced = o.reduced();

    const p = progress();
    const targetZ = zOfProgress(p);
    cam.position.z = reduced ? targetZ : cam.position.z + (targetZ - cam.position.z) * (1 - Math.exp(-dt * 4));

    let yaw = 0;
    let best = 0;
    let bestDist = Infinity;
    o.stops.forEach((s, i) => {
      yaw += s.yaw * Math.max(0, 1 - Math.abs(cam.position.z - s.z) / 7);
      const d = Math.abs(targetZ - s.z);
      if (d < bestDist) { bestDist = d; best = i; }
    });
    setStop(best);
    o.onProgress(p);

    const mx = over ? mouse.x : 0;
    const my = over ? mouse.y : 0;
    cam.rotation.y += (yaw - mx * 0.07 - cam.rotation.y) * k;
    cam.rotation.x += (my * 0.04 - cam.rotation.x) * k;
    cam.position.x += (mx * 0.3 - cam.position.x) * k;
    cam.position.y += (1.7 + my * 0.1 - cam.position.y) * k;

    if (drag) hovered = drag.p; else if (over) pick(); else hovered = null;
    canvas.style.cursor = hovered ? (drag?.moved ? 'grabbing' : 'grab') : 'default';

    const pulse = reduced ? 1 : 1 + Math.sin(time * 4) * 0.08;
    glows.forEach((g) => g.q.scale.setScalar(pulse));
    placed.forEach((q) => {
      const h = q === hovered;
      q.group.position.y += (q.baseY + (h ? 0.22 : 0) - q.group.position.y) * 0.15;
      q.group.rotation.y = h && !reduced ? q.group.rotation.y + 0.05 : q.group.rotation.y + (q.baseRot - q.group.rotation.y) * 0.12;
    });

    if (hovered) {
      o.fillTip(o.tip, hovered.id, drag?.clone ? (inZone() ? 'drop' : 'move') : 'idle');
      const r = canvas.getBoundingClientRect();
      o.tip.style.left = `${Math.min(px + 16, r.width - 200)}px`;
      o.tip.style.top = `${Math.min(py + 16, r.height - 96)}px`;
      o.tip.classList.add('on');
    } else o.tip.classList.remove('on');

    cam.updateMatrixWorld(true);
    if (drag?.clone) {
      raycaster.setFromCamera(mouse, cam);
      raycaster.ray.at(2.6, tmp);
      drag.clone.position.lerp(tmp, 0.4);
      drag.clone.rotation.y += dt * 3;
    }
    const zoom = 1 + (drag?.clone && inZone() ? 0.14 : 0);
    cart.scale.setScalar(cart.scale.x + (zoom - cart.scale.x) * 0.2);

    for (let i = returning.length - 1; i >= 0; i--) {
      const m = returning[i];
      const u = m.userData as ReturnData;
      u.back += dt / 0.35;
      const t = Math.min(u.back, 1);
      u.p.group.getWorldPosition(tmp);
      m.position.lerpVectors(u.from, tmp, t);
      if (t >= 1) { S.remove(m); returning.splice(i, 1); }
    }
    for (let i = flights.length - 1; i >= 0; i--) {
      const m = flights[i];
      const u = m.userData as FlyData;
      u.t += dt / (reduced ? 0.12 : 0.9);
      const t = Math.min(u.t, 1);
      const e = t * t * (3 - 2 * t);
      cart.getWorldPosition(tmp);
      tmp.y += 0.25;
      m.position.lerpVectors(u.from, tmp, e);
      m.position.y += Math.sin(Math.PI * t) * 1.6;
      m.rotation.y += dt * 9;
      m.rotation.x += dt * 3;
      m.scale.setScalar(1.55 * (1 - 0.65 * e));
      if (t >= 1) {
        flights.splice(i, 1);
        cart.attach(m);
        m.position.set((Math.random() - 0.5) * 0.55, 0.14 + Math.random() * 0.06, (Math.random() - 0.5) * 0.25);
        m.rotation.set(0, Math.random() * 6, 0);
        m.scale.setScalar(0.5);
        kept.push(m);
        if (kept.length > 9) cart.remove(kept.shift() as THREE.Object3D);
        if (!reduced) shake = 1;
        o.onAdd(u.p.id);
      }
    }
    shake *= 0.92;
    cart.position.x = Math.sin(time * 45) * 0.03 * shake;
    cart.rotation.z = Math.sin(time * 38) * 0.04 * shake;
    R.render(S, cam);
  }

  return {
    setActive(v) {
      if (v === active) return;
      active = v;
      if (v) { clock.getDelta(); resize(); if (!raf) raf = requestAnimationFrame(frame); }
    },
    setCollected(ids) {
      glows.forEach((g) => (g.q.material as THREE.MeshBasicMaterial).color.setHex(ids.includes(g.id) ? 0x2fbf5a : 0xffc21f));
    },
    add(id) { const p = placed.find((q) => q.id === id); if (p) addProduct(p); },
    goTo,
    renderOnce: frame,
    clearCart() { kept.splice(0).forEach((m) => cart.remove(m)); },
    dispose() {
      active = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerleave', onLeave);
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointercancel', onCancel);
      canvas.removeEventListener('contextmenu', onContext);
      S.traverse((obj) => {
        const m = obj as THREE.Mesh;
        m.geometry?.dispose();
        const mt = m.material as THREE.Material | THREE.Material[] | undefined;
        (Array.isArray(mt) ? mt : mt ? [mt] : []).forEach((x) => {
          (x as THREE.MeshStandardMaterial).map?.dispose();
          x.dispose();
        });
      });
      R.dispose();
    }
  };
}
