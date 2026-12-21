import * as THREE from 'three';
import { FONT, rng, type Kit } from './kit';
import { INNER, STORAGE } from './layout';

export const MOTTO = 'XİDMƏTİ SEÇİN';

export function wordmark(
  g: CanvasRenderingContext2D,
  logo: HTMLImageElement | undefined,
  x: number,
  y: number,
  w: number,
) {
  if (logo) g.drawImage(logo, 127, 207, 588, 186, x, y, w, (w * 186) / 588);
  else {
    g.fillStyle = '#dc1527';
    g.font = '900 ' + w * 0.156 + 'px ' + FONT;
    g.fillText('MEGASTORE', x, y + w * 0.22, w);
  }
}

// A narrow repeating timber profile. Highlights and the recess between
// slats are baked into a single tile instead of rendering hundreds of strips.
export function oak(k: Kit) {
  const rand = rng(47);
  const map = k.canvasTex(256, 512, (g) => {
    const step = 32;
    for (let i = 0; i < 8; i++) {
      const x = i * step;
      const gr = g.createLinearGradient(x, 0, x + step, 0);
      gr.addColorStop(0, '#34221a');
      gr.addColorStop(0.12, '#4d3321');
      gr.addColorStop(0.17, '#dfb27f');
      gr.addColorStop(0.24, '#c5915e');
      gr.addColorStop(0.88, '#b47b49');
      gr.addColorStop(1, '#644328');
      g.fillStyle = gr;
      g.fillRect(x, 0, step, 512);
      g.fillStyle = 'rgba(51,28,14,' + rand() * 0.16 + ')';
      g.fillRect(x, 0, step, 512);
      for (let j = 0; j < 90; j++) {
        g.fillStyle = rand() < 0.5 ? '#48230913' : '#fff3de1a';
        g.fillRect(x + rand() * step, rand() * 512, 0.8, rand() * 270);
      }
    }
  });
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  return k.mat('#fff', { map, roughness: 0.68, env: 0.18 });
}

export function fitWalls(k: Kit, logo: HTMLImageElement | undefined, timber: THREE.Material) {
  const rail = k.mat('#312e2b', { roughness: 0.52, metalness: 0.45, env: 0.46 });
  const brushed = k.mat('#c3bcb3', { roughness: 0.36, metalness: 0.72, env: 0.84 });
  const light = k.basic('#fff4d8', { toneMapped: false });
  const print = (draw: (g: CanvasRenderingContext2D) => void) =>
    k.basic('#ffffff', {
      map: k.canvasTex(1536, 384, draw),
      toneMapped: false,
    });
  const identity = print((g) => {
    g.fillStyle = '#fff';
    g.fillRect(0, 0, 1536, 384);
    wordmark(g, logo, 58, 75, 701);
    g.fillStyle = '#ffe033';
    g.beginPath();
    g.moveTo(862, 0);
    g.lineTo(1536, 0);
    g.lineTo(1536, 384);
    g.lineTo(750, 384);
    g.fill();
    const r = g.createLinearGradient(0, 0, 0, 384);
    r.addColorStop(0, '#e72335');
    r.addColorStop(1, '#b20f22');
    g.fillStyle = r;
    g.beginPath();
    g.moveTo(884, 0);
    g.lineTo(1536, 0);
    g.lineTo(1536, 384);
    g.lineTo(772, 384);
    g.fill();
    g.fillStyle = '#fff';
    g.font = '900 76px ' + FONT;
    g.fillText(MOTTO, 893, 219, 579);
  });
  const produce = print((g) => {
    const gr = g.createLinearGradient(0, 0, 1536, 384);
    gr.addColorStop(0, '#0b392e');
    gr.addColorStop(1, '#286849');
    g.fillStyle = gr;
    g.fillRect(0, 0, 1536, 384);
    g.save();
    g.translate(1222, 251);
    g.rotate(-0.21);
    g.strokeStyle = '#ffedac';
    g.lineWidth = 6;
    for (const r of [218, 199, 38]) {
      g.beginPath();
      g.arc(0, 0, r, 0, Math.PI * 2);
      g.stroke();
    }
    for (let i = 0; i < 10; i++) {
      g.rotate(Math.PI / 5);
      g.beginPath();
      g.moveTo(46, 5);
      g.lineTo(188, 7);
      g.arc(0, 0, 188, 0.04, 0.58);
      g.lineTo(42, 20);
      g.closePath();
      g.stroke();
      for (let j = 0; j < 5; j++) {
        g.rotate(0.082);
        g.beginPath();
        g.moveTo(66, 7);
        g.lineTo(169, 14);
        g.stroke();
      }
      g.rotate(-0.41);
    }
    g.restore();
    g.fillStyle = '#ffdc5a';
    g.font = '800 42px ' + FONT;
    g.fillText('MEYVƏ VƏ TƏRƏVƏZ', 82, 107);
    g.fillStyle = '#fff';
    g.font = '800 129px ' + FONT;
    g.fillText('Hər gün təzə', 74, 263, 837);
  });
  function display(x: number, z: number, yaw: number, width: number, art: THREE.Material) {
    const wall = new THREE.Group();
    wall.position.set(x, 0, z);
    wall.rotation.y = yaw;
    wall.updateMatrixWorld(true);
    const face = width - 0.32,
      h = face / 4;
    const part = (w: number, height: number, d: number, m: THREE.Material, y: number, depth: number, uvm?: number) =>
      k.sbox(w, height, d, m, 0, y, depth, wall, { shadow: false, uvm });
    part(width, 2.41, 0.06, timber, 2.15, 0.05, 0.52);
    part(width, 0.095, 0.11, rail, 0.995, 0.077);
    part(width, 0.024, 0.13, brushed, 1.047, 0.081);
    part(width, 0.09, 0.18, rail, 3.31, 0.09);
    part(width, 0.016, 0.046, light, 3.256, 0.148);
    part(face + 0.09, h + 0.102, 0.082, rail, 2.23, 0.102);
    part(face + 0.035, h + 0.039, 0.014, brushed, 2.23, 0.149);
    const mat = new THREE.Matrix4().makeTranslation(0, 2.23, 0.158).premultiply(wall.matrixWorld);
    const plane = new THREE.PlaneGeometry(face, h);
    k.sgeo(plane, art, mat, false);
    plane.dispose();
  }
  // West-facing and south-facing bays line up with the structural columns.
  display(INNER.x0, 10.5, Math.PI / 2, 6.45, produce);
  display(INNER.x0, 3.5, Math.PI / 2, 6.45, identity);
  display(-13, INNER.z1, Math.PI, 5.43, identity);
  display(-7, INNER.z1, Math.PI, 5.43, produce);
  display(-1, INNER.z1, Math.PI, 5.43, identity);
  display(16.34, INNER.z1, Math.PI, 5.8, identity);
  display(16, STORAGE.z1, 0, 6.94, identity);
  // The north recess has its own full-height bakery panelling.
  k.flush();
}
