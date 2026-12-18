/** Bəzək: işıqlı posterlər, aksiya paletləri, yolka, arabalar, səbətlər, asma lövhələr, tavan detalları. */
import * as THREE from 'three';
import { rng, type Kit } from './kit';
import { buildCart } from './cart';
import { SHELF_FACES } from '@/data/game';
import { INNER, LAMP_X } from './layout';

export interface Decor { update: (dt: number, t: number) => void }

export function buildDecor(k: Kit): Decor {
  const { S } = k;
  const rand = rng(8);
  const steel = k.mat('#b9c0c3', { metalness: 0.9, roughness: 0.28, env: 1 });
  const dark = k.mat('#2b2d31', { roughness: 0.5, metalness: 0.3, env: 0.5 });
  const red = k.mat('#d71920', { roughness: 0.4, env: 0.5 });
  const gold = k.mat('#ffd23f', { metalness: 0.45, roughness: 0.3, env: 0.8 });
  const white = k.mat('#f4f4f2', { roughness: 0.4, env: 0.5 });
  const woodM = k.mat('#b07d4a', { roughness: 0.85, env: 0.1 });
  const woodD = k.mat('#8a5d33', { roughness: 0.9, env: 0.1 });

  /* ---------- işıqlı posterlər ---------- */
  const poster = (src: string, w: number, x: number, y: number, z: number, ry: number) => {
    const h = w * (1184 / 2200);
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = ry;
    S.add(g);
    g.updateMatrixWorld(true);
    k.sbox(w + 0.18, h + 0.18, 0.1, dark, 0, 0, 0.02, g, { shadow: false });
    k.sbox(w + 0.08, h + 0.08, 0.02, steel, 0, 0, 0.075, g, { shadow: false });
    const map = new THREE.TextureLoader().load(src);
    map.encoding = THREE.sRGBEncoding;
    map.anisotropy = k.aniso;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, toneMapped: false }));
    m.position.z = 0.087;
    g.add(m);
    // lightbox: arxadan sızan yumşaq işıq
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(w + 0.9, h + 0.9), new THREE.MeshBasicMaterial({ color: k.srgb('#fff2cf'), transparent: true, opacity: 0.06, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    halo.position.z = 0.04;
    g.add(halo);
  };
  poster('/banners/mega-endirim.webp', 4.4, 10.88, 2.15, 0, -Math.PI / 2);
  poster('/banners/mega-baba.webp', 4.4, 10.88, 2.15, -7, -Math.PI / 2);
  poster('/banners/mega-baba.webp', 4, -6.4, 1.9, 11.88, Math.PI);
  poster('/banners/mega-endirim.webp', 4, 5, 1.9, 11.88, Math.PI);

  /* ---------- aksiya paletləri ---------- */
  const boxColors = ['#d71920', '#ffd23f', '#1c7c3b', '#0e7490'].map((c) => k.mat(c, { roughness: 0.45, env: 0.4 }));
  const labelM = k.mat('#ffffff', { roughness: 0.6 });
  [-5, 0, 5].forEach((x, n) => {
    const g = new THREE.Group();
    g.position.set(x, 0, 4.36);
    S.add(g);
    g.updateMatrixWorld(true);
    const sb = (w: number, h: number, d: number, m: THREE.Material, px: number, py: number, pz: number, o?: Parameters<Kit['sbox']>[8]) => k.sbox(w, h, d, m, px, py, pz, g, o);
    // palet
    for (let i = 0; i < 3; i++) sb(1.5, 0.025, 0.12, woodM, 0, 0.14, -0.2 + i * 0.2);
    for (let i = 0; i < 3; i++) sb(0.14, 0.1, 0.55, woodD, -0.6 + i * 0.6, 0.075, 0);
    sb(1.5, 0.02, 0.55, woodD, 0, 0.03, 0);
    [4, 3, 2].forEach((count, row) => {
      for (let i = 0; i < count; i++) {
        const px = (i - (count - 1) / 2) * 0.34;
        sb(0.3, 0.3, 0.3, boxColors[(n + row + i) % boxColors.length], px, 0.31 + row * 0.31, 0, { ry: (rand() - 0.5) * 0.08 });
        sb(0.18, 0.1, 0.006, labelM, px, 0.31 + row * 0.31, 0.153, { shadow: false });
      }
    });
    const board = k.textPlane(['ENDİRİM −50%', 'HƏFTƏNİN TƏKLİFİ', 'YENİ İL SOVQATI'][n], 1.5, 0.36, '#d71920', '#ffe27a', { border: 'rgba(255,255,255,.4)' });
    k.add(board, 0, 1.62, -0.25, g);
    sb(1.56, 0.42, 0.04, dark, 0, 1.62, -0.28, { shadow: false });
    [-0.7, 0.7].forEach((px) => sb(0.02, 0.9, 0.02, steel, px, 1.2, -0.28, { shadow: false }));
  });

  /* ---------- Yeni il yolkası ---------- */
  const tree = new THREE.Group();
  tree.position.set(-8.2, 0, 5.8);
  S.add(tree);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 0.55, 10), k.mat('#6b4423', { roughness: 0.9 }));
  trunk.position.y = 0.27; trunk.castShadow = true;
  tree.add(trunk);
  const needles = k.mat('#1b6b3c', { roughness: 0.85, env: 0.2 });
  const needlesHi = k.mat('#2a8a4c', { roughness: 0.85, env: 0.2 });
  const tiers: [number, number, number][] = [[1.0, 0.85, 0.95], [0.84, 0.8, 1.45], [0.68, 0.75, 1.92], [0.52, 0.7, 2.36], [0.34, 0.6, 2.75]];
  tiers.forEach(([r, h, y], i) => {
    // dallı görünüş: konusun alt kənarı dişli, üst qatlar bir az sürüşmüş
    const geo = new THREE.ConeGeometry(r, h, 18, 3, true);
    const p = geo.attributes.position as THREE.BufferAttribute;
    for (let v = 0; v < p.count; v++) {
      const ang = Math.atan2(p.getZ(v), p.getX(v));
      const t = (p.getY(v) + h / 2) / h; // 0 alt, 1 üst
      const sc = 1 + Math.sin(ang * 9 + i) * 0.07 * (1 - t);
      p.setXYZ(v, p.getX(v) * sc, p.getY(v) - Math.sin(ang * 9 + i) * 0.04 * (1 - t), p.getZ(v) * sc);
    }
    geo.computeVertexNormals();
    const cone = new THREE.Mesh(geo, i % 2 ? needlesHi : needles);
    cone.material.side = THREE.DoubleSide;
    cone.castShadow = true;
    cone.position.y = y;
    tree.add(cone);
  });
  // işıq zəncirləri: spiral boyu kiçik lampalar, qruplar növbə ilə yanıb-sönür
  const bulbCols = ['#ff4a4a', '#ffd23f', '#5cc8ff', '#ffffff'];
  const bulbMats = bulbCols.map((c) => k.basic(c, { toneMapped: false }));
  const bulbGeo = new THREE.SphereGeometry(0.035, 8, 6);
  const bulbSet: THREE.InstancedMesh[] = bulbCols.map((_, ci) => new THREE.InstancedMesh(bulbGeo, bulbMats[ci], 28));
  const mtx = new THREE.Matrix4();
  const cnt = [0, 0, 0, 0];
  for (let i = 0; i < 112; i++) {
    const t = i / 112;
    const ang = t * Math.PI * 2 * 7;
    const y = 0.95 + t * 1.85;
    const rr = (1.0 - t * 0.9) * 0.93;
    const ci = i % 4;
    mtx.makeTranslation(Math.cos(ang) * rr, y, Math.sin(ang) * rr);
    bulbSet[ci].setMatrixAt(cnt[ci]++, mtx);
  }
  bulbSet.forEach((b) => { b.frustumCulled = false; tree.add(b); });
  // metal bəzək kürələri
  const ornGeo = new THREE.SphereGeometry(0.06, 14, 10);
  ['#d71920', '#ffd23f', '#c9d0d8', '#d71920', '#ffd23f'].forEach((c, i) => {
    for (let j = 0; j < 5; j++) {
      const m = new THREE.Mesh(ornGeo, k.mat(c, { metalness: 0.85, roughness: 0.15, env: 1.4 }));
      const ang = (j / 5) * Math.PI * 2 + i * 0.7, y = 1.1 + i * 0.36 + j * 0.03, rr = (tiers[Math.min(i, 4)][0] - (y - tiers[Math.min(i, 4)][2] + tiers[Math.min(i, 4)][1] / 2) * 0.5) * 0.8;
      m.position.set(Math.cos(ang) * Math.max(0.2, rr), y, Math.sin(ang) * Math.max(0.2, rr));
      tree.add(m);
    }
  });
  const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.17), k.basic('#ffd23f', { toneMapped: false }));
  star.position.y = 3.12;
  tree.add(star);
  const starGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: k.canvasTex(64, 64, (c) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,225,120,1)'); g.addColorStop(1, 'rgba(255,225,120,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); }, false), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.7, toneMapped: false }));
  starGlow.scale.setScalar(0.9);
  starGlow.position.y = 3.12;
  tree.add(starGlow);
  // hədiyyələr
  ([[0.8, 0.6, 0.36, '#d71920'], [-0.75, 0.62, 0.3, '#1c7c3b'], [0.12, 0.95, 0.26, '#0e7490'], [-0.4, -0.85, 0.32, '#ffd23f']] as const).forEach(([x, z, s, c], i) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(s, s, s), k.mat(c, { roughness: 0.35, env: 0.6 }));
    b.position.set(x, s / 2, z); b.rotation.y = i; b.castShadow = true; tree.add(b);
    const rb1 = new THREE.Mesh(new THREE.BoxGeometry(s * 1.02, s * 1.02, s * 0.14), white); rb1.position.copy(b.position); rb1.rotation.y = i; tree.add(rb1);
    const rb2 = new THREE.Mesh(new THREE.BoxGeometry(s * 0.14, s * 1.02, s * 1.02), white); rb2.position.copy(b.position); rb2.rotation.y = i; tree.add(rb2);
  });

  /* ---------- alış-veriş arabaları ---------- */
  [7.2, 8.0].forEach((z, i) => {
    const c = buildCart(k);
    c.position.set(-8.7, 0.3, z);
    c.rotation.y = Math.PI / 2 + (i ? 0.05 : 0);
    c.scale.setScalar(1.15);
    S.add(c);
  });
  // araba parkı: yerdə qırmızı zolaq
  const lane = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 2.0), new THREE.MeshBasicMaterial({ color: k.srgb('#d71920'), transparent: true, opacity: 0.18, depthWrite: false, toneMapped: false }));
  lane.rotation.x = -Math.PI / 2; lane.position.set(-8.7, 0.007, 7.6);
  S.add(lane);

  // alış-veriş səbətləri (qırmızı, üst-üstə)
  const basketM = k.mat('#d71920', { roughness: 0.35, env: 0.6 });
  basketM.side = THREE.DoubleSide;
  for (let i = 0; i < 4; i++) {
    const g = new THREE.CylinderGeometry(0.3, 0.22, 0.24, 4, 1, true);
    g.rotateY(Math.PI / 4);
    g.scale(1.3, 1, 1.0);
    const b = new THREE.Mesh(g, basketM);
    b.position.set(-8.55, 0.14 + i * 0.1, 9.6);
    b.castShadow = true; b.receiveShadow = true;
    S.add(b);
    const bot = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.012, 0.28), basketM);
    bot.position.set(-8.55, 0.03 + i * 0.1, 9.6);
    S.add(bot);
  }
  const hb = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.012, 6, 16, Math.PI), steel);
  hb.position.set(-8.55, 0.5, 9.6);
  S.add(hb);

  /* ---------- asma kateqoriya lövhələri ---------- */
  [-5, 0, 5].forEach((gx) => {
    const text = SHELF_FACES.filter((f) => f.kind === 'shelf' && Math.abs(f.x - gx) < 1).sort((a, b) => a.x - b.x).map((f) => f.sign).join('  ·  ');
    ([[4.55, 0], [-8.6, Math.PI]] as const).forEach(([z, ry]) => {
      const g = new THREE.Group();
      g.position.set(gx, 3.25, z);
      g.rotation.y = ry;
      S.add(g);
      g.updateMatrixWorld(true);
      k.sbox(2.56, 0.64, 0.08, dark, 0, 0, 0, g, { shadow: false });
      k.sbox(2.56, 0.04, 0.09, gold, 0, -0.34, 0, g, { shadow: false });
      k.sbox(2.56, 0.04, 0.09, red, 0, 0.34, 0, g, { shadow: false });
      const a = k.textPlane(text, 2.4, 0.5, '#d71920', '#fff', { border: 'rgba(255,255,255,.3)' });
      a.position.set(0, 0, 0.043);
      g.add(a);
      const b = k.textPlane(text, 2.4, 0.5, '#d71920', '#fff', { border: 'rgba(255,255,255,.3)' });
      b.position.set(0, 0, -0.043);
      b.rotation.y = Math.PI;
      g.add(b);
      [-1, 1].forEach((s) => k.sbox(0.012, 0.9, 0.012, steel, s * 1.1, 0.75, 0, g, { shadow: false }));
    });
  });

  /* ---------- tavan detalları ---------- */
  const H = INNER.h;
  const ceilG = new THREE.Group();
  S.add(ceilG);
  const vent = k.mat('#c9ccc9', { roughness: 0.5, metalness: 0.3 });
  const ventDark = k.mat('#6d7270', { roughness: 0.6 });
  [-7, -1.4, 3.8, 7.4].forEach((x, i) => [-10.2, -4, 2, 8.4].forEach((z, j) => {
    if ((i + j) % 2) return;
    const px = x + (LAMP_X.includes(x) ? 0.6 : 0);
    k.sbox(0.62, 0.025, 0.62, vent, px, H - 0.012, z, undefined, { shadow: false });
    for (let s = -2; s <= 2; s++) k.sbox(0.5, 0.012, 0.018, ventDark, px, H - 0.03, z + s * 0.1, undefined, { shadow: false });
  }));
  // təhlükəsizlik kameraları (qübbə)
  [[-10, -13], [10, -13], [10, 11], [-10, 11]].forEach(([x, z]) => {
    const d = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), k.mat('#15171a', { roughness: 0.1, metalness: 0.6, env: 1.2 }));
    d.rotation.x = Math.PI;
    d.position.set(x, H - 0.06, z);
    S.add(d);
    k.sbox(0.22, 0.04, 0.22, dark, x, H - 0.02, z, undefined, { shadow: false });
  });
  // yanğından mühafizə: yanğınsöndürən və yaşıl çıxış lövhəsi
  const ext = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.42, 14), k.mat('#d71920', { roughness: 0.3, metalness: 0.3, env: 0.9 }));
  ext.position.set(9.5, 0.75, -13.8);
  S.add(ext);
  const extTop = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.08, 10), dark);
  extTop.position.set(9.5, 1.0, -13.8);
  S.add(extTop);
  const exit = k.textPlane('ÇIXIŞ', 0.8, 0.22, '#168a3d', '#fff');
  exit.position.set(9.6, 3.1, -13.84);
  S.add(exit);

  const tw = [0, 1, 2, 3].map((i) => i);
  return {
    update(_dt, t) {
      tw.forEach((i) => {
        const v = 0.45 + 0.55 * Math.max(0, Math.sin(t * 2.2 + i * 1.57));
        bulbMats[i].color.copy(k.srgb(bulbCols[i])).multiplyScalar(0.35 + v * 0.9);
      });
      star.rotation.y = t * 0.8;
      (starGlow.material as THREE.SpriteMaterial).opacity = 0.5 + Math.sin(t * 2) * 0.2;
      void ceilG;
    }
  };
}
