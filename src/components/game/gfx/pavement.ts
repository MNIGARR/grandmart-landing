import * as THREE from 'three';
import { rng, type Kit } from './kit';

type Canvas = CanvasRenderingContext2D;

function grain(g: Canvas, amount: number) {
  const { width, height } = g.canvas;
  const random = rng(72);
  const pixels = g.getImageData(0, 0, width, height);
  const b = pixels.data;
  for (let i = 0; i < b.length; i += 4) {
    const v = (random() + random() - 1) * amount;
    b[i] += v;
    b[i + 1] += v;
    b[i + 2] += v;
  }
  g.putImageData(pixels, 0, 0);
}

export function paving(k: Kit, road: boolean) {
  const random = rng(8192);
  const tile = k.canvasTex(1024, 1024, (g) => {
    if (road) {
      g.fillStyle = '#626467';
      g.fillRect(0, 0, 1024, 1024);
      // Slightly polished wheel tracks either side of the crown.
      for (const y of [132, 369, 652, 890]) {
        const wear = g.createLinearGradient(0, y - 96, 0, y + 96);
        wear.addColorStop(0, '#19171e00');
        wear.addColorStop(0.5, '#17141d29');
        wear.addColorStop(1, '#12102100');
        g.fillStyle = wear;
        g.fillRect(0, y - 96, 1024, 192);
      }
      for (let j = 0; j < 2800; j++) {
        g.fillStyle = random() > 0.5 ? '#b7a98b1e' : '#34303824';
        g.fillRect(random() * 1024, random() * 1024, random() * 14, random() * 3);
      }
      for (let j = 0; j < 15; j++) {
        g.strokeStyle = '#302b2d61';
        g.lineWidth = random() * 1.7 + 0.45;
        let x = 40 + random() * 900,
          y = random() * 1024;
        g.beginPath();
        g.moveTo(x, y);
        for (let i = 0; i < 12; i++) g.lineTo((x += random() * 8), (y += random() * 14 - 7));
        g.stroke();
      }
      g.fillStyle = '#e8e5da';
      g.fillRect(0, 505, 395, 15);
      for (const y of [32, 978]) g.fillRect(0, y, 1024, 11);
      for (let i = 0; i < 6500; i++) {
        const row = [32, 505, 978][i % 3];
        g.fillStyle = '#4544436e';
        g.fillRect(random() * 1024, row + random() * 17 - 2, random() * 5, random() * 4);
      }
      grain(g, 51);
    } else {
      g.fillStyle = '#918d86';
      g.fillRect(0, 0, 1024, 1024);
      for (let y = 0; y < 1024; y += 64)
        for (let x = y % 128 === 0 ? -64 : 0; x < 1024; x += 128) {
          const tint = random() * 13;
          g.fillStyle = '#ece7da';
          g.fillRect(x + 1, y + 1, 126, 62);
          g.fillStyle = 'rgb(' + (202 + tint) + ',' + (196 + tint) + ',' + (184 + tint) + ')';
          g.fillRect(x + 1, y + 2, 125, 61);
          g.fillStyle = '#51453216';
          g.fillRect(x + 1, y + 2, 125, 1.5);
          g.fillRect(x + 1, y + 2, 1, 61);
        }
      grain(g, 24);
    }
  });
  tile.wrapS = tile.wrapT = THREE.RepeatWrapping;
  tile.repeat.set(road ? 12 : 20, 1);
  return k.basic('white', { map: tile, toneMapped: false });
}

export function shade(k: Kit) {
  return k.canvasTex(1024, 512, (g) => {
    const random = rng(731);
    // Match the orientation of the horizontal plane to a camera looking along +Z.
    g.translate(1024, 512);
    g.scale(-1, -1);
    const shade = g.createLinearGradient(0, 512, 44, 110);
    shade.addColorStop(0, '#171f33bd');
    shade.addColorStop(0.48, '#1b294377');
    shade.addColorStop(0.505, '#1b294313');
    shade.addColorStop(1, '#23304400');
    g.fillStyle = shade;
    g.fillRect(0, 0, 1024, 512);
    // Projected tree canopies, outside furniture and the shadows of the safety posts.
    g.filter = 'blur(2px)';
    for (let a = 0; a < 70; a++) {
      const x = (a % 2 === 0 ? 0 : 835) + random() * 218,
        y = random() * 512;
      g.fillStyle = '#141d3260';
      g.beginPath();
      for (let i = 0; i < 60; i++) {
        const u = x + (random() + random() - 1) * 95,
          v = y + (random() + random() - 1) * 58;
        g.moveTo(u, v);
        g.ellipse(u, v, 5 + random() * 13, 4 + random() * 4, random() * 4, 0, 7);
      }
      g.fill();
    }
    for (const x of [-4, -1.92, 1.92, 4]) {
      const u = 512 - x * 102.4;
      g.fillStyle = '#19192780';
      g.beginPath();
      g.moveTo(u - 7, 102);
      g.lineTo(u + 7, 102);
      g.lineTo(u + 58, 70);
      g.lineTo(u + 45, 70);
      g.fill();
      g.fillStyle = '#171923a6';
      g.beginPath();
      g.ellipse(u, 102, 12, 7, 0, 0, 7);
      g.fill();
    }
    for (const side of [-1, 1]) {
      g.fillStyle = '#1a1e2a9a';
      g.fillRect(512 - side * 249 - 36, 192, 90, 172);
    }
  });
}

// One draw call for all shrub leaves and blooms. Plane pairs follow the growth
// direction so the foliage keeps its volume as the camera clears the doorway.
export function shrubs(k: Kit, street: THREE.Group) {
  const random = rng(86);
  const p: number[] = [],
    c: number[] = [];
  const colour = new THREE.Color();
  function petal(x: number, y: number, z: number, a: number, w: number, h: number, lift: number) {
    const u = Math.cos(a),
      v = Math.sin(a);
    const dx = u * h,
      dz = v * h;
    const left = [x + dx * 0.46 - v * w, y + lift * 0.75, z + dz * 0.46 + u * w];
    const right = [x + dx * 0.46 + v * w, y + lift * 0.75, z + dz * 0.46 - u * w];
    p.push(x, y, z, ...left, x + dx, y + lift, z + dz, x, y, z, x + dx, y + lift, z + dz, ...right);
    for (const s of [0.35, 1.04, 1.25, 0.35, 1.25, 0.64]) c.push(s * colour.r, s * colour.g, s * colour.b);
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 1700; i++) {
      const x = side * 2.43 + (random() - 0.5) * 0.635;
      const z = 2.31 + (random() - 0.5) * 1.47;
      const lateral = (x - side * 2.43) / 0.32;
      const canopy = 0.97 - 0.17 * lateral * lateral + 0.055 * Math.cos(z * 11);
      const y = canopy - (i % 3 === 0 ? random() * (canopy - 0.66) : random() * 0.09);
      const a = random() * 6.283;
      const bloom = i % 27 === 0;
      if (bloom) {
        const tone = i % 4 === 0 ? 0.064 : 0.982;
        for (let j = 0; j < 6; j++) {
          colour.setHSL(tone, 0.76, 0.5 + random() * 0.35).convertSRGBToLinear();
          petal(x, canopy + 0.032, z, a + j * 1.047, 0.017, 0.032, 0.013 + random() * 0.028);
        }
      } else {
        colour
          .setHSL(
            0.217 + random() * 0.076,
            0.38 + random() * 0.38,
            0.083 + Math.max(0, y - 0.65) * 0.46 + random() * 0.114,
          )
          .convertSRGBToLinear();
        petal(x, y, z, a, 0.018 + random() * 0.022, 0.045 + random() * 0.067, random() * 0.095 - 0.028);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  street.add(
    new THREE.Mesh(geo, k.basic('white', { vertexColors: true, side: THREE.DoubleSide, toneMapped: false })),
  );
}
