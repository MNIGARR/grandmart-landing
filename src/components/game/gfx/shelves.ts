/**
 * Rəf sistemləri: deşikli arxa panelli qondolalar, soyuducu rəflər, meyvə-tərəvəz şənbələri.
 * Statik hissələr material üzrə birləşdirilir; məhsullar nümunələrlə (instancing) çəkilir.
 */
import * as THREE from 'three';
import type { Kit } from './kit';
import { pegboard, woodSlats } from './textures';
import { specOf, type Spec } from './products';
import type { ShelfFace } from '@/data/game';

export interface StockItem { id: string; slot: number; matrix: THREE.Matrix4; hit: THREE.Mesh }
export interface Placed { m: THREE.Matrix4; shade: number }
export interface ShelfChunk {
  face: ShelfFace;
  group: THREE.Group;
  hits: THREE.Mesh[];
  placed: Map<string, Placed[]>;
}

interface Hooks {
  onProducePhoto: (id: string, draw: (image: HTMLImageElement) => void) => void;
  info: (id: string) => { name: string; price: string };
  jitter: (spec: Spec) => { yaw: number; dx: number; tilt: number; shade: number };
}

export function buildShelves(k: Kit, faces: readonly ShelfFace[], hooks: Hooks) {
  const { S } = k;
  const items: StockItem[] = [];
  const hitGeo = new THREE.BoxGeometry(1, 1, 1);
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });

  /* ---------- materiallar ---------- */
  const peg = pegboard(k);
  peg.anisotropy = k.aniso;
  const wood = woodSlats(k);
  const woodDark = woodSlats(k, '#8a5d33', 5);
  const M = {
    board: k.mat('#e9ecec', { roughness: 0.36, metalness: 0.3, env: 0.7 }),
    steel: k.mat('#aeb4b6', { metalness: 0.85, roughness: 0.34, env: 0.9 }),
    dark: k.mat('#34373d', { metalness: 0.4, roughness: 0.5, env: 0.5 }),
    header: k.mat('#dfe2e5', { roughness: 0.4, metalness: 0.25, env: 0.7 }),
    core: k.mat('#c3c8cc', { metalness: 0.3, roughness: 0.5, env: 0.5 }),
    post: k.mat('#5b6068', { metalness: 0.5, roughness: 0.45, env: 0.6 }),
    back: k.mat('#ffffff', { map: peg, roughness: 0.6, metalness: 0.3, env: 0.35 }),
    kick: k.mat('#25272b', { roughness: 0.5, metalness: 0.3 }),
    red: k.mat('#d71920', { roughness: 0.38, env: 0.5 }),
    gold: k.mat('#ffd23f', { metalness: 0.4, roughness: 0.32, env: 0.8 }),
    rail: k.mat('#f4f5f3', { roughness: 0.3, env: 0.6 }),
    wood: k.mat('#ffffff', { map: wood, roughness: 0.82, env: 0.1 }),
    woodDark: k.mat('#ffffff', { map: woodDark, roughness: 0.85, env: 0.1 }),
    chillerBack: k.mat('#dbe9ef', { roughness: 0.35, metalness: 0.2, env: 0.6 }),
    chillerBody: k.mat('#eef2f3', { roughness: 0.3, metalness: 0.45, env: 0.8 }),
    led: k.basic('#eafaff', { toneMapped: false }),
    ledWarm: k.basic('#fff1cf', { toneMapped: false }),
    green: k.mat('#2f6b3a', { roughness: 0.8 })
  };

  /* ---------- qiymət etiketi (məhsul üzrə bir tekstura) ---------- */
  const signs = new Map<string, THREE.Mesh>();
  const tags = new Map<string, THREE.MeshBasicMaterial>();
  const tagMat = (id: string) => {
    let m = tags.get(id);
    if (!m) {
      const info = hooks.info(id);
      const loose = ['banana', 'long', 'fruit'].includes(specOf(id).shape);
      const map = k.canvasTex(k.lite ? 128 : 256, k.lite ? 32 : 64, (g) => {
        g.scale(k.lite ? 0.25 : 0.5, k.lite ? 0.25 : 0.5);
        g.fillStyle = '#fffdf2'; g.fillRect(0, 0, 512, 128);
        g.fillStyle = '#ffd23f'; g.fillRect(0, 0, 512, 12);
        g.fillStyle = '#d71920'; g.fillRect(0, 12, 8, 116);
        g.fillStyle = '#221716'; g.textBaseline = 'middle'; g.textAlign = 'left';
        g.font = '700 30px "Manrope", system-ui, sans-serif';
        const name = info.name.length > 30 ? `${info.name.slice(0, 29)}…` : info.name;
        g.fillText(name, loose ? 118 : 26, 52, loose ? 186 : 275);
        g.font = '600 20px "Manrope", system-ui, sans-serif'; g.fillStyle = '#6f6561';
        g.fillText(specOf(id).size ?? '', loose ? 118 : 26, 96);
        g.fillStyle = '#d71920'; g.textAlign = 'right'; g.font = '800 54px "Manrope", system-ui, sans-serif';
        g.fillText(info.price, 496, 74, 190);
      });
      if (loose) hooks.onProducePhoto(id, image => {
        const ctx = (map.image as HTMLCanvasElement).getContext('2d')!;
        ctx.drawImage(image, 16, 20, 96, 96);
        map.needsUpdate = true;
      });
      m = new THREE.MeshBasicMaterial({ map, toneMapped: false });
      tags.set(id, m);
    }
    return m;
  };

  function buildFace(face: ShelfFace) {
    const hits: THREE.Mesh[] = [];
    const placed = new Map<string, Placed[]>();
    const stock = (key: string, f: THREE.Object3D, x: number, y: number, z: number) => {
      const spec = specOf(key);
      const j = hooks.jitter(spec);
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(spec.shape === 'fruit' ? j.tilt : 0, j.yaw, spec.shape === 'fruit' ? j.tilt * 0.6 : j.tilt * 0.4, 'YXZ'));
      const world = new THREE.Matrix4().compose(new THREE.Vector3(x + j.dx, y, z), q, new THREE.Vector3(1, 1, 1)).premultiply(f.matrixWorld);
      const list = placed.get(key) ?? [];
      list.push({ m: world, shade: j.shade });
      placed.set(key, list);
      return { slot: list.length - 1, matrix: world };
    };
    const f = new THREE.Group();
    f.position.set(face.x, 0, face.z);
    f.rotation.y = face.facing === '+x' ? Math.PI / 2 : face.facing === '-x' ? -Math.PI / 2 : face.facing === '-z' ? Math.PI : 0;
    S.add(f);
    f.updateMatrixWorld(true);
    // Seçim qutuları yalnız raycaster üçündür. Matrislərini bir dəfə hesablayırıq.
    const targets = new THREE.Group();
    targets.matrix.copy(f.matrixWorld);
    targets.matrixAutoUpdate = false;
    const L = face.length - 0.06;
    const depth = face.depth - 0.06;
    const low = face.kind === 'freezer' || face.kind === 'promo';
    const produce = face.kind === 'produce';
    const fridge = face.kind === 'fridge';
    const levels = low ? [0.35, 0.92] : produce ? [0.55, 1.15] : [0.2, 0.76, 1.32, 1.88];
    const H = produce ? 1.7 : 2.55;
    const bays = Math.max(1, Math.round(L / 1.0));
    const bayX = (i: number) => -L / 2 + (i * L) / bays;
    const sb = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, o?: Parameters<Kit['sbox']>[8]) => k.sbox(w, h, d, m, x, y, z, f, o);

    /* karkas */
    if (low) {
      const cold = face.kind === 'freezer';
      const body = cold ? M.chillerBody : M.wood;
      sb(L, 0.32, depth, body, 0, 0.16, 0);
      sb(L, 1.12, 0.03, body, 0, 0.56, -depth / 2);
      for (const y of levels) {
        sb(L, 0.04, depth, body, 0, y - 0.02, 0);
        sb(L, 0.1, 0.02, cold ? M.steel : M.red, 0, y - 0.07, depth / 2 - 0.01);
        sb(L, 0.02, 0.02, cold ? M.led : M.gold, 0, y - 0.01, depth / 2 - 0.01);
      }
    } else if (produce) {
      sb(L, 1.7, 0.05, M.green, 0, 0.85, -depth / 2);
      sb(L, levels[0] - 0.04, depth, M.woodDark, 0, (levels[0] - 0.04) / 2, 0, { uvm: 1.2 });
      sb(L, 0.07, 0.05, M.dark, 0, 1.7, -depth / 2 + 0.02);
      levels.forEach((y) => {
        sb(L, 0.04, depth, M.wood, 0, y - 0.02, 0, { uvm: 1.2 });
        // aşağı mailli ön taxta + yan çərçivə
        sb(L, 0.14, 0.035, M.wood, 0, y + 0.07, depth / 2 - 0.0175, { uvm: 1.2 });
        sb(L, 0.1, 0.03, M.woodDark, 0, y + 0.05, -depth / 2 + 0.04, { uvm: 1.2 });
      });
      for (let i = 0; i <= bays; i += 1) sb(0.05, H, 0.05, M.woodDark, bayX(i), H / 2, depth / 2 - 0.03, { uvm: 0.5 });
      sb(0.05, H, depth, M.woodDark, -L / 2, H / 2, 0, { uvm: 0.5 });
      sb(0.05, H, depth, M.woodDark, L / 2, H / 2, 0, { uvm: 0.5 });
    } else if (fridge) {
      sb(L, H, 0.05, M.chillerBack, 0, H / 2 + 0.05, -depth / 2);
      sb(L, 0.2, depth, M.kick, 0, 0.1, 0);
      // üst örtük və hava pərdəsi
      sb(L, 0.34, depth + 0.2, M.chillerBody, 0, 2.7, 0.06);
      sb(L, 0.07, depth + 0.21, M.red, 0, 2.55, 0.06);
      sb(L, 0.03, 0.05, M.led, 0, 2.52, depth / 2 + 0.05, { shadow: false });
      levels.forEach((y, i) => {
        sb(L, 0.025, depth, M.steel, 0, y - 0.0125, 0);
        sb(L, 0.05, 0.02, M.rail, 0, y - 0.05, depth / 2 + 0.01);
        // soyuducu rəfin altında soyuq LED zolağı
        if (i > 0) sb(L - 0.1, 0.012, 0.03, M.led, 0, y - 0.035, depth / 2 - 0.05, { shadow: false });
      });
      for (let i = 0; i <= Math.round(L / 1.6); i++) sb(0.05, 2.55, 0.06, M.steel, -L / 2 + (i * L) / Math.round(L / 1.6), H / 2, depth / 2 + 0.02);
    } else {
      sb(L, 2.15, 0.03, M.back, 0, 0.12 + 1.075, -depth / 2 + 0.015, { uvm: 0.4 });
      sb(L, 0.12, depth - 0.05, M.kick, 0, 0.06, -0.02);
      for (let i = 0; i <= bays; i++) sb(0.05, 2.15, 0.045, M.post, bayX(i), 0.12 + 1.075, -depth / 2 + 0.05);
      levels.forEach((y, i) => {
        sb(L, 0.03, depth - 0.03, M.board, 0, y - 0.015, -0.015);
        // öndə qiymət relsi: ağ plastik kanal + nazik qırmızı xətt
        sb(L, 0.05, 0.015, M.rail, 0, y - 0.045, depth / 2 - 0.007);
        sb(L, 0.012, 0.016, M.red, 0, y + 0.004, depth / 2 - 0.006, { shadow: false });
        for (let b = 0; b <= bays; b++) sb(0.022, 0.045, depth - 0.1, M.steel, bayX(b), y - 0.05, -0.02);
        if (i === levels.length - 1) sb(L, 0.04, depth, M.dark, 0, y + 0.56, 0);
      });
      // qondolanın içi: iki üz arasındakı boşluq tünd gövdə ilə dolur
      sb(L, 2.25, 0.03, M.core, 0, 1.245, -depth / 2 - 0.015);
      // yan lövhələr (qondolanın uc hissəsi)
      sb(0.04, 2.25, depth, M.core, -L / 2 - 0.01, 1.125 + 0.12, 0);
      sb(0.04, 2.25, depth, M.core, L / 2 + 0.01, 1.125 + 0.12, 0);
      // başlıq: tünd çərçivə + işıqlı zolaq
      sb(L, 0.46, depth + 0.04, M.header, 0, 2.77, 0);
      sb(L, 0.025, depth + 0.045, M.red, 0, 3.015, 0);
      sb(L - 0.1, 0.014, 0.02, M.ledWarm, 0, 2.52, depth / 2 + 0.01, { shadow: false });
    }
    const signWidth = Math.min(3.6, L * 0.78);
    const signKey = face.section + signWidth;
    let board = signs.get(signKey);
    if (!board) {
      board = k.textPlane(face.sign, signWidth, 0.4, face.color, '#fff', { border: 'rgba(255,255,255,.35)' });
      signs.set(signKey, board);
    }
    const signY = low ? 2.18 : produce ? 2.1 : fridge ? 2.72 : 2.77;
    k.add(board.clone(), 0, signY, depth / 2 + (fridge ? 0.165 : 0.025), f);
    if (low || produce) {
      sb(signWidth + 0.06, 0.45, 0.04, M.dark, 0, signY, depth / 2);
      for (const x of [-1, 1]) sb(0.018, 2, 0.018, M.steel, x * signWidth * 0.38, signY + 1, depth / 2);
    }

    // Hər mal ən azı bir ön sırada yerləşir. Arxadakı nüsxələr də seçilə bilir.
    const rows = Math.min(face.ids.length, levels.length);
    levels.forEach((y, li) => {
      const row = li % rows;
      const ids = face.ids.slice(Math.floor(row * face.ids.length / rows), Math.floor((row + 1) * face.ids.length / rows));
      const repeats = Math.max(1, Math.floor(L / (ids.length * 1.65)));
      const span = (L - 0.1) / (ids.length * repeats);
      for (let block = 0; block < repeats; block++) {
        ids.forEach((id, i) => {
          const spec = specOf(id);
          const center = -L / 2 + 0.05 + (block * ids.length + i + 0.5) * span;
          const gap = produce ? 0.014 : 0.024;
          const count = Math.max(1, Math.floor((span - 0.025) / (spec.w + gap)));
          const layers = Math.max(1, Math.min(k.lite ? 1 : produce || low ? 3 : 2, Math.floor((depth - 0.08) / (spec.d + gap))));
          const tag = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(0.45, span - 0.02), 0.105), tagMat(id));
          k.add(tag, center, y - 0.06, depth / 2 + 0.026, f);
          for (let j = 0; j < count; j++) {
            const x = center + (j - (count - 1) / 2) * (spec.w + gap);
            for (let r = 0; r < layers; r++) {
              const z = depth / 2 - 0.045 - spec.d / 2 - r * (spec.d + gap);
              const bottom = y + (produce ? 0.06 + r * 0.025 : 0);
              const piece = stock(id, f, x, bottom, z);
              const hit = new THREE.Mesh(hitGeo, hitMat);
              const height = Math.max(spec.h, 0.15);
              hit.scale.set(spec.w + gap * 0.8, height, spec.d + gap * 0.8);
              k.add(hit, x, bottom + height / 2, z, targets);
              hit.userData.index = items.length;
              hits.push(hit);
              items.push({ id, ...piece, hit });
            }
          }
        });
      }
    });
    f.updateMatrixWorld(true);
    k.flush();
    targets.updateMatrixWorld(true);
    return { face, group: targets, placed, hits };
  }
  const chunks = faces.map(buildFace);
  return { items, chunks };
}
