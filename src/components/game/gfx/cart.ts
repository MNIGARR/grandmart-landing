/**
 * Alış-veriş arabası: məftil səbət, plastik tutacaq, təkərlər. Həndəsə material üzrə bir mesh-ə birləşdirilir.
 * `CartPack` – səbətin içinə düşən məhsulların təbii yerləşməsi (üst-üstə yığılma, toqquşmasız).
 */
import * as THREE from 'three';
import { BufferGeometryUtils } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { rng, type Kit } from './kit';

/** səbətin ölçüləri (yerli koordinat: +z – alıcıya, +y – yuxarı; mənbə səbətin dibinin mərkəzidir) */
export const BASKET = { x0: 0.27, z0: 0.4, x1: 0.33, z1: 0.5, h: 0.36 };

export const CART_HANDLE = {y:BASKET.h + .17, z:BASKET.z1 + .13, radius:.027} as const;
const UP = new THREE.Vector3(0, 1, 0);
const tubeGeo = (a: THREE.Vector3, b: THREE.Vector3, r: number, seg = 6) => {
  const len = a.distanceTo(b);
  const g = new THREE.CylinderGeometry(r, r, len, seg, 1, false).toNonIndexed();
  const q = new THREE.Quaternion().setFromUnitVectors(UP, b.clone().sub(a).normalize());
  g.applyMatrix4(new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1)));
  return g;
};
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export function buildCart(k: Kit): THREE.Group {
  const wheels:THREE.Group[]=[];
  const { x0, z0, x1, z1, h } = BASKET;
  const chrome: THREE.BufferGeometry[] = [], red: THREE.BufferGeometry[] = [], dark: THREE.BufferGeometry[] = [], grey: THREE.BufferGeometry[] = [], yellow: THREE.BufferGeometry[] = [];
  const corner = (sx: number, sz: number, top: boolean) => (top ? V(sx * x1, h, sz * z1) : V(sx * x0, 0, sz * z0));
  const wire = (a: THREE.Vector3, b: THREE.Vector3, r = 0.0042) => chrome.push(tubeGeo(a, b, r, 5));
  const wall = (c0: [number, number], c1: [number, number], n: number) => {
    const b0 = corner(c0[0], c0[1], false), b1 = corner(c1[0], c1[1], false), t0 = corner(c0[0], c0[1], true), t1 = corner(c1[0], c1[1], true);
    for (let i = 1; i < n; i++) wire(b0.clone().lerp(b1, i / n), t0.clone().lerp(t1, i / n));
    for (const f of [0.34, 0.68]) wire(b0.clone().lerp(t0, f), b1.clone().lerp(t1, f));
  };
  wall([-1, -1], [1, -1], 11);
  wall([-1, 1], [1, 1], 11);
  wall([-1, -1], [-1, 1], 15);
  wall([1, -1], [1, 1], 15);
  // dib şəbəkəsi
  for (let x = -x0; x <= x0 + 0.001; x += 0.054) wire(V(x, 0, -z0), V(x, 0, z0));
  for (let z = -z0; z <= z0 + 0.001; z += 0.1) wire(V(-x0, 0, z), V(x0, 0, z));
  // künc dayaqları və yuxarı halqa
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) {
    chrome.push(tubeGeo(corner(sx, sz, false), corner(sx, sz, true), 0.009, 6));
    const ball = new THREE.SphereGeometry(0.0125, 8, 6).toNonIndexed();
    ball.translate(sx * x1, h, sz * z1);
    chrome.push(ball);
  }
  const ring: [number, number][][] = [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]];
  ring.forEach(([a, b]) => chrome.push(tubeGeo(corner(a[0], a[1], true), corner(b[0], b[1], true), 0.0115, 8)));
  // alt çərçivə: iki uzununa relsi, çarpaz tirlər, təkər dayaqları
  for (const sx of [-1, 1]) {
    chrome.push(tubeGeo(V(sx * 0.235, -0.07, -0.44), V(sx * 0.235, -0.07, 0.4), 0.0105, 8));
    chrome.push(tubeGeo(V(sx * x0, 0, -z0 * 0.85), V(sx * 0.235, -0.07, -0.4), 0.008, 5));
    chrome.push(tubeGeo(V(sx * x0, 0, z0 * 0.85), V(sx * 0.235, -0.07, 0.36), 0.008, 5));
  }
  chrome.push(tubeGeo(V(-0.235, -0.07, -0.44), V(0.235, -0.07, -0.44), 0.0095, 8));
  chrome.push(tubeGeo(V(-0.235, -0.07, 0.4), V(0.235, -0.07, 0.4), 0.0095, 8));
  chrome.push(tubeGeo(V(-0.235, -0.07, 0.0), V(0.235, -0.07, 0.0), 0.007, 6));
  // aşağı rəf (yük üçün): nazik məftil şəbəkəsi
  for (let z = -0.4; z <= 0.38; z += 0.09) wire(V(-0.235, -0.07, z), V(0.235, -0.07, z), 0.0036);
  // təkərlər
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * 0.235, z = sz > 0 ? 0.34 : -0.4;
    const fork = new THREE.BoxGeometry(0.06, 0.05, 0.05).toNonIndexed();
    fork.translate(x, -0.115, z);
    grey.push(fork);
    const stem = tubeGeo(V(x, -0.07, z), V(x, -0.36, z), 0.01, 6);
    grey.push(stem);
    const wheel = new THREE.Group()
    wheel.name='wheel'
    wheel.position.set(x,-.37,z)
    const tire=new THREE.Mesh(new THREE.CylinderGeometry(.06,.06,.038,16),k.mat('#25272b'))
    tire.rotation.z=Math.PI/2
    const rim=new THREE.Mesh(new THREE.CylinderGeometry(.034,.034,.043,12),k.mat('#b5babc'))
    rim.rotation.z=Math.PI/2
    wheel.add(tire,rim)
    k.box(.046,.012,.012,k.mat('#55575a'),0,.018,0,wheel,false)
    wheels.push(wheel)
  }
  // tutacaq: yuxarı-geriyə çıxan iki dayaq və qırmızı plastik dəstək
  const {y:hy,z:hz} = CART_HANDLE;
  for (const sx of [-1, 1]) {
    chrome.push(tubeGeo(V(sx * x1, h, z1), V(sx * 0.31, hy, hz), 0.012, 8));
    const cap = new THREE.SphereGeometry(0.03, 12, 8).toNonIndexed();
    cap.translate(sx * 0.335, hy, hz);
    red.push(cap);
  }
  red.push(tubeGeo(V(-0.335, hy, hz), V(0.335, hy, hz), CART_HANDLE.radius, 14));
  // tutacağın üstündəki yivlər
  for (let i = -6; i <= 6; i++) { if (Math.abs(i) < 2) continue; const t = new THREE.TorusGeometry(0.028, 0.0032, 5, 14).toNonIndexed(); t.rotateY(Math.PI / 2); t.translate(i * 0.04, hy, hz); dark.push(t); }
  // ortada sarı lövhə və sikkə qıfılı
  const plate = new THREE.BoxGeometry(0.16, 0.06, 0.07).toNonIndexed();
  plate.translate(0, hy + 0.004, hz);
  yellow.push(plate);
  const lock = new THREE.CylinderGeometry(0.03, 0.03, 0.02, 14).toNonIndexed();
  lock.rotateX(Math.PI / 2);
  lock.translate(-0.25, hy + 0.04, hz + 0.0);
  dark.push(lock);

  const group = new THREE.Group();
  const mk = (list: THREE.BufferGeometry[], m: THREE.Material) => {
    list.forEach((g) => { for (const n of Object.keys(g.attributes)) if (n !== 'position' && n !== 'normal' && n !== 'uv') g.deleteAttribute(n); });
    const merged = BufferGeometryUtils.mergeBufferGeometries(list);
    list.forEach((g) => g.dispose());
    if (!merged) return;
    const mesh = new THREE.Mesh(merged, m);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  };
  mk(chrome, k.mat('#bcc4c9', { metalness: 0.9, roughness: 0.26, env: 0.95 }));
  mk(red, k.mat('#d71920', { roughness: 0.32, metalness: 0.05, env: 0.9 }));
  mk(yellow, k.mat('#ffd23f', { roughness: 0.35, env: 0.8 }));
  mk(dark, k.mat('#1f2124', { roughness: 0.55, env: 0.5 }));
  mk(grey, k.mat('#9aa0a4', { roughness: 0.4, metalness: 0.5, env: 0.8 }));
  group.add(...wheels)
  return group;
}

export interface CartItem {
  key: number;
  obj: THREE.Object3D;
  /** məhsulun ölçüləri (həndəsə, miqyas tətbiq olunmamış) */
  w: number;
  h: number;
  d: number;
  lying: boolean;
  /** hesablanmış hədəf vəziyyəti (səbətin yerli koordinatında) */
  pos: THREE.Vector3;
  quat: THREE.Quaternion;
}

/**
 * Səbətə düşən məhsulların yerləşdirilməsi: hər yeni məhsul səbətin dibində boş yer axtarır;
 * yer yoxdursa ən alçaq nöqtədə başqa məhsulların üstündə dayanır. Çıxarılanda qalanlar yenidən yığılır.
 */
export class CartPack {
  readonly items: CartItem[] = [];
  readonly scale = 1.0;
  private rand = rng(4242);

  private footprint(it: CartItem, yaw: number) {
    const s = this.scale;
    const w = it.w * s, ln = (it.lying ? it.h : it.d) * s, th = (it.lying ? it.d : it.h) * s;
    const c = Math.abs(Math.cos(yaw)), sn = Math.abs(Math.sin(yaw));
    return { hx: (w * c + ln * sn) / 2, hz: (w * sn + ln * c) / 2, th };
  }

  /** bütün məhsulları əlavə olunma sırası ilə yenidən yerləşdirir */
  layout() {
    const placed: { x: number; z: number; hx: number; hz: number; top: number }[] = [];
    const X = BASKET.x0 - 0.015, Z = BASKET.z0 - 0.015;
    this.items.forEach((it) => {
      const r = rng(it.key * 7919 + 13);
      const yaw = it.lying ? (r() - 0.5) * 0.5 : r() * 6.28;
      const fp = this.footprint(it, yaw);
      let best = { y: Infinity, score: Infinity, x: 0, z: 0 };
      for (let z = -Z + fp.hz; z <= Z - fp.hz + 1e-6; z += 0.035) {
        for (let x = -X + fp.hx; x <= X - fp.hx + 1e-6; x += 0.035) {
          let y = 0;
          for (const p of placed) if (Math.abs(p.x - x) < p.hx + fp.hx - 0.004 && Math.abs(p.z - z) < p.hz + fp.hz - 0.004) y = Math.max(y, p.top);
          const score = Math.abs(x) * 0.6 + (z + Z) * 0.5; // öndən (alıcıdan uzaqdan) başlayır, ortaya yaxın
          if (y < best.y - 0.002 || (Math.abs(y - best.y) <= 0.002 && score < best.score)) best = { y, score, x, z };
        }
      }
      if (!isFinite(best.y)) best = { y: 0.2, score: 0, x: 0, z: 0 };
      placed.push({ x: best.x, z: best.z, hx: fp.hx, hz: fp.hz, top: best.y + fp.th });
      it.pos.set(best.x, best.y + fp.th / 2 + 0.008, best.z);
      // yatan məhsul üzü yuxarı baxır (x oxu ətrafında −90°), sonra şaquli ox ətrafında fırlanır
      it.quat.setFromEuler(new THREE.Euler(it.lying ? -Math.PI / 2 : 0, yaw, 0, 'YXZ'));
    });
  }

  add(it: CartItem) {
    this.items.push(it);
    this.layout();
  }
  remove(key: number) {
    const i = this.items.findIndex((x) => x.key === key);
    if (i < 0) return null;
    const [it] = this.items.splice(i, 1);
    this.layout();
    return it;
  }
  get(key: number) {
    return this.items.find((x) => x.key === key);
  }
  clear() {
    this.items.length = 0;
  }
  /** kiçik təsadüfi bucaq (yalnız yerləşdirmə üçün istifadə olunmur) */
  jitter() {
    return this.rand();
  }
}
