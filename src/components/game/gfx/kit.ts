/**
 * Səhnə üçün ümumi alətlər: rəng idarəsi (sRGB → xətti), material qısayolları, canvas teksturaları
 * və statik həndəsənin birləşdirilməsi (yüzlərlə kiçik qutu bir neçə çəkilişə çevrilir).
 */
import * as THREE from 'three';
import { BufferGeometryUtils } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

type ColorLike = THREE.Color | string | number;

export const FONT = '"Manrope", system-ui, "Segoe UI", sans-serif';

export type Surface = THREE.MeshStandardMaterial;
export type MatExtra = THREE.MeshStandardMaterialParameters & { env?: number };

export interface BoxOpts {
  /** kölgə salır (standart: bəli) */
  shadow?: boolean;
  /** teksturanın təkrar ölçüsü, metrlə: UV-lər qutunun ölçüsünə uyğun uzadılır */
  uvm?: number;
  rx?: number;
  ry?: number;
  rz?: number;
}

export interface Kit {
  R: THREE.WebGLRenderer;
  S: THREE.Scene;
  env: THREE.Texture;
  lite: boolean;
  aniso: number;
  /** sRGB rəngi xətti fəzaya çevirir (çıxış sRGB olduğu üçün) */
  srgb: (c: ColorLike) => THREE.Color;
  mat: (color: string | number, extra?: MatExtra) => Surface;
  /** işıqdan təsirlənməyən material: lövhələr, lampa, parıltı */
  basic: (color: string | number, extra?: THREE.MeshBasicMaterialParameters) => THREE.MeshBasicMaterial;
  tex: (c: HTMLCanvasElement, srgb?: boolean) => THREE.CanvasTexture;
  canvasTex: (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, srgb?: boolean) => THREE.CanvasTexture;
  add: <T extends THREE.Object3D>(obj: T, x: number, y: number, z: number, parent?: THREE.Object3D) => T;
  /** adi (hərəkətli və ya tək) qutu */
  box: (w: number, h: number, d: number, m: THREE.Material | THREE.Material[], x: number, y: number, z: number, parent?: THREE.Object3D, shadow?: boolean) => THREE.Mesh;
  /** statik qutu: material üzrə birləşdirilir; valideyn matrisi dünya matrisidir (əvvəlcədən yenilənməlidir) */
  sbox: (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, parent?: THREE.Object3D, o?: BoxOpts) => void;
  /** statik ixtiyari həndəsə */
  sgeo: (g: THREE.BufferGeometry, m: THREE.Material, matrix: THREE.Matrix4, shadow?: boolean) => void;
  /** birləşdirilmiş statik həndəsəni səhnəyə qoyur */
  flush: () => void;
  textPlane: (text: string, w: number, h: number, bg: string, fg?: string, o?: { radius?: number; border?: string }) => THREE.Mesh;
  shadowDirty: () => void;
  cullStatic: (frustum: THREE.Frustum, eye: THREE.Vector3, hidden?: (eye: THREE.Vector3, box: THREE.Box3) => boolean) => void;
}

export function createKit(R: THREE.WebGLRenderer, S: THREE.Scene, env: THREE.Texture, lite: boolean): Kit {
  const aniso = Math.min(lite ? 2 : 4, R.capabilities.getMaxAnisotropy());
  const srgb = (c: ColorLike) => new THREE.Color(c).convertSRGBToLinear();

  const mat = (color: string | number, extra: MatExtra = {}) => {
    const { env: envI = 0.25, ...rest } = extra;
    return new THREE.MeshStandardMaterial({ color: srgb(color), roughness: 0.55, metalness: 0.05, envMap: env, envMapIntensity: envI, ...rest });
  };
  const basic = (color: string | number, extra: THREE.MeshBasicMaterialParameters = {}) => new THREE.MeshBasicMaterial({ color: srgb(color), ...extra });

  const tex = (c: HTMLCanvasElement, asSrgb = true) => {
    const t = new THREE.CanvasTexture(c);
    t.anisotropy = aniso;
    if (asSrgb) t.encoding = THREE.sRGBEncoding;
    return t;
  };
  const canvasTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, asSrgb = true) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    draw(c.getContext('2d') as CanvasRenderingContext2D);
    return tex(c, asSrgb);
  };

  const add = <T extends THREE.Object3D>(obj: T, x: number, y: number, z: number, parent: THREE.Object3D = S): T => {
    obj.position.set(x, y, z);
    parent.add(obj);
    return obj;
  };

  // yumrulanmış kənarlı qutu həndəsəsi (hərəkətli obyektlər üçün); sərt kəsik kənarlar real görünmür
  const box = (w: number, h: number, d: number, m: THREE.Material | THREE.Material[], x: number, y: number, z: number, parent?: THREE.Object3D, shadow = true) => {
    const q = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    q.castShadow = shadow;
    q.receiveShadow = true;
    return add(q, x, y, z, parent);
  };

  /* ---------- statik birləşdirmə ---------- */
  // Plain opaque trim, cabinets and shelving use the same physical shader. Carry
  // their finish per vertex so a batch still has the original colour and BRDF.
  const solid = mat('#ffffff', { vertexColors: true });
  solid.customProgramCacheKey = () => 'market-solid-v1';
  solid.onBeforeCompile = (shader) => {
    shader.vertexShader = 'attribute vec3 finish; varying vec3 vFinish;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vFinish = finish;');
    shader.fragmentShader = 'varying vec3 vFinish;\n' + shader.fragmentShader
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vFinish.x;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vFinish.y;')
      .replace('#include <envmap_physical_pars_fragment>',
        THREE.ShaderChunk.envmap_physical_pars_fragment.replace(/\benvMapIntensity\b/g, 'vFinish.z'));
  };
  function batchFinish(g: THREE.BufferGeometry, m: THREE.Material) {
    if (!(m instanceof THREE.MeshStandardMaterial) || m.type !== 'MeshStandardMaterial' ||
        m.map || m.envMap !== env || m.side !== THREE.FrontSide || m.transparent || m.opacity !== 1 ||
        m.emissive.getHex() !== 0 || m.roughnessMap || m.metalnessMap || m.normalMap || m.bumpMap ||
        m.alphaMap || m.alphaTest || m.polygonOffset || m.flatShading || m.vertexColors) return m;
    const count = g.attributes.position.count;
    const color = new Float32Array(count * 3), finish = new Float32Array(count * 3);
    for (let i = 0; i < count * 3; i += 3) {
      m.color.toArray(color, i);
      finish[i] = m.roughness;
      finish[i + 1] = m.metalness;
      finish[i + 2] = m.envMapIntensity;
    }
    g.setAttribute('color', new THREE.BufferAttribute(color, 3));
    g.setAttribute('finish', new THREE.BufferAttribute(finish, 3));
    return solid;
  }
  const fixed: { mesh: THREE.Mesh; bounds: THREE.Box3 }[] = [];
  function cullStatic(frustum: THREE.Frustum, eye: THREE.Vector3, hidden?: (eye: THREE.Vector3, box: THREE.Box3) => boolean) {
    for (const { mesh, bounds } of fixed) {
      // All casters participate in the one-off shadow bake, irrespective of the view.
      mesh.visible = R.shadowMap.needsUpdate || (frustum.intersectsBox(bounds) && !(bounds.max.y < 2.55 && hidden?.(eye, bounds)));
      if (mesh.visible) mesh.renderOrder = 1 + Math.floor(bounds.distanceToPoint(eye) / 3);
    }
  }
  const buckets = new Map<string, { m: THREE.Material; shadow: boolean; list: THREE.BufferGeometry[] }>();
  const bucket = (m: THREE.Material, shadow: boolean) => {
    const key = `${m.uuid}|${shadow ? 1 : 0}`;
    let b = buckets.get(key);
    if (!b) buckets.set(key, (b = { m, shadow, list: [] }));
    return b.list;
  };
  const tmpM = new THREE.Matrix4();
  const tmpE = new THREE.Euler();
  const sgeo = (g: THREE.BufferGeometry, m: THREE.Material, matrix: THREE.Matrix4, shadow = true) => {
    const c = g.index ? g.toNonIndexed() : g.clone();
    c.applyMatrix4(matrix);
    // yalnız ortaq atributlar qalır ki, birləşdirmə uyğunsuzluğa düşməsin
    for (const k of Object.keys(c.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv') c.deleteAttribute(k);
    bucket(batchFinish(c, m), shadow).push(c);
  };
  const sbox = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, parent?: THREE.Object3D, o: BoxOpts = {}) => {
    const g = new THREE.BoxGeometry(w, h, d);
    if (o.uvm) {
      const uv = g.attributes.uv as THREE.BufferAttribute;
      // BoxGeometry: 6 üz × 4 təpə; sıra px, nx, py, ny, pz, nz
      const dims: [number, number][] = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
      for (let f = 0; f < 6; f++) for (let v = 0; v < 4; v++) {
        const i = f * 4 + v;
        uv.setXY(i, (uv.getX(i) * dims[f][0]) / o.uvm, (uv.getY(i) * dims[f][1]) / o.uvm);
      }
    }
    tmpE.set(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0);
    tmpM.makeRotationFromEuler(tmpE).setPosition(x, y, z);
    if (parent) tmpM.premultiply(parent.matrixWorld);
    sgeo(g, m, tmpM.clone(), o.shadow !== false);
    g.dispose();
  };
  const flush = () => {
    buckets.forEach(({ m, shadow, list }) => {
      if (!list.length) return;
      const merged = BufferGeometryUtils.mergeBufferGeometries(list);
      list.forEach((g) => g.dispose());
      if (!merged) return;
      const mesh = new THREE.Mesh(merged, m);
      mesh.castShadow = shadow;
      mesh.receiveShadow = true;
      mesh.matrixAutoUpdate = false;
      merged.computeBoundingBox();
      fixed.push({ mesh, bounds: merged.boundingBox! });
      S.add(mesh);
    });
    buckets.clear();
  };

  const textPlane = (text: string, w: number, h: number, bg: string, fg = '#fff', o: { radius?: number; border?: string } = {}) => {
    const W = w < 1 ? 320 : 768, H = Math.round((W * h) / w);
    const map = canvasTex(W, H, (g) => {
      const grad = g.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, bg);
      grad.addColorStop(1, shade(bg, -0.18));
      g.fillStyle = grad;
      g.fillRect(0, 0, W, H);
      // üstdə yumşaq parıltı
      const gl = g.createLinearGradient(0, 0, 0, H * 0.5);
      gl.addColorStop(0, 'rgba(255,255,255,.22)');
      gl.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gl;
      g.fillRect(0, 0, W, H * 0.5);
      if (o.border) { g.strokeStyle = o.border; g.lineWidth = H * 0.05; g.strokeRect(H * 0.03, H * 0.03, W - H * 0.06, H - H * 0.06); }
      g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
      let size = H * 0.54;
      g.font = `800 ${size}px ${FONT}`;
      while (g.measureText(text).width > W * 0.92) g.font = `800 ${(size -= 4)}px ${FONT}`;
      g.shadowColor = 'rgba(0,0,0,.28)'; g.shadowBlur = H * 0.04; g.shadowOffsetY = H * 0.02;
      g.fillText(text, W / 2, H / 2 + 4);
    });
    return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, toneMapped: false }));
  };

  const shadowDirty = () => { R.shadowMap.needsUpdate = true; };

  return { R, S, env, lite, aniso, srgb, mat, basic, tex, canvasTex, add, box, sbox, sgeo, flush, textPlane, shadowDirty, cullStatic };
}

/** "#rrggbb" rəngini açır (+) və ya tündləşdirir (−): amount −1..1 */
export function shade(hex: string, amount: number): string {
  const n = parseInt(hex.replace('#', '').slice(0, 6), 16);
  const ch = (v: number) => Math.max(0, Math.min(255, Math.round(amount < 0 ? v * (1 + amount) : v + (255 - v) * amount)));
  const r = ch((n >> 16) & 255), g = ch((n >> 8) & 255), b = ch(n & 255);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

/** sabit toxumlu təsadüfi ədəd generatoru: hər açılışda eyni düzülüş */
export function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
