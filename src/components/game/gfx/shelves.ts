/**
 * Rəf sistemləri: deşikli arxa panelli qondolalar, soyuducu rəflər, meyvə-tərəvəz şənbələri.
 * Statik hissələr material üzrə birləşdirilir; məhsullar nümunələrlə (instancing) çəkilir.
 */
import { loose as byWeight, plu } from '../shopping';
import * as THREE from 'three';
import { BufferGeometryUtils } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Kit } from './kit';
import { bakery } from './bakery';
import {pile, LONG} from './pile'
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
  prices: THREE.Group;
}

interface Hooks {
  onProducePhoto: (id: string, draw: (image: HTMLImageElement) => void) => void;
  info: (id: string) => { name: string; price: string };
  jitter: (spec: Spec) => { yaw: number; dx: number; tilt: number; shade: number };
}

export function buildShelves(k: Kit, faces: readonly ShelfFace[], hooks: Hooks) {
  const { S } = k;
  const items: StockItem[] = [], additions:StockItem[]=[];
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
        g.fillText(byWeight(id) ? '1 kq · Kod '+plu(id) : specOf(id).size ?? '', loose ? 118 : 26, 96, 181);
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
    const prices = new THREE.Group();
    const printed: { label: HTMLCanvasElement; geo: THREE.PlaneGeometry }[] = [];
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
    f.add(prices);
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
    const levels = low ? [0.35, 0.92] : produce ? [.84] : [0.2, 0.76, 1.32, 1.88];
    const H = produce ? 1.7 : 2.55;
    const bays = Math.max(1, Math.round(L / 1.0));
    const bayX = (i: number) => -L / 2 + (i * L) / bays;
    const sb = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, o?: Parameters<Kit['sbox']>[8]) => k.sbox(w, h, d, m, x, y, z, f, o);

    if(face.kind === 'oven'){
      bakery(k,f,(id,x,y,z)=>{
        const spec=specOf(id);
        const piece=stock(id,f,x,y,z);
        const hit=new THREE.Mesh(hitGeo,hitMat);
        hit.scale.set(spec.w+.012,spec.h+.017,spec.d+.006);
        k.add(hit,x,y+spec.h/2,z,targets);
        hits.push(hit);
        // Append new stock after the old produce overflow. Saved slot keys stay intact.
        additions.push({id,hit,...piece});
      });
      face.ids.forEach((id,i)=>{
        const tag=new THREE.Mesh(new THREE.PlaneGeometry(.57,.133),tagMat(id));
        k.add(tag,i===0?-1.783:-.135+(i-1)*1.182,.687,1.734,prices);
      });
      targets.updateMatrixWorld(true);
      k.flush();
      return {face,group:targets,placed,hits,prices};
    }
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
      const y=levels[0]
      sb(L,.63,depth-.04,M.wood,0,.44,0,{uvm:1.1})
      sb(L-.1,.12,depth-.12,M.kick,0,.065,0)
      sb(L,.055,depth,M.dark,0,y-.052,0,{rx:.11})
      sb(L,.19,.025,M.kick,0,y+.048,-depth/2)
      sb(L,.117,.028,M.kick,0,y+.002,depth/2-.015)
      for(let x=-L/2+.04;x<L/2;x+=.085)sb(.045,.05,.005,M.dark,x,y+.012,depth/2+.001,{shadow:false})
      for(let i=0;i<=face.ids.length;i++)sb(.024,.13,depth-.04,M.kick,-L/2+.05+i*(L-.1)/face.ids.length,y+.046,0,{rx:.11})
      for(const x of [-L/2+.06,L/2-.06])sb(.06,.79,depth,M.woodDark,x,.46,0)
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
    if(!produce || (face.x===-13.9&&Math.abs(face.z-8)<.5)) {
    const signWidth = Math.min(3.6, L * 0.78);
    const signKey = face.section + signWidth;
    let board = signs.get(signKey);
    if (!board) {
      board = k.textPlane(face.sign, signWidth, 0.4, '#18262a', '#ffda50', { border: 'rgba(255,255,255,.35)' });
      signs.set(signKey, board);
    }
    const signY = low ? 2.18 : produce ? 2.53 : fridge ? 2.72 : 2.77;
    k.add(board.clone(), 0, signY, depth / 2 + (fridge ? 0.165 : 0.025), f);
    if (low || produce) {
      sb(signWidth + 0.06, 0.45, 0.04, M.dark, 0, signY, depth / 2);
      for (const x of [-1, 1]) sb(0.018, 2, 0.018, M.steel, x * signWidth * 0.38, signY + 1, depth / 2);
    }

    // Hər mal ən azı bir ön sırada yerləşir. Arxadakı nüsxələr də seçilə bilir.
    }
    const rows = Math.min(face.ids.length, levels.length);
    levels.forEach((y, li) => {
      const row = li % rows;
      const ids = face.ids.slice(Math.floor(row * face.ids.length / rows), Math.floor((row + 1) * face.ids.length / rows));
      const repeats = produce ? 1 : Math.max(1, Math.floor(L / (ids.length * 1.65)));
      const span = (L - 0.1) / (ids.length * repeats);
      for (let block = 0; block < repeats; block++) {
        ids.forEach((id, i) => {
          const spec = specOf(id);
          const center = -L / 2 + 0.05 + (block * ids.length + i + 0.5) * span;
          const gap = produce ? 0.014 : 0.024;
          const count = Math.max(1, Math.floor((span - 0.025) / (spec.w + gap)));
          const layers = Math.max(1, Math.min(produce ? (id==='cucumber'||id==='pepper-carliston'?8:5) : low ? 2 : 1, Math.floor((depth - 0.08) / (spec.d + gap))));
          const tag = tagMat(id);
          const geo = new THREE.PlaneGeometry(Math.min(0.45, span - 0.02), 0.105);
          const ty = y - (produce ? .012 : .06), tz = depth / 2 + .026;
          if (['banana', 'long', 'fruit'].includes(spec.shape)) {
            // Produce cards receive individual photo updates when approached.
            k.add(new THREE.Mesh(geo, tag), center, ty, tz, prices);
          } else {
            geo.translate(center, ty, tz);
            printed.push({ label: tag.map!.image, geo });
          }
          if(produce && (LONG.has(id)||id==='broccoli'||(spec.shape==='fruit'&&spec.w<.15))){
            const before = count*layers
            const seed = Math.floor((face.x+30)*98317+(face.z+30)*13241+i*14591)
            const layout = pile(id,spec,span,depth,before,seed)
            const list=placed.get(id)??[]
            placed.set(id,list)
            layout.forEach((p,index)=>{
              const hit=new THREE.Mesh(hitGeo,hitMat)
              const h=spec.h*p.size
              const q=new THREE.Quaternion().setFromEuler(new THREE.Euler(p.roll,p.yaw,p.tilt,'YXZ'))
              const mid=new THREE.Vector3(center+p.x,y-.024-.11*p.z+p.y+h/2,p.z)
              const base=new THREE.Vector3(0,-h/2,0).applyQuaternion(q).add(mid)
              const matrix=new THREE.Matrix4().compose(base,q,new THREE.Vector3().setScalar(p.size)).premultiply(f.matrixWorld)
              hit.position.copy(mid)
              hit.scale.set(spec.w*p.size,h,spec.d*p.size)
              hit.quaternion.copy(q)
              targets.add(hit);hits.push(hit)
              const slot=list.length
              list.push({m:matrix,shade:p.shade})
              // Keep existing saved basket keys stable as we fill the trays more densely.
              const destination=index<before?items:additions
              hit.userData.index=destination.length
              destination.push({id,slot,matrix,hit})
            })
            return
          }
          for (let j = 0; j < count; j++) {
            const x = center + (j - (count - 1) / 2) * (spec.w + gap);
            for (let r = 0; r < layers; r++) {
              const z = depth / 2 - 0.045 - spec.d / 2 - r * (spec.d + gap);
              const bottom = y + (produce ? -.022 + (depth/2-z)*.11 + (id==='cucumber'?.012:0) : 0);
              const piece = stock(id, f, x + (produce? .01*Math.sin(2.73*j+3*r):0), bottom, z);
              const hit = new THREE.Mesh(hitGeo, hitMat);
              const height = Math.max(spec.h, produce ? .065 : .15);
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
    // Keep full label resolution but submit all printed prices on a face in one draw.
    if (printed.length) {
      const labels = [...new Set(printed.map((p) => p.label))];
      const w = labels[0].width, h = labels[0].height;
      const cols = Math.min(4, labels.length), rows = Math.ceil(labels.length / cols);
      const pad = 4, sx = w + 2 * pad, sy = h + 2 * pad;
      const atlas = k.canvasTex(cols * sx, rows * sy, (ctx) => {
        ctx.fillStyle = '#fffdf2';
        ctx.fillRect(0, 0, cols * sx, rows * sy);
        labels.forEach((label, index) => {
          ctx.drawImage(label, (index % cols) * sx + pad, Math.floor(index / cols) * sy + pad);
        });
      });
      for (const { label, geo } of printed) {
        const i = labels.indexOf(label);
        const uv = geo.attributes.uv;
        for (let v = 0; v < uv.count; v++) {
          const u = ((i % cols) * sx + pad + uv.getX(v) * w) / (cols * sx);
          const top = (Math.floor(i / cols) * sy + pad + (1 - uv.getY(v)) * h) / (rows * sy);
          uv.setXY(v, u, 1 - top);
        }
      }
      const batch = BufferGeometryUtils.mergeBufferGeometries(printed.map((p) => p.geo));
      for (const { geo } of printed) geo.dispose();
      prices.add(new THREE.Mesh(batch, new THREE.MeshBasicMaterial({ map: atlas, toneMapped: false })));
    }
    f.updateMatrixWorld(true);
    k.flush();
    targets.updateMatrixWorld(true);
    return { face, group: targets, placed, hits, prices };
  }
  const chunks = faces.map(buildFace);
  for(const a of additions){a.hit.userData.index=items.length;items.push(a)}
  return { items, chunks };
}
