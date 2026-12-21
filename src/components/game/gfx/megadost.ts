import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { BufferGeometryUtils } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { FONT, type Kit } from './kit';

const V = THREE.Vector3;
const rightAngle = Math.PI / 2;
const up = new V(0, 1, 0);

// Each rigid section shares one draw per finish. Move only the head and eyes.
function parts(parent: THREE.Group) {
  const batches = new Map<THREE.Material, THREE.BufferGeometry[]>();
  function append(shape: THREE.BufferGeometry, finish: THREE.Material, x: number, y: number, z: number) {
    const geo = shape.index ? shape.toNonIndexed() : shape;
    if (geo !== shape) shape.dispose();
    geo.translate(x, y, z);
    const list = batches.get(finish) ?? [];
    list.push(geo);
    batches.set(finish, list);
  }
  function panel(
    m: THREE.Material,
    w: number,
    h: number,
    d: number,
    r: number,
    x: number,
    y: number,
    z: number,
    tilt = 0,
    lean = 0,
  ) {
    const geo = r > 0 ? new RoundedBoxGeometry(w, h, d, r > 0.08 ? 4 : 1, r) : new THREE.BoxGeometry(w, h, d);
    geo.rotateX(tilt);
    geo.rotateZ(lean);
    append(geo, m, x, y, z);
  }
  function ball(m: THREE.Material, x: number, y: number, z: number, w: number, h = w, d = w) {
    append(new THREE.SphereGeometry(1, 16, 10).scale(w, h, d), m, x, y, z);
  }
  function tube(m: THREE.Material, a: THREE.Vector3, b: THREE.Vector3, r1: number, r2 = r1, sides = 18) {
    const delta = b.clone().sub(a),
      p = a.clone().lerp(b, 0.5);
    const geo = new THREE.CylinderGeometry(r2, r1, delta.length(), sides);
    geo.applyMatrix4(
      new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(up, delta.normalize())),
    );
    append(geo, m, p.x, p.y, p.z);
  }
  function join() {
    for (const [m, list] of batches) {
      const g = BufferGeometryUtils.mergeBufferGeometries(list);
      list.forEach((q) => q.dispose());
      const mesh = new THREE.Mesh(g, m);
      mesh.receiveShadow = true;
      parent.add(mesh);
    }
    batches.clear();
  }
  return { append, panel, ball, tube, join };
}

export function buildMegaDost(k: Kit) {
  const base = new THREE.Group(),
    head = new THREE.Group();
  const ivory = k.mat('#f6f6f3', { roughness: 0.24, metalness: 0.15, env: 0.84 });
  const red = k.mat('#d5091a', { roughness: 0.22, metalness: 0.32, env: 0.92 });
  const frame = k.mat('#262431', { roughness: 0.47, metalness: 0.32, env: 0.6 });
  const bearing = k.mat('#97959f', { roughness: 0.3, metalness: 0.89, env: 1 });
  const led = k.basic('#ffcf19', { toneMapped: false });
  const face = k.mat('#100f18', { roughness: 0.16, metalness: 0.42, env: 0.26 });
  const b = parts(base),
    h = parts(head);
  base.add(head);
  head.position.set(0, 1.637, 0);
  // Shell, elastomer seal and smoked faceplate.
  h.panel(ivory, 0.672, 0.492, 0.45, 0.203, 0, 0, 0);
  h.panel(frame, 0.597, 0.352, 0.21, 0.104, 0, -0.009, 0.124);
  h.panel(face, 0.576, 0.332, 0.19, 0.094, 0, -0.009, 0.143);
  h.panel(red, 0.148, 0.061, 0.038, 0.016, 0, 0.196, 0.166, -0.5);
  for (const s of [-1, 1]) {
    h.panel(ivory, 0.057, 0.011, 0.009, 0.004, s * 0.022, 0.199, 0.191, 0, s * 0.55);
    h.panel(ivory, 0.01, 0.036, 0.009, 0.003, s * 0.043, 0.197, 0.193, -0.5);
    h.tube(frame, new V(s * 0.298, 0, 0), new V(s * 0.344, 0, 0), 0.149);
    h.tube(red, new V(s * 0.338, 0, 0), new V(s * 0.389, 0, 0), 0.144, 0.119, 30);
    h.tube(bearing, new V(s * 0.389, 0, 0), new V(s * 0.392, 0, 0), 0.102, 0.102, 28);
    h.tube(red, new V(s * 0.392, 0, 0), new V(s * 0.4, 0, 0), 0.081, 0.078, 28);
    h.append(new THREE.TorusGeometry(0.091, 0.011, 7, 28).rotateY(rightAngle), led, s * 0.395, 0, 0);
    h.tube(led, new V(s * 0.353, 0.1, -0.026), new V(s * 0.356, 0.186, -0.027), 0.013, 0.009);
    h.ball(led, s * 0.356, 0.186, -0.027, 0.01);
    for (let j = -2; j <= 2; j++)
      h.panel(frame, 0.004, 0.049 - 0.005 * Math.abs(j), 0.006, 0, s * 0.401, 0.004, j * 0.014);
    h.ball(frame, s * 0.16, -0.198, 0.133, 0.008);
  }
  // Stereo cameras, microphone and an illuminated smile.
  h.ball(frame, 0, 0.121, 0.236, 0.012, 0.012, 0.004);
  h.ball(bearing, 0.002, 0.123, 0.24, 0.004);
  for (let i = -3; i <= 3; i++) h.ball(frame, i * 0.011, -0.197, 0.154, 0.0027);
  const eyes = new THREE.Group();
  head.add(eyes);
  eyes.position.set(0, 0.004, 0.242);
  const lights = parts(eyes);
  for (const s of [-1, 1]) {
    lights.append(new THREE.TorusGeometry(0.057, 0.0115, 7, 22, Math.PI), led, s * 0.124, 0, 0);
    for (const end of [-1, 1]) lights.ball(led, s * 0.124 + end * 0.057, 0, 0, 0.0114);
  }
  lights.join();
  const smile = new THREE.Shape();
  smile.moveTo(-0.067, -0.04);
  smile.quadraticCurveTo(0, -0.062, 0.067, -0.04);
  smile.bezierCurveTo(0.051, -0.112, -0.051, -0.112, -0.067, -0.04);
  h.append(new THREE.ShapeGeometry(smile, 16), led, 0, 0, 0.241);
  h.join();
  // Segmented neck and load-bearing spine.
  b.tube(frame, new V(0, 0.68, 0), new V(0, 1.46, 0), 0.147, 0.101);
  for (const y of [0.765, 0.818, 0.869, 1.362, 1.399])
    b.tube(bearing, new V(0, y, 0), new V(0, y + 0.015, 0), y > 1.3 ? 0.116 : 0.173);
  b.panel(frame, 0.414, 0.237, 0.317, 0.086, 0, 0.72, 0);
  b.panel(ivory, 0.458, 0.159, 0.345, 0.074, 0, 0.716, 0);
  b.panel(red, 0.477, 0.113, 0.346, 0.051, 0, 0.895, 0);
  b.panel(led, 0.423, 0.015, 0.312, 0.007, 0, 0.843, 0);
  b.panel(ivory, 0.582, 0.429, 0.416, 0.153, 0, 1.126, 0);
  b.panel(red, 0.292, 0.062, 0.269, 0.03, 0, 1.326, 0);
  // Gasketed glass touchscreen, slight back tilt.
  b.panel(frame, 0.514, 0.327, 0.087, 0.04, 0, 1.118, 0.206, -0.185);
  b.panel(bearing, 0.493, 0.306, 0.033, 0.015, 0, 1.122, 0.24, -0.185);
  b.panel(face, 0.488, 0.302, 0.026, 0.012, 0, 1.123, 0.248, -0.185);
  for (let j = -4; j <= 4; j++) b.panel(frame, 0.006, 0.021, 0.01, 0.002, j * 0.012, 0.893, 0.175);
  for (const s of [-1, 1]) {
    const x = s * 0.153;
    const hip = new V(s * 0.121, 0.684, 0),
      knee = new V(x, 0.404, 0.032),
      ankle = new V(s * 0.173, 0.151, -0.008);
    b.ball(frame, hip.x, hip.y, hip.z, 0.127);
    b.tube(red, hip, hip.clone().lerp(knee, 0.28), 0.116, 0.111);
    b.tube(ivory, hip.clone().lerp(knee, 0.26), knee, 0.12, 0.086);
    b.ball(frame, x, 0.403, 0.032, 0.104);
    b.ball(red, x, 0.413, 0.103, 0.091, 0.08, 0.053);
    b.tube(bearing, knee, ankle, 0.077, 0.063);
    b.tube(ivory, knee.clone().lerp(ankle, 0.21), ankle, 0.118, 0.135);
    b.panel(red, 0.04, 0.142, 0.025, 0.011, x + s * 0.079, 0.246, 0.095, 0.22, -s * 0.13);
    b.panel(frame, 0.246, 0.073, 0.358, 0.034, s * 0.175, 0.049, 0.04);
    b.panel(led, 0.248, 0.016, 0.359, 0.007, s * 0.175, 0.076, 0.04);
    b.panel(red, 0.245, 0.137, 0.35, 0.057, s * 0.175, 0.142, 0.04);
    b.panel(ivory, 0.205, 0.107, 0.203, 0.052, s * 0.175, 0.173, 0.088);
    b.panel(frame, 0.099, 0.014, 0.01, 0.004, s * 0.175, 0.128, 0.215);
    const shoulder = new V(s * 0.294, 1.227, 0),
      elbow = new V(s * 0.411, 1.008, 0.032);
    const raised = s < 0;
    const wrist = raised ? new V(-0.432, 1.231, 0.26) : new V(0.416, 0.778, 0.148);
    b.ball(frame, shoulder.x, shoulder.y, 0, 0.122);
    b.tube(frame, shoulder, elbow, 0.091, 0.072);
    b.tube(ivory, shoulder.clone().lerp(elbow, 0.18), elbow.clone().lerp(shoulder, 0.18), 0.11, 0.087);
    b.ball(ivory, s * 0.318, 1.238, 0, 0.14, 0.125, 0.135);
    b.ball(red, s * 0.36, 1.281, -0.01, 0.111, 0.086, 0.129);
    b.ball(frame, elbow.x, elbow.y, elbow.z, 0.091);
    b.tube(bearing, elbow, elbow.clone().add(new V(s * 0.101, 0, 0)), 0.054);
    b.tube(red, elbow, elbow.clone().lerp(wrist, 0.38), 0.083, 0.087);
    b.tube(ivory, elbow.clone().lerp(wrist, 0.24), wrist, 0.092, 0.078);
    b.tube(led, elbow.clone().lerp(wrist, 0.84), elbow.clone().lerp(wrist, 0.89), 0.082);
    b.tube(frame, elbow.clone().lerp(wrist, 0.91), wrist, 0.082);
    b.ball(frame, wrist.x, wrist.y, wrist.z, 0.068);
  }
  // One articulated thumbs-up, one hand resting by the hip.
  b.panel(frame, 0.126, 0.143, 0.118, 0.046, -0.424, 1.29, 0.279);
  b.panel(ivory, 0.072, 0.135, 0.116, 0.033, -0.479, 1.291, 0.274);
  b.tube(frame, new V(-0.453, 1.326, 0.278), new V(-0.472, 1.444, 0.281), 0.031, 0.024);
  b.tube(ivory, new V(-0.464, 1.378, 0.28), new V(-0.472, 1.449, 0.281), 0.029, 0.022);
  b.ball(ivory, -0.472, 1.449, 0.281, 0.022);
  b.panel(frame, 0.123, 0.103, 0.11, 0.036, 0.409, 0.723, 0.156);
  b.panel(ivory, 0.127, 0.106, 0.072, 0.034, 0.414, 0.726, 0.19);
  for (let i = 0; i < 4; i++) {
    b.panel(red, 0.099, 0.03, 0.043, 0.014, -0.404, 1.343 - i * 0.033, 0.335, 0, -0.08);
    b.panel(red, 0.024, 0.072, 0.038, 0.011, 0.369 + i * 0.027, 0.658, 0.185, 0.24);
    b.ball(frame, 0.369 + i * 0.027, 0.628, 0.173, 0.012, 0.018, 0.018);
  }
  b.panel(red, 0.04, 0.084, 0.041, 0.018, 0.344, 0.696, 0.194, 0.04, -0.26);
  b.join();
  const map = k.canvasTex(768, 448, () => {});
  const ctx = (map.image as HTMLCanvasElement).getContext('2d')!;
  const display = k.add(
    new THREE.Mesh(new THREE.PlaneGeometry(0.451, 0.263), k.basic('#fff', { map, toneMapped: false })),
    0,
    1.126,
    0.263,
    base,
  );
  display.rotation.x = -0.185;
  function readout(title: string, detail: string, footer: string) {
    const bg = ctx.createLinearGradient(0, 0, 768, 448);
    bg.addColorStop(0, '#183f41');
    bg.addColorStop(1, '#061d26');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 768, 448);
    ctx.fillStyle = '#6cf3bb';
    ctx.beginPath();
    ctx.arc(56, 58, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = '800 36px ' + FONT;
    ctx.fillText('MegaDost', 83, 70);
    ctx.font = '700 23px ' + FONT;
    ctx.fillStyle = '#ade0e1';
    ctx.textAlign = 'right';
    ctx.fillText('MEGASTORE', 723, 69);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#fff';
    ctx.font = '800 58px ' + FONT;
    ctx.fillText(title, 45, 177, 678);
    ctx.fillStyle = '#c6e2dd';
    ctx.font = '600 34px ' + FONT;
    ctx.fillText(detail, 45, 246, 680);
    ctx.fillStyle = '#ffdc57';
    ctx.beginPath();
    ctx.roundRect(42, 299, 684, 107, 27);
    ctx.fill();
    ctx.fillStyle = '#102531';
    ctx.font = '800 39px ' + FONT;
    ctx.fillText(footer, 78, 367, 598);
    map.needsUpdate = true;
  }
  function update(dt: number, t: number, angle: number, close: boolean, reduce: boolean) {
    const a = 1 - Math.exp(-dt * 4.5);
    head.rotation.y += ((reduce ? 0 : Math.max(-0.54, Math.min(0.54, angle))) - head.rotation.y) * a;
    head.rotation.z = reduce ? 0 : Math.sin(t * 1.8) * 0.018;
    head.rotation.x = reduce ? 0 : Math.cos(t * 1.37) * 0.022 - (close ? 0.035 : 0);
    eyes.scale.y = reduce ? 1 : Math.min(1, 0.055 + Math.abs((t % 4.72) - 2.36) * 11);
  }
  return { base, readout, update };
}
