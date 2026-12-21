import * as THREE from 'three';
import { BufferGeometryUtils } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { rng } from './kit';

// One shared, vertex-coloured mesh per recipe, including the garnish.
// Measurements in metres. The bottom is always y=0 in inventory and on the trays.
export const recipes: Record<string, [number, number, number, string]> = {
  tendir: [0.315, 0.057, 0.206, '#d99542'],
  qogal: [0.125, 0.052, 0.121, '#c57524'],
  paxlava: [0.134, 0.041, 0.086, '#b96917'],
  sekerbura: [0.127, 0.048, 0.081, '#f1cd8b'],
};

export function pastry(id: string, shelf = false, distant = false) {
  const [w, h, d] = recipes[id];
  const parts: THREE.BufferGeometry[] = [];
  const random = rng(id.length * 397);
  function paint(
    g: THREE.BufferGeometry,
    tone: string,
    vary?: (x: number, y: number, z: number, c: THREE.Color) => void,
  ) {
    const pos = g.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      c.set(tone).convertSRGBToLinear();
      vary?.(pos.getX(i), pos.getY(i), pos.getZ(i), c);
      c.multiplyScalar(0.92 + random() * 0.16).toArray(colors, 3 * i);
    }
    g.deleteAttribute('uv');
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    parts.push(g);
  }
  function crumb(x: number, y: number, z: number, a: number, b: number, c: number, angle: number, tone: string) {
    const seed = new THREE.SphereGeometry(1, shelf ? 4 : 7, shelf ? 3 : 5);
    seed.scale(a, b, c).rotateY(angle).translate(x, y, z);
    paint(seed, tone);
  }
  if (id === 'paxlava') {
    // Thin layers of walnut filling, pastry and amber glaze, cut on a bias.
    for (let i = distant ? 6 : 0; i < 9; i++) {
      const height = i === 8 ? 0.009 : distant ? 0.016 : 0.004;
      const r = Math.min(1, 0.962 + random() * 0.042);
      const layer = new THREE.BoxGeometry(
        (w * r) / Math.SQRT2,
        height,
        (d * r) / Math.SQRT2,
        shelf ? 1 : 6,
        1,
        shelf ? 1 : 6,
      );
      layer
        .scale(1 / w, 1, 1 / d)
        .rotateY(Math.PI / 4)
        .scale(w, 1, d)
        .translate(0, (distant && i < 8 ? 0.016 * (i - 6) : 0.004 * i) + height / 2, 0);
      if (!shelf) {
        const v = layer.attributes.position;
        for (let j = 0; j < v.count; j++) {
          const wobble = 0.00042 * Math.sin(390 * v.getX(j) + 821 * v.getZ(j) + i);
          v.setY(j, v.getY(j) + wobble);
        }
        layer.computeVertexNormals();
      }
      paint(layer, i === 8 ? '#d37e19' : i % 2 ? '#8b481a' : '#e7b461', (_x, y, _z, c) => {
        if (y < 0.036) c.multiplyScalar(0.72);
      });
    }
    for (let i = distant ? 2 : 0; i < (distant ? 3 : 5); i++)
      crumb(0.002 * (i - 2), h + 0.002, Math.sin(i * 3) * 0.002, 0.005, 0.005, 0.009, i * 0.42, '#864112');
  } else {
    const bread = id === 'tendir',
      bun = id === 'qogal';
    const g = new THREE.SphereGeometry(1, distant ? 12 : shelf ? 28 : 68, distant ? 7 : shelf ? 16 : 38);
    const p = g.attributes.position;
    const crust = new THREE.Color(bread ? '#8d3e0b' : bun ? '#994201' : '#c29351').convertSRGBToLinear();
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i),
        v = p.getY(i),
        s = p.getZ(i);
      const r = Math.hypot(u, s);
      const theta = Math.atan2(s, u);
      let x = u,
        z = s,
        y = v > 0 ? 0.32 + 0.68 * v : 0.32 + 0.32 * v;
      if (bread) {
        x *= 1 + 0.022 * Math.sin(theta * 5) + 0.014 * Math.cos(theta * 9);
        z *= 1 + 0.032 * Math.cos(theta * 3);
        if (v > 0)
          y +=
            0.19 * Math.sin(3.5 * r) -
            0.21 * Math.pow(Math.abs(Math.cos(s * 11 + 0.25 * Math.sin(u * 7))), 10) * v -
            0.16 * v +
            0.041 * Math.sin(u * 17) * Math.sin(s * 9) +
            0.048 * Math.sin(s * 21 + u * 14);
      } else if (bun) {
        if (v > 0) y -= 0.104 * Math.pow(0.5 + 0.5 * Math.cos(33 * r + theta), 3) * v;
      } else {
        // Crescent, rolled seam and traditional crimp marks.
        z = 0.76 * s - 0.6 * u * u + 0.18;
        if (v > 0) y -= 0.045 * (0.5 + 0.5 * Math.cos(42 * u + Math.abs(s) * 5)) * v;
      }
      p.setXYZ(i, (x * w) / 2, y * h, (z * d) / 2);
    }
    g.computeVertexNormals();
    paint(g, bread ? '#ffc766' : bun ? '#f2a532' : '#ffe2aa', (x, y, z, c) => {
      const r = Math.hypot((x * 2) / w, (z * 2) / d);
      const toast = bread
        ? 0.4 + 0.25 * Math.sin(66 * x + 24 * z) * Math.cos(z * 62) + 0.21 * Math.cos(175 * z + 41 * x)
        : bun
          ? 0.48 + 0.31 * Math.cos(33 * r + Math.atan2(z, x))
          : 0.1 + 0.06 * Math.sin(600 * x + Math.abs(z) * 140);
      c.lerp(crust, Math.max(0, Math.min(0.96, toast + 0.22 * random() + (y < 0.01 ? 0.22 : 0))));
    });
    if (!bread && !bun && !distant) {
      for (let i = 0; i <= 20; i++) {
        const t = (i * Math.PI) / 20,
          u = Math.cos(t);
        crumb(
          0.49 * w * u,
          0.017,
          0.5 * d * (0.76 * Math.sin(t) - 0.6 * u * u + 0.18),
          0.005,
          0.005,
          0.008,
          -t + 0.65,
          '#eac389',
        );
      }
    } else if (!shelf) {
      for (let i = 0; i < (bread ? 85 : 28); i++) {
        const ring = 1 + Math.floor(Math.sqrt(random()) * (bread ? 12 : 5));
        const point = ring * (g.parameters.widthSegments + 1) + Math.floor(random() * 68);
        crumb(
          p.getX(point),
          p.getY(point),
          p.getZ(point),
          0.00195,
          0.00068,
          0.00085,
          random() * Math.PI,
          bread && i % 3 ? '#f9dd9c' : '#36281e',
        );
      }
    }
  }
  const mesh = BufferGeometryUtils.mergeBufferGeometries(parts);
  for (const part of parts) part.dispose();
  return mesh;
}
