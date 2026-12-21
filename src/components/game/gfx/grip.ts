import * as THREE from 'three';
import type { Kit } from './kit';

// Palm down, right wrist at the origin, fingertips pointing down -Z.
// Contact points are in metres, in the local space of each baked pose.
const contacts = {
  rail: new THREE.Vector3(0, -0.044, -0.081),
  pinch: new THREE.Vector3(-0.032, -0.07, -0.107),
  slim: new THREE.Vector3(0, -0.041, -0.087),
  cup: new THREE.Vector3(0, -0.069, -0.08),
  flat: new THREE.Vector3(0, -0.021, -0.074),
};
type Pose = keyof typeof contacts;

// The cuff starts inside the wrist. A turned-in lip and narrow ribbing cover
// the wrist seam even when looking straight down at the trolley.
function pullover(k: Kit) {
  const geometry = new THREE.BufferGeometry();
  const rows = [
    [-4, 23, 15, 0.35],
    [-5, 29, 22, 0.55],
    [-5, 33, 25, 0.9],
    [-3, 35, 27, 1.07],
    [0, 36, 28, 1],
    [2, 36, 28, 0.78],
    [4, 36, 28, 0.97],
    [24, 38, 31, 1],
    [27, 39, 32, 0.91],
    [28, 39, 32, 0.72],
    [29, 39, 32, 0.94],
    [32, 39, 33, 0.54],
    [33, 42, 36, 0.7],
    [36, 46, 39, 1],
    [42, 47, 40, 1.09],
    [51, 45, 39, 0.93],
    [62, 43, 38, 0.85],
    [71, 48, 42, 1.03],
    [84, 50, 44, 1],
    [103, 48, 43, 0.9],
    [122, 51, 45, 1],
    [140, 54, 48, 1],
    [178, 56, 50, 1],
    [237, 62, 54, 1],
    [390, 69, 64, 1],
    [680, 74, 72, 1],
  ];
  const segments = 80;
  const pos: number[] = [],
    colors: number[] = [],
    indices: number[] = [];
  const knit = k.srgb('#354848'),
    band = k.srgb('#263837');
  rows.forEach(([z, w, h, shade], i) => {
    for (let j = 0; j < segments; j++) {
      const a = (j / segments) * 2 * Math.PI;
      const cuff = i < 12;
      const ridge = cuff ? (j % 2) * 0.58 : 0;
      const fold = cuff
        ? 0
        : Math.min(1, (z - 30) / 17) * (Math.sin(a * 5 + z * 0.056) * 1.9 + Math.sin(a * 8 - z * 0.067) * 0.9);
      const offset = cuff ? 0 : Math.min(1, (z - 30) / 40) * Math.sin(a * 3 + z * 0.011) * 7;
      pos.push(
        (1 + (w + fold + ridge) * Math.cos(a)) * 0.001,
        (-2 + (h + fold + ridge) * Math.sin(a)) * 0.001,
        (z + offset) * 0.001,
      );
      const tone = shade * (ridge ? 1.15 : 1) * (1 + fold * 0.027);
      const c = cuff ? band : knit;
      colors.push(c.r * tone, c.g * tone, c.b * tone);
      if (i) {
        const n = i * segments + j,
          m = i * segments + ((j + 1) % segments);
        indices.push(n - segments, m - segments, n, n, m - segments, m);
      }
    }
  });
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return new THREE.Mesh(geometry, k.mat('#fff', { vertexColors: true, roughness: 0.96, env: 0.09, metalness: 0 }));
}

export function grip(k: Kit, model?: THREE.Group) {
  const group = new THREE.Group();
  const cloth = pullover(k);
  const shapes = Object.keys(contacts) as Pose[];
  const models = shapes.map((p) => model?.getObjectByName(p));
  const loaded = models.every((m): m is THREE.Mesh => m instanceof THREE.Mesh);
  const material = loaded ? (models[0].material as THREE.MeshStandardMaterial) : undefined;
  if (material) {
    material.envMap = k.env;
    material.envMapIntensity = 0.22;
    material.roughness = 0.61;
    if (material.map) material.map.anisotropy = Math.min(4, k.aniso);
  }
  function arm(mirror: boolean) {
    const anchor = new THREE.Group(),
      wrist = new THREE.Group();
    const meshes = loaded ? models.map((m) => m.clone()) : [];
    const sleeve = mirror ? cloth.clone() : cloth;
    wrist.add(...meshes, sleeve);
    anchor.add(wrist);
    group.add(anchor);
    anchor.scale.x = mirror ? -1 : 1;
    anchor.visible = false;
    let previous: Pose | undefined;

    function at(pose: Pose, x: number, y: number, z: number, tilt: number, yaw: number, roll: number) {
      if (!loaded) return;
      if (previous !== pose) {
        for (let i = 0; i < meshes.length; i++) meshes[i].visible = shapes[i] === pose;
        previous = pose;
      }
      // Place the grip point first. Mirror the entire wrist and sleeve together,
      // so neither hand can detach when the camera or the trolley turns.
      anchor.visible = true;
      anchor.position.set(x, y, z);
      anchor.quaternion.identity();
      wrist.rotation.set(tilt, yaw, roll, 'YXZ');
      wrist.position.copy(contacts[pose]).applyQuaternion(wrist.quaternion).negate();
    }

    function support(point: THREE.Vector3, height: number, depth: number, slim: boolean) {
      // The point is the bottom of the product. Rest wide packs on the
      // palm, and let the fingers close around smaller diameters.
      const y = point.y;
      if (slim) {
        at('slim', point.x + 0.022, y + height * 0.36, point.z, 0.64, 0.085, Math.PI - 0.345);
      } else if (depth < 0.134) {
        at('cup', point.x - 0.001, y + Math.min(0.051, height * 0.49), point.z, 0.52, 0.39, Math.PI - 0.25);
      } else {
        at('flat', point.x + 0.015, y, point.z, 0.38, 0.46, Math.PI - 0.1);
      }
    }
    return { anchor, at, support };
  }
  const right = arm(false),
    left = arm(true);
  function clear() {
    right.anchor.visible = left.anchor.visible = false;
  }
  function warmup(frame: number) {
    const pose = shapes[frame % shapes.length];
    right.at(pose, 0.12, -0.06, -0.48, 0.18, 0, 0);
    left.at('pinch', -0.12, -0.06, -0.48, 0.95, 0.35, 0);
  }
  return { group, right, left, clear, warmup };
}
