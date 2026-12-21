import * as THREE from 'three';
import { BufferGeometryUtils } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { DOOR, INNER, LANE_OUT } from './layout';
import { rng, type Kit } from './kit';
import { loadCars, traffic } from './traffic';
import { paving, shade, shrubs } from './pavement';

export async function loadStreet() {
  const facade = new THREE.TextureLoader().loadAsync('/market/baku.webp').catch(() => undefined);
  const [city, cars] = await Promise.all([facade, loadCars()]);
  return { city, cars };
}

export function buildStreet(k: Kit, assets: Awaited<ReturnType<typeof loadStreet>>) {
  // The opening is the only line of sight from the playable interior.
  const portal = new THREE.Box3(
    new THREE.Vector3(DOOR.x0, 0, INNER.z1 - 0.22),
    new THREE.Vector3(DOOR.x1, DOOR.h, INNER.z1 + 0.25),
  );
  const street = k.add(new THREE.Group(), LANE_OUT, 0, INNER.z1);
  const city =
    assets.city ??
    k.canvasTex(32, 128, (g) => {
      const sky = g.createLinearGradient(0, 0, 0, 128);
      sky.addColorStop(0, '#82bdec');
      sky.addColorStop(0.72, '#efe6d9');
      sky.addColorStop(1, '#777674');
      g.fillStyle = sky;
      g.fillRect(0, 0, 32, 128);
    });
  city.encoding = THREE.sRGBEncoding;
  city.wrapS = THREE.MirroredRepeatWrapping;
  city.repeat.set(3, 1);
  city.anisotropy = k.aniso;
  const plane = (w: number, h: number, x: number, y: number, z: number, m: THREE.Material) => {
    const ground = k.add(new THREE.Mesh(new THREE.PlaneGeometry(w, h), m), x, y, z, street);
    ground.rotation.x = -Math.PI / 2;
    return ground;
  };
  // The curb in the panorama is below the sidewalk. Extend the road under it,
  // keeping the painted line, gutter and parked objects on separate depth planes.
  const buildings = plane(114, 14.65, 0, 6.45, 15.65, k.basic('white', { map: city, toneMapped: false }));
  buildings.rotation.set(0, Math.PI, 0);
  const sky = k.basic('#92caff', { side: THREE.BackSide, toneMapped: false });
  k.add(new THREE.Mesh(new THREE.SphereGeometry(47, 20, 12), sky), 0, 0, 0, street);
  const paved = paving(k, false),
    asphalt = paving(k, true);
  plane(96, 4.8, 0, 0, 2.4, paved);
  plane(96, 7.4, 0, -0.125, 8.5, asphalt);
  plane(96, 4.8, 0, 0, 14.6, paved);
  const steel = k.mat('#93979a', { metalness: 0.85, roughness: 0.24, env: 1.06 });
  const iron = k.mat('#282e34', { metalness: 0.57, roughness: 0.42, env: 0.66 });
  const stone = k.mat('#d5cfc6', {
    roughness: 0.88,
    map: k.canvasTex(256, 256, (g) => {
      const random = rng(271);
      g.fillStyle = '#eae7e0';
      g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 8000; i++) {
        g.fillStyle = i % 2 === 0 ? '#3b302830' : '#ffffff65';
        g.fillRect(random() * 256, random() * 256, random() * 2.5, random() * 1.7);
      }
      const edge = g.createLinearGradient(0, 0, 0, 256);
      edge.addColorStop(0, '#30282036');
      edge.addColorStop(0.14, '#30282000');
      edge.addColorStop(0.78, '#30282000');
      edge.addColorStop(1, '#30282042');
      g.fillStyle = edge;
      g.fillRect(0, 0, 256, 256);
    }),
  });
  const box = (x: number, y: number, z: number, w: number, h: number, d: number, m: THREE.Material) =>
    k.box(w, h, d, m, x, y, z, street, false);
  for (const z of [4.74, 12.26]) box(0, -0.061, z, 75, 0.131, 0.18, stone);
  box(0, 0.004, 0.055, 3.7, 0.014, 0.108, steel);
  for (const z of [0.018, 0.054, 0.09]) box(0, 0.013, z, 3.7, 0.009, 0.008, iron);
  box(0, 0.002, 0.38, 6, 0.009, 0.073, iron);
  const grate = k.canvasTex(128, 32, (g) => {
    g.fillStyle = '#686860';
    g.fillRect(0, 0, 128, 32);
    for (let i = 0; i < 16; i++) {
      g.fillStyle = '#201f21';
      g.fillRect(8 * i, 4, 4, 24);
    }
  });
  grate.wrapS = THREE.RepeatWrapping;
  grate.repeat.set(13, 1);
  plane(6, 0.07, 0, 0.008, 0.38, k.basic('white', { map: grate, toneMapped: false }));
  const shadow = plane(
    10,
    4.8,
    0,
    0.014,
    2.4,
    k.basic('#ffffff', { map: shade(k), transparent: true, depthWrite: false, toneMapped: false }),
  );
  shadow.renderOrder = 2;
  const reflector = k.basic('#ede6c9', { toneMapped: false });
  const cylinder = (x: number, y: number, z: number, r: number, h: number, m: THREE.Material) => {
    return k.add(new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 16), m), x, y, z, street);
  };
  for (const x of [-4, -1.92, 1.92, 4]) {
    cylinder(x, 0.41, 3.84, 0.065, 0.82, iron);
    cylinder(x, 0.043, 3.84, 0.095, 0.086, iron);
    cylinder(x, 0.758, 3.84, 0.066, 0.045, reflector);
    cylinder(x, 0.702, 3.84, 0.066, 0.016, reflector);
    cylinder(x, 0.831, 3.84, 0.069, 0.022, steel);
  }
  for (const side of [-1, 1]) {
    const x = side * 2.43;
    box(x, 0.056, 2.31, 0.59, 0.106, 1.44, iron);
    box(x, 0.35, 2.31, 0.72, 0.55, 1.59, stone);
    box(x, 0.632, 2.31, 0.735, 0.028, 1.61, stone);
    box(x, 0.648, 2.31, 0.66, 0.012, 1.53, iron);
  }
  shrubs(k, street);
  const zebra = k.basic('#deded5', { toneMapped: false });
  for (let i = 0; i < 8; i++) box(-6.55, -0.121, 5.36 + i * 0.9, 2.85, 0.005, 0.42, zebra);
  // Retroreflective pedestrian crossing sign, offset from the shop door.
  cylinder(-4.85, 1.39, 4.15, 0.036, 2.78, steel);
  const sign = k.canvasTex(256, 256, (g) => {
    g.fillStyle = '#f4f4eb';
    g.fillRect(0, 0, 256, 256);
    g.fillStyle = '#1254a0';
    g.fillRect(6, 6, 244, 244);
    g.beginPath();
    g.moveTo(128, 18);
    g.lineTo(13, 224);
    g.lineTo(243, 224);
    g.closePath();
    g.fillStyle = 'white';
    g.fill();
    g.fillStyle = '#222';
    g.beginPath();
    g.arc(139, 88, 10, 0, 7);
    g.fill();
    g.strokeStyle = '#222';
    g.lineWidth = 13;
    g.beginPath();
    g.moveTo(98, 191);
    g.lineTo(121, 149);
    g.lineTo(131, 106);
    g.lineTo(154, 137);
    g.lineTo(171, 142);
    g.moveTo(121, 149);
    g.lineTo(150, 166);
    g.lineTo(147, 193);
    g.moveTo(131, 106);
    g.lineTo(101, 123);
    g.lineTo(94, 149);
    g.stroke();
    for (let i = 0; i < 5; i++) g.fillRect(52 + 32 * i, 199, 23, 8);
  });
  const board = plane(
    0.62,
    0.62,
    -4.85,
    2.52,
    4.11,
    k.basic('white', { map: sign, toneMapped: false, side: THREE.DoubleSide }),
  );
  board.rotation.set(0, 2.29, 0);
  // Batch only stationary trim, keeping it under the same visibility gate as the pavement.
  for (const m of [iron, steel, reflector, stone, zebra]) {
    const parts = street.children.filter((a): a is THREE.Mesh => a instanceof THREE.Mesh && a.material === m);
    const geometry = BufferGeometryUtils.mergeBufferGeometries(
      parts.map((part) => {
        part.updateMatrix();
        return part.geometry.applyMatrix4(part.matrix);
      }),
    );
    if (!geometry) continue;
    for (const part of parts) {
      street.remove(part);
      part.geometry.dispose();
    }
    street.add(new THREE.Mesh(geometry, m));
  }
  for (const part of street.children) {
    part.updateMatrix();
    part.matrixAutoUpdate = false;
  }
  const move = traffic(k, street, city, assets.cars);
  return (planes: THREE.Frustum, eye: THREE.Vector3, time: number) => {
    street.visible = eye.z > INNER.z1 - 0.29 || planes.intersectsBox(portal);
    if (!street.visible && eye.z < INNER.z1 - 5) return;
    return move(time, eye, street.visible);
  };
}
