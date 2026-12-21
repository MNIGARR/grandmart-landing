import * as THREE from 'three';
import { BAKES } from '@/data/market';
import { azn, price } from '../shopping';
import { rng, type Kit } from './kit';
import { woodSlats } from './textures';
import { recipes } from './bakes';

type Put = (id: string, x: number, y: number, z: number) => void;

export function bakery(k: Kit, f: THREE.Group, put: Put) {
  const walnut = k.mat('#fffaf0', { map: woodSlats(k, '#9b5932', 5), roughness: 0.74 });
  const trim = k.mat('#34231c', { roughness: 0.36, metalness: 0.32 });
  const stone = k.mat('#eee0c6', { roughness: 0.51 });
  const honey = k.mat('#d6974f');
  const brass = k.mat('#df9f50', { metalness: 0.68, roughness: 0.31, env: 0.82 });
  const ceramic = k.canvasTex(512, 256, (c) => {
    const random = rng(118);
    const falloff = c.createLinearGradient(0, 0, 0, 256);
    falloff.addColorStop(0, '#3b180e');
    falloff.addColorStop(0.36, '#b96032');
    falloff.addColorStop(0.5, '#dd824c');
    falloff.addColorStop(1, '#9a381d');
    c.fillStyle = falloff;
    c.fillRect(0, 0, 512, 256);
    for (let j = 0; j < 7800; j++) {
      c.fillStyle = j % 2 ? '#ffdb933b' : '#65361649';
      c.fillRect(random() * 512, random() * 256, random() * 4 + 0.6, 0.55 + random() * 1.2);
    }
    for (let j = 0; j < 26; j++) {
      const x = (j * 512) / 26;
      c.strokeStyle = '#6f3019';
      c.lineWidth = 1.6;
      c.beginPath();
      c.moveTo(x, 143);
      c.lineTo(x + 10, 157);
      c.lineTo(x + 20, 143);
      c.stroke();
    }
  });
  const clay = k.mat('#ffffff', { map: ceramic, roughness: 0.92 });
  const crusts = ['#bb6827', '#df9544', '#d4823c'].map((t) => k.mat(t, { roughness: 0.8 }));
  const steel = k.mat('#485353', { metalness: 0.66, env: 0.73 });
  const lit = k.basic('#ffebb2', { toneMapped: false });
  const glass = k.mat('#b8e6f1', { transparent: true, opacity: 0.095, depthWrite: false, roughness: 0.09, env: 1 });
  const box = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, rx = 0) =>
    k.sbox(w, h, d, m, x, y, z, f, { uvm: m === walnut ? 0.85 : undefined, shadow: false, rx });
  const geo = (g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number) => {
    k.sgeo(g, m, new THREE.Matrix4().makeTranslation(x, y, z).premultiply(f.matrixWorld), false);
    g.dispose();
  };
  const sign = (width: number, height: number, map: THREE.Texture, x: number, y: number, z: number) => {
    geo(new THREE.PlaneGeometry(width, height), k.basic('#ffffff', { map, toneMapped: false }), x, y, z);
  };

  // Recessed tiled work area and canopy. Leave the cross-aisle in front unobstructed.
  const tiles = k.canvasTex(512, 512, (c) => {
    c.fillStyle = '#b09877';
    c.fillRect(0, 0, 512, 512);
    for (let row = 0; row < 8; row++)
      for (let col = -1; col < 4; col++) {
        const x = col * 128 + 64 * (row % 2),
          y = row * 64;
        const g = c.createLinearGradient(0, y, 0, y + 64);
        g.addColorStop(0, '#fff8dc');
        g.addColorStop(0.13, '#e9d6b8');
        g.addColorStop(0.95, '#ddc7aa');
        g.addColorStop(1, '#b29a79');
        c.fillStyle = g;
        c.fillRect(x + 1, y + 1, 126, 62);
      }
  });
  tiles.wrapS = tiles.wrapT = THREE.RepeatWrapping;
  tiles.repeat.set(5, 3);
  box(5.81, 3.48, 0.11, k.mat('#fff', { map: tiles }), 0, 1.74, -1.68);
  box(5.81, 0.72, 3.36, walnut, 0, 3.15, 0);
  box(5.79, 0.56, 0.06, trim, 0, 3.15, 1.68);
  for (const y of [2.84, 3.46]) box(5.83, 0.02, 0.056, brass, 0, y, 1.714);
  box(5.7, 0.016, 0.04, lit, 0, 2.78, 1.5);
  for (const x of [-2.84, 2.84]) {
    box(0.14, 2.82, 3.31, walnut, x, 1.41, 0);
    box(0.019, 2.81, 0.02, brass, x, 1.405, 1.66);
  }
  const fascia = k.canvasTex(2048, 208, (c) => {
    c.fillStyle = '#30201b';
    c.fillRect(0, 0, 2048, 208);
    c.textAlign = 'center';
    c.fillStyle = '#ffedc4';
    c.font = 'bold 121px Georgia';
    c.fillText('TƏNDİR  VƏ  ŞİRNİYYAT', 1024, 149, 1640);
    for (const x of [116, 1932]) {
      c.save();
      c.translate(x, 104);
      c.fillStyle = '#f0b55b';
      c.fillRect(-2, -37, 4, 115);
      for (const side of [-1, 1])
        for (let i = 0; i < 4; i++) {
          c.beginPath();
          c.ellipse(side * 19, 39 - i * 26, 10, 24, -side * 0.76, 0, 2 * Math.PI);
          c.fill();
        }
      c.beginPath();
      c.ellipse(0, -54, 11, 24, 0, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }
  });
  sign(5.71, 0.561, fascia, 0, 3.15, 1.716);

  // The tandir has an open, rolled lip and a separate inner clay lining above the embers.
  const cx = -1.83,
    cz = -0.38;
  const pot = new THREE.LatheGeometry(
    [
      [0.58, 0],
      [0.64, 0.26],
      [0.685, 0.85],
      [0.65, 1.04],
      [0.54, 1.22],
      [0.4, 1.32],
      [0.385, 1.42],
      [0.31, 1.42],
      [0.32, 1.36],
      [0.42, 1.18],
      [0.5, 0.9],
      [0.46, 0.62],
    ].map(([r, y]) => new THREE.Vector2(r, y)),
    48,
  );
  geo(pot, clay, cx, 0, cz);
  for (const [y, r] of [
    [0.83, 0.69],
    [1.04, 0.65],
    [1.32, 0.403],
    [1.416, 0.365],
  ]) {
    geo(
      new THREE.TorusGeometry(r, y > 1.4 ? 0.048 : 0.02, 8, 44).rotateX(Math.PI / 2),
      y > 1.4 ? honey : trim,
      cx,
      y,
      cz,
    );
  }
  geo(new THREE.CylinderGeometry(0.46, 0.46, 0.04, 36), k.basic('#f05013'), cx, 0.67, cz);
  geo(new THREE.CylinderGeometry(0.23, 0.86, 0.52, 36), steel, cx, 2.36, cz);
  geo(new THREE.CylinderGeometry(0.862, 0.862, 0.072, 36), brass, cx, 2.094, cz);
  geo(new THREE.CylinderGeometry(0.223, 0.223, 0.7, 24), steel, cx, 2.91, cz);
  geo(new THREE.CylinderGeometry(0.74, 0.74, 0.018, 32), lit, cx, 2.05, cz);
  box(0.045, 1.58, 0.044, honey, -0.978, 0.8, -0.35, -0.19);
  geo(new THREE.CylinderGeometry(0.178, 0.178, 0.043, 24).rotateX(Math.PI / 2 - 0.19), honey, -0.978, 1.69, -0.524);

  // Chalk menu, timber bread racks, glass display and focused pendant lamps.
  box(3.54, 0.94, 0.78, walnut, 1, 0.47, -1.22);
  box(3.55, 0.052, 0.8, stone, 1, 0.96, -1.21);
  box(1.56, 1.33, 0.072, walnut, 0.12, 1.875, -1.55);
  sign(
    1.49,
    1.26,
    k.canvasTex(768, 640, (c) => {
      c.fillStyle = '#172b28';
      c.fillRect(0, 0, 768, 640);
      c.textAlign = 'center';
      c.fillStyle = '#ffcc78';
      c.font = 'italic bold 65px Georgia';
      c.fillText('Günün bişintiləri', 384, 111, 679);
      c.fillRect(59, 158, 650, 3);
      BAKES.forEach(({ id, name }, i) => {
        c.fillStyle = '#fff5dd';
        c.font = '44px Georgia';
        c.textAlign = 'left';
        c.fillText(name, 54, 253 + 99 * i, 455);
        c.textAlign = 'right';
        c.fillText(azn(price(id)), 710, 253 + 99 * i);
      });
    }),
    0.12,
    1.875,
    -1.51,
  );
  box(1.78, 1.5, 0.05, trim, 1.86, 1.76, -1.57);
  const rnd = rng(187);
  for (let j = 0; j < 3; j++) {
    const y = 1.08 + j * 0.452;
    box(1.76, 0.056, 0.48, walnut, 1.86, y, -1.306);
    box(1.77, 0.073, 0.022, honey, 1.86, y + 0.049, -1.067);
    box(1.7, 0.012, 0.04, lit, 1.86, y + 0.37, -1.101);
    for (let i = 0; i < 9; i++) {
      const x = 1.12 + i * 0.184;
      const bread = new THREE.SphereGeometry(1, 12, 9)
        .scale(0.083, 0.189, 0.06)
        .rotateZ(0.14 * rnd())
        .rotateX(-0.33);
      geo(bread, crusts[Math.floor(3 * rnd())], x, y + 0.208, -1.289);
      for (let l = 0; l < 3; l++) {
        const notch = new THREE.SphereGeometry(1, 6, 4).scale(0.052, 0.006, 0.006).rotateZ(0.38);
        geo(notch, honey, x, y + 0.138 + l * 0.068, -1.214 - l * 0.021);
      }
    }
  }
  for (const x of [-0.47, 1, 2.44]) {
    box(0.014, 0.51, 0.014, trim, x, 2.573, 0.98);
    geo(new THREE.CylinderGeometry(0.062, 0.196, 0.163, 20), trim, x, 2.31, 0.98);
    geo(new THREE.CylinderGeometry(0.196, 0.196, 0.029, 20), brass, x, 2.22, 0.98);
    geo(new THREE.SphereGeometry(0.098, 12, 8).scale(1, 0.54, 1), lit, x, 2.219, 0.98);
  }
  box(5.6, 0.12, 0.62, trim, 0, 0.06, 1.312);
  box(5.63, 0.6, 0.739, trim, 0, 0.403, 1.32);
  for (let i = 0; i < 70; i++) box(0.066, 0.556, 0.052, walnut, -2.76 + i * 0.08, 0.421, 1.695);
  box(5.67, 0.058, 0.765, stone, 0, 0.73, 1.321);
  box(5.62, 0.017, 0.015, brass, 0, 0.658, 1.726);
  box(3.57, 0.55, 0.013, glass, 1.06, 1.026, 1.718);
  box(3.57, 0.014, 0.71, glass, 1.06, 1.31, 1.36);
  for (const x of [-0.73, 0.46, 1.64, 2.82]) {
    box(0.023, 0.565, 0.03, steel, x, 1.032, 1.709);
    box(0.022, 0.565, 0.025, steel, x, 1.032, 1.004);
    box(0.018, 0.024, 0.72, steel, x, 1.31, 1.362);
  }
  for (const y of [0.774, 1.046, 1.319]) {
    box(3.56, 0.029, 0.033, trim, 1.05, y, 1.709);
    box(3.52, 0.011, 0.02, lit, 1.05, y - 0.018, 1.68);
  }
  for (const x of [-2.81, -0.76]) box(0.049, 0.25, 0.71, walnut, x, 0.863, 1.36);
  // Individual portions share instanced meshes with the inventory. No decorative
  // copies are left behind in the case when the customer takes an item.
  BAKES.forEach(({ id }, i) => {
    const bread = i === 0,
      x = bread ? -1.783 : -0.135 + (i - 1) * 1.182;
    const w = bread ? 1.98 : 1.137,
      cols = bread ? 5 : 7,
      rows = bread ? 3 : 4;
    for (const y of bread ? [0.816] : [1.072, 0.812]) {
      box(w, 0.024, 0.676, bread ? honey : steel, x, y - 0.013, 1.35);
      box(w - 0.023, 0.005, 0.65, stone, x, y + 0.001, 1.351);
      box(w, 0.027, 0.02, bread ? walnut : brass, x, y + 0.013, 1.683);
      for (let row = 0; row < rows; row++)
        for (let col = 0; col < cols; col++) {
          const off = ((col % 2 ? 1 : -1) * Math.ceil(col / 2) * w) / cols;
          put(id, x + off, y + 0.005, 1.663 - recipes[id][2] / 2 - row * (0.632 / rows));
        }
    }
  });
}
