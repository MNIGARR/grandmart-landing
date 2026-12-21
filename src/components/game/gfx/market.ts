import * as THREE from 'three';
import { BufferGeometryUtils } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { isBake, PRODUCT_BY_ID } from '@/data/market';
import { azn, kg, grams, price, plu, large, loose, type Line, type Ticket } from '../shopping';
import { SCALES, ROLLS } from './layout';
import { FONT, type Kit } from './kit';
import type { Cashier } from './characters';
import { inBag } from './pile';
import { specOf } from './products';
import { softGlow } from './textures';

export function fixtures(k: Kit, clerk: Cashier) {
  const steel = k.mat('#c6c8c6', { roughness: 0.28, metalness: 0.77, env: 0.93 }),
    dark = k.mat('#252e32'),
    wood = k.mat('#ae794d'),
    black = k.mat('#181d22'),
    paper = k.mat('#f3f3e7'),
    gold = k.mat('#f3bb39');
  const rolls = ROLLS.map((z) => {
    const g = k.add(new THREE.Group(), -11.06, 0, z);
    k.box(0.045, 1.23, 0.04, steel, 0, 0.615, 0, g);
    k.box(0.066, 0.056, 0.39, steel, 0.035, 1.22, 0, g);
    const tube = k.add(new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.082, 0.298, 20), paper), 0.045, 1.22, 0, g);
    tube.rotation.x = Math.PI / 2;
    const tail = k.box(0.006, 0.178, 0.27, paper, 0.127, 1.134, 0, g);
    k.box(0.009, 0.018, 0.276, dark, 0.129, 1.043, 0, g);
    const sign = k.textPlane('TORBA', 0.39, 0.126, '#1c3933', '#ffdc65');
    k.add(sign, 0, 1.49, 0, g);
    sign.rotation.y = Math.PI / 2;
    k.box(0.024, 0.32, 0.016, steel, 0, 1.34, 0, g);
    return { tube, tail };
  });
  const scales = SCALES.map((x, i) => {
    const root = k.add(new THREE.Group(), x, 0, 12.9);
    root.rotation.y = Math.PI;
    const width = i ? 0.9 : 2;
    k.box(width - 0.05, 0.84, 0.75, dark, 0, 0.42, 0, root);
    k.box(width, 0.055, 0.82, steel, 0, 0.874, 0, root);
    for (let j = 0; j < Math.floor(width / 0.07); j++)
      k.sbox(0.058, 0.66, 0.025, wood, x - width * 0.5 + 0.055 + j * 0.07, 0.44, 12.515);
    k.box(width - 0.04, 0.052, 0.038, gold, 0, 0.785, 0.388, root);
    k.box(0.56, 0.071, 0.51, black, 0, 0.934, 0.063, root);
    k.box(0.51, 0.022, 0.47, steel, 0, 0.983, 0.081, root);
    k.box(0.05, 0.54, 0.046, steel, 0, 1.181, -0.21, root);
    const frame = k.add(new THREE.Group(), 0, 1.43, -0.193, root);
    frame.rotation.x = -0.19;
    k.box(0.527, 0.325, 0.057, black, 0, 0, 0, frame);
    const map = k.canvasTex(512, 288, () => {});
    // Skip rebuilding the mip chain on every change to the scale readout.
    map.generateMipmaps = false;
    map.minFilter = THREE.LinearFilter;
    const ctx = (map.image as HTMLCanvasElement).getContext('2d')!;
    const display = k.add(
      new THREE.Mesh(new THREE.PlaneGeometry(0.496, 0.279), k.basic('#ffffff', { map, toneMapped: false })),
      0,
      0,
      0.031,
      frame,
    );
    display.name = 'scale-screen';
    k.box(0.172, 0.185, 0.267, dark, 0.342, 1.008, 0.047, root);
    k.box(0.151, 0.014, 0.009, black, 0.342, 1.032, 0.184, root);
    const slip = k.box(0.105, 0.003, 0.113, paper, 0.342, 1.028, 0.238, root);
    const ink = k.canvasTex(128, 128, (g) => {
      g.fillStyle = '#fffef4';
      g.fillRect(0, 0, 128, 128);
      g.fillStyle = '#242522';
      g.font = 'bold 16px ' + FONT;
      g.fillText('MEGASTORE', 7, 25, 114);
      for (let n = 0; n < 32; n++) g.fillRect(8 + n * 3.5, 58, (n % 3) + 0.5, 51);
    });
    const printed = k.add(
      new THREE.Mesh(new THREE.PlaneGeometry(0.098, 0.107), k.basic('#fff', { map: ink })),
      0,
      0.002,
      0,
      slip,
    );
    printed.rotation.x = -Math.PI / 2;
    slip.visible = false;
    const sign = k.textPlane(i ? 'T2    ÖZÜN ÇƏK' : 'T1    TƏRƏZİ', 1.56, 0.32, '#15332d', '#ffda59');
    k.add(sign, 0, 2.55, 0, root);
    for (const j of [-0.53, 0.53]) k.box(0.012, 1.49, 0.012, steel, j, 3.46, 0, root);
    function draw(l: Line | null, stable = false, priced = false) {
      ctx.fillStyle = '#0e2929';
      ctx.fillRect(0, 0, 512, 288);
      ctx.textAlign = 'left';
      ctx.fillStyle = '#ffd357';
      ctx.font = 'bold 25px ' + FONT;
      ctx.fillText(i ? '02   ÖZÜNƏXİDMƏT' : '01   TƏRƏZİ', 24, 41);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 59px ' + FONT;
      ctx.fillText(l ? (stable ? kg(grams(l)) : '–,––– kq') : '0,000 kq', 24, 120);
      ctx.fillStyle = '#c1dbd1';
      ctx.font = 'bold 24px ' + FONT;
      ctx.fillText(
        l ? (priced ? PRODUCT_BY_ID[l.id].name : 'Məhsulu seçin') : 'Torbanı platformaya qoyun',
        24,
        175,
        465,
      );
      ctx.fillStyle = '#095948';
      ctx.fillRect(0, 207, 512, 81);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 31px ' + FONT;
      ctx.fillText(
        l && priced
          ? azn(price(l.id)) + '/kq     ' + azn(Math.round((grams(l) * price(l.id)) / 1000))
          : '₼/kq                 CƏM',
        24,
        257,
      );
      map.needsUpdate = true;
    }
    draw(null);
    return { slip, draw, root };
  });
  k.add(clerk.group, -8.09, 0, 13.64);
  clerk.group.rotation.y = Math.PI + 0.36;
  // A compact timber lattice above the produce islands.
  for (let i = 0; i < 23; i++) k.sbox(0.086, 0.13, 10.6, wood, -17.4 + i * 0.32, 3.68, 7.94);
  for (const z of [3.9, 8, 12.1]) {
    k.sbox(7.48, 0.13, 0.18, dark, -13.9, 3.53, z);
    for (let j = 0; j < 5; j++) {
      k.sbox(0.24, 0.26, 0.24, black, -16.75 + j * 1.4, 3.34, z);
      k.sbox(0.21, 0.014, 0.21, paper, -16.75 + j * 1.4, 3.206, z);
    }
  }
  const flag = k.textPlane('MEYVƏ  /  TƏRƏVƏZ', 3.02, 0.5, '#132d28', '#ffdb57');
  k.add(flag, -10.94, 2.78, 8).rotation.y = Math.PI / 2;
  for (const z of [6.85, 9.15]) k.sbox(0.025, 1.16, 0.025, steel, -11, 3.61, z);
  k.flush();
  return { rolls, scales };
}

export function detailKit(k: Kit) {
  const contact = new THREE.MeshBasicMaterial({
    map: softGlow(k, 'rgba(28,19,11,.76)'),
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  });
  const plane = new THREE.PlaneGeometry(1, 1);
  function shadow(parent: THREE.Object3D, x: number, y: number, z: number, w: number, d: number) {
    const o = k.add(new THREE.Mesh(plane, contact), x, y, z, parent);
    o.scale.set(w, d, 1);
    o.rotation.x = -Math.PI / 2;
  }
  // The doubled lip stays readable between the fingertips on light floors.
  const folds = k.canvasTex(
    128,
    128,
    (ctx) => {
      ctx.fillStyle = '#797979';
      ctx.fillRect(0, 0, 128, 128);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, 128, 2);
      ctx.fillRect(0, 126, 128, 2);
      ctx.fillStyle = '#bcbcbc';
      ctx.fillRect(0, 3, 128, 1);
    },
    false,
  );
  const bagMat = k.mat('#f1f6ff', {
    roughness: 0.29,
    metalness: 0.07,
    env: 0.72,
    transparent: true,
    opacity: 0.79,
    alphaMap: folds,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const film = (open: boolean) => {
    const seg = 56,
      rows = 13;
    const geo = new THREE.CylinderGeometry(1, 1, 1, seg, rows, true);
    const p = geo.attributes.position;
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= seg; i++) {
        const index = j * (seg + 1) + i,
          a = (2 * Math.PI * i) / seg,
          v = 1 - j / rows;
        const width = open
          ? 0.86 + 0.14 * v
          : 1 - 0.84 * Math.exp(-((v - 0.81) ** 2) / 0.008) - 0.38 * Math.max(0, v - 0.52);
        const r =
          (0.97 + 0.075 * Math.sin(9 * a + v * 3) + (0.025 + v * 0.077) * Math.sin(a * 19 - v * 4)) *
          width *
          (v < 0.05 ? 0.77 : 1);
        const edge = open ? THREE.MathUtils.smoothstep(v, 0.68, 1) * Math.abs(Math.cos(a)) ** 5 : 0;
        const radius = r + (0.962 - r) * edge;
        p.setXYZ(
          index,
          0.165 * radius * Math.cos(a) + (open ? 0 : 0.014 * v * v),
          0.29 * v + 0.014 * v * Math.sin(5 * a) * (1 - edge) - (open ? 0.014 * v * Math.sin(a) ** 2 : 0),
          0.126 * radius * Math.sin(a),
        );
      }
    geo.computeVertexNormals();
    return geo;
  };
  const gathered = film(false),
    openFilm = film(true);
  const labels = new Map<string, THREE.MeshBasicMaterial>();
  function label(l: Line, t: Ticket) {
    const key = l.id + '-' + t.serial + '-' + t.grams + '-' + t.station;
    let mat = labels.get(key);
    if (!mat) {
      const map = k.canvasTex(384, 256, (g) => {
        g.fillStyle = '#fffdf7';
        g.fillRect(0, 0, 384, 256);
        g.fillStyle = '#181919';
        g.font = 'bold 23px ' + FONT;
        g.fillText('MEGASTORE    T' + t.station + '   #' + t.serial, 15, 34);
        g.font = 'bold 29px ' + FONT;
        g.fillText(PRODUCT_BY_ID[l.id].name, 15, 74, 352);
        g.font = '23px ' + FONT;
        g.fillText(kg(t.grams) + '  ×  ' + azn(price(l.id)) + '/kq', 15, 110);
        g.font = 'bold 33px ' + FONT;
        g.fillText(azn(t.cents), 15, 151);
        for (let x = 16; x < 368; x += 5) g.fillRect(x, 168, ((x * 7 + t.serial) % 4) + 1, 53);
        g.font = '20px monospace';
        g.fillText(plu(l.id) + '   ' + t.grams + '   ' + String(t.serial).padStart(6, '0'), 63, 245);
      });
      mat = new THREE.MeshBasicMaterial({ map, toneMapped: false });
      labels.set(key, mat);
    }
    const sticker = new THREE.Mesh(plane, mat);
    sticker.scale.set(0.137, 0.091, 1);
    sticker.renderOrder = 5;
    return sticker;
  }
  function bag(open: boolean, count: number) {
    const f = new THREE.Mesh(open ? openFilm : gathered, bagMat);
    f.renderOrder = 3;
    f.scale.set(count ? 1 : 0.78, count ? 0.96 : 1, count ? 1 : 0.65);
    return f;
  }
  const plastic = k.mat('#b91923', { roughness: 0.47 }),
    handle = k.mat('#303236');
  const basket = new THREE.Group();
  k.box(0.426, 0.017, 0.31, plastic, 0, 0, 0, basket);
  for (const s of [-1, 1]) {
    for (let i = 0; i <= 12; i++) k.box(0.015, 0.226, 0.012, plastic, -0.201 + i * 0.0335, 0.113, 0.15 * s, basket);
    for (let i = 0; i < 8; i++) k.box(0.013, 0.226, 0.015, plastic, 0.207 * s, 0.113, -0.127 + i * 0.036, basket);
    k.box(0.434, 0.036, 0.022, plastic, 0, 0.213, 0.15 * s, basket);
    k.box(0.022, 0.036, 0.312, plastic, 0.206 * s, 0.213, 0, basket);
    k.box(0.017, 0.18, 0.02, handle, 0.206 * s, 0.309, 0, basket);
  }
  k.box(0.43, 0.024, 0.024, handle, 0, 0.4, 0, basket);
  // Paper trays are added only after a piece leaves the counter. The actual
  // pastry stays visible in the basket and during checkout.
  const papers = new Map<string, THREE.Group>();
  function bakeryWrap(id: string) {
    const previous = papers.get(id);
    if (previous) return previous.clone();
    const tray = new THREE.Group();
    const s = specOf(id),
      w = s.w + 0.014,
      d = s.d + 0.016;
    const parts = [
      new THREE.BoxGeometry(w, 0.003, d).translate(0, 0.001, 0),
      new THREE.BoxGeometry(w - 0.002, 0.001, d - 0.001).translate(0, 0.003, 0),
    ];
    for (const side of [-1, 1]) {
      parts.push(
        new THREE.BoxGeometry(w, 0.018, 0.002).rotateX(side * 0.21).translate(0, 0.009, side * d * 0.5),
        new THREE.BoxGeometry(0.002, 0.018, d).rotateZ(-side * 0.2).translate(side * w * 0.5, 0.009, 0),
      );
    }
    parts.forEach((part, i) => {
      const c = k.srgb(i === 1 ? '#fff8d9' : '#b48250'),
        count = part.attributes.position.count;
      const colour = new Float32Array(count * 3);
      for (let j = 0; j < count; j++) c.toArray(colour, j * 3);
      part.setAttribute('color', new THREE.BufferAttribute(colour, 3));
    });
    tray.add(
      new THREE.Mesh(
        BufferGeometryUtils.mergeBufferGeometries(parts),
        k.mat('#fff', { vertexColors: true, roughness: 0.92 }),
      ),
    );
    parts.forEach((p) => p.dispose());
    const label = k.canvasTex(256, 64, (c) => {
      c.fillStyle = '#fffdf6';
      c.fillRect(0, 0, 256, 64);
      c.fillStyle = '#b41522';
      c.font = 'bold 18px Arial';
      c.fillText('MEGASTORE', 5, 21);
      c.fillStyle = '#221d19';
      c.font = 'bold 25px Arial';
      c.fillText(azn(price(id)), 5, 51);
      for (let j = 0; j < 38; j++) c.fillRect(127 + j * 3.18, 6, 1 + ((j * 17) % 3) * 0.58, 52);
    });
    k.add(
      new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.015), k.basic('#fff', { map: label })),
      0,
      0.01,
      d * 0.5 + 0.0025,
      tray,
    ).rotation.x = 0.21;
    papers.set(id, tray);
    return tray.clone();
  }
  function parcel(l: Line, make: (key: number) => THREE.Group, open = false) {
    const g = new THREE.Group();
    const wrapped = loose(l.id) && !large(l.id);
    l.items.forEach((p, i) => {
      const obj = make(p.key);
      if (wrapped) {
        const pose = inBag(l.id, p.key, i);
        const spec = specOf(l.id);
        obj.position.set(pose.x, pose.y, pose.z);
        obj.rotation.set(pose.roll, pose.yaw, pose.tilt, 'YZX');
        if (l.id !== 'cucumber') {
          const fit = Math.min(1, 0.115 / spec.w, 0.126 / spec.h, 0.106 / spec.d);
          obj.scale.multiplyScalar(fit);
        }
      }
      if (isBake(l.id)) {
        obj.position.y = 0.004;
        g.add(bakeryWrap(l.id));
      }
      g.add(obj);
    });
    if (wrapped) {
      const film = bag(open, l.items.length);
      if (!open && l.id === 'cucumber') film.scale.z = 0.82;
      g.add(film);
    }
    shadow(g, 0, 0.003, 0, wrapped ? 0.42 : 0.19, wrapped ? 0.3 : 0.16);
    if (l.ticket)
      k.add(label(l, l.ticket), 0, wrapped ? 0.125 : 0.087, l.id === 'cucumber' ? 0.107 : wrapped ? 0.13 : 0.119, g);
    return g;
  }
  function dispose() {
    for (const tray of papers.values())
      tray.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          obj.material.map?.dispose();
          obj.material.dispose();
        }
      });
    papers.clear();
    labels.forEach((m) => {
      m.map?.dispose();
      m.dispose();
    });
    labels.clear();
    plane.dispose();
    gathered.dispose();
    openFilm.dispose();
    folds.dispose();
    bagMat.dispose();
    contact.map?.dispose();
    contact.dispose();
  }
  return { basket, shadow, parcel, bag, bakeryWrap, dispose };
}
