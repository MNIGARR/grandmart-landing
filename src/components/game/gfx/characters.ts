/**
 * Personajlar: kassir (oynaqlı 3D model, göz qırpma, baxış izləmə, skan hərəkəti) və
 * kassanın yanında növbədə duran maskotlar (kadr-kadr animasiya, oyunçuya dönür, yaxınlaşanda salamlayır).
 */
import * as THREE from 'three';
import { SkeletonUtils } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { FONT, type Kit } from './kit';
import { softGlow } from './textures';
import type { StaffLook } from './staffModels';
import { MASCOTS } from '@/lib/mascot';

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** Nitq balonu: mətn dəyişəndə canvas yenidən çəkilir */
function makeBubble(k: Kit, w: number, h: number) {
  const W = 512, H = Math.round((512 * h) / w);
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d') as CanvasRenderingContext2D;
  const tex = k.tex(c);
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false, opacity: 0 });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  mesh.renderOrder = 10;
  let current = '';
  const set = (text: string) => {
    if (text === current) return;
    current = text;
    g.clearRect(0, 0, W, H);
    g.shadowColor = 'rgba(0,0,0,.25)'; g.shadowBlur = 14; g.shadowOffsetY = 4;
    g.fillStyle = '#fff';
    g.beginPath(); g.roundRect(10, 8, W - 20, H - 52, 30); g.fill();
    g.beginPath(); g.moveTo(W / 2 - 22, H - 46); g.lineTo(W / 2, H - 12); g.lineTo(W / 2 + 22, H - 46); g.fill();
    g.shadowColor = 'transparent';
    g.fillStyle = '#221716'; g.textAlign = 'center'; g.textBaseline = 'middle';
    let size = 40;
    let lines: string[] = [];
    do {
      g.font = `800 ${size}px ${FONT}`;
      lines = [];
      let cur = '';
      for (const word of text.split(' ')) {
        const t = cur ? `${cur} ${word}` : word;
        if (g.measureText(t).width > W - 80 && cur) { lines.push(cur); cur = word; } else cur = t;
      }
      lines.push(cur);
      size -= 3;
    } while (lines.length * (size + 12) > H - 70 && size > 16);
    const lh = size + 14;
    lines.forEach((ln, i) => g.fillText(ln, W / 2, 8 + (H - 52) / 2 + (i - (lines.length - 1) / 2) * lh, W - 60));
    tex.needsUpdate = true;
  };
  return { mesh, set, mat };
}

export interface Cashier {
  group: THREE.Group;
  /** skan vaxtı barmaq-qol hərəkəti: 0..1 */
  update: (dt: number, t: number, player: THREE.Vector3, scan: number) => void;
  wave: () => void;
  say: (text: string) => void;
}

export interface CashierOpts {
  /** köynəkdəki nişan yazısı */
  role?: string;
  /** nitq balonu: yaxınlaşanda salamlayır (standart: bəli) */
  talk?: boolean;
  /** ilk balon mətni */
  greeting?: string;
  /** real modeldəki sima (staff.glb); model yüklənməyibsə nəzərə alınmır */
  look?: StaffLook;
}

function findMesh(root: THREE.Object3D, name: RegExp): THREE.Mesh | null {
  const list: THREE.Mesh[] = [];
  root.traverse((n) => { if ((n as THREE.Mesh).isMesh && name.test(n.name)) list.push(n as THREE.Mesh); });
  return list[0] ?? null;
}

/** Ad nişanı: ağ kart, qırmızı zolaq */
function badgeMaterial(k: Kit, role: string) {
  return new THREE.MeshStandardMaterial({
    roughness: 0.45,
    map: k.canvasTex(128, 64, (c) => {
      c.fillStyle = '#fff'; c.fillRect(0, 0, 128, 64);
      c.fillStyle = '#d71920'; c.fillRect(0, 0, 128, 16);
      c.fillStyle = '#221716'; c.font = `800 26px ${FONT}`; c.textAlign = 'center'; c.fillText(role, 64, 52, 120);
    })
  });
}

/**
 * Real insan modeli (staff.glb): skeletin sümükləri prosedur hərəkət etdirilir.
 * Model +z-yə baxır, +x – personajın sol tərəfidir (Blender-dəki `_l` sümükləri).
 */
function buildRealCashier(k: Kit, src: THREE.Object3D, role: string, talk: boolean, greeting: string): Cashier {
  const g = new THREE.Group();
  const model = SkeletonUtils.clone(src) as THREE.Object3D;
  model.position.set(0, 0, 0);
  model.rotation.set(0, 0, 0);
  g.add(model);
  model.traverse((node) => {
    const mat = (node as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
    if (!mat || mat.envMap) return;
    // materiallar klonlar arasında paylaşılır: bir dəfə kifayətdir
    mat.envMap = k.env;
    mat.envMapIntensity = 0.3;
    mat.needsUpdate = true;
  });
  g.updateMatrixWorld(true);

  /* sümüklər: hər hərəkət valideynin rest-fəzasındakı ox ətrafında rest-pozaya əlavə olunur */
  interface Joint { bone: THREE.Object3D; rest: THREE.Quaternion; ax: [THREE.Vector3, THREE.Vector3, THREE.Vector3] }
  const pq = new THREE.Quaternion();
  const joint = (name: string): Joint | null => {
    const bone = model.getObjectByName(name);
    if (!bone || !bone.parent) return null;
    bone.parent.getWorldQuaternion(pq).invert();
    const axis = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).applyQuaternion(pq).normalize();
    return { bone, rest: bone.quaternion.clone(), ax: [axis(1, 0, 0), axis(0, 1, 0), axis(0, 0, 1)] };
  };
  const J = {
    spine1: joint('spine_01'), spine3: joint('spine_03'), neck: joint('neck_01'), head: joint('head'),
    upL: joint('upperarm_l'), loL: joint('lowerarm_l'), upR: joint('upperarm_r'), loR: joint('lowerarm_r')
  };
  const qa = new THREE.Quaternion();
  /** sümüyü rest-pozaya qaytarır və model fəzasının oxları ətrafında fırladır: əvvəl z, sonra x (əyilmə), sonra y (dönmə) */
  const pose = (j: Joint | null, x: number, y = 0, z = 0) => {
    if (!j) return;
    j.bone.quaternion.copy(j.rest);
    if (z) j.bone.quaternion.premultiply(qa.setFromAxisAngle(j.ax[2], z));
    if (x) j.bone.quaternion.premultiply(qa.setFromAxisAngle(j.ax[0], x));
    if (y) j.bone.quaternion.premultiply(qa.setFromAxisAngle(j.ax[1], y));
  };

  /* ad nişanı: köynəyin sinə hissəsinə yapışır və gövdə ilə hərəkət edir */
  const wp = new THREE.Vector3();
  const neckY = J.neck ? J.neck.bone.getWorldPosition(wp).y : 1.4;
  const headY = J.head ? J.head.bone.getWorldPosition(wp).y : 1.5;
  const shirt = findMesh(model, /polo|shirt/i);
  if (shirt && J.spine3) {
    const bx = -0.085, by = neckY - 0.17;
    const pos = shirt.geometry.getAttribute('position') as THREE.BufferAttribute;
    const v = new THREE.Vector3();
    let front = -Infinity;
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(shirt.matrixWorld);
      if (Math.abs(v.x - bx) < 0.03 && Math.abs(v.y - by) < 0.03 && v.z > front) front = v.z;
    }
    if (front > 0) {
      const badge = new THREE.Mesh(new THREE.PlaneGeometry(0.075, 0.035), badgeMaterial(k, role));
      const spine = J.spine3.bone;
      badge.position.copy(spine.worldToLocal(v.set(bx, by, front + 0.006)));
      badge.quaternion.copy(spine.getWorldQuaternion(pq).invert());
      spine.add(badge);
    }
  }

  const bubble = makeBubble(k, 1.1, 0.42);
  bubble.mesh.position.set(0, headY + 0.62, 0.15);
  if (talk) g.add(bubble.mesh);
  bubble.set(greeting);
  let say = greeting;
  let waveT = 0;
  let lookYaw = 0, lookPitch = 0;
  const v = new THREE.Vector3();
  const phase = Math.random() * 10;

  return {
    group: g,
    wave() { waveT = 1.8; },
    say(text) { say = text; },
    update(dt, t, player, scan) {
      // oyunçuya baxış: baş və boyun (±55°), gövdə bir az dönür
      g.updateWorldMatrix(true, false);
      g.worldToLocal(v.copy(player));
      const dist = Math.hypot(v.x, v.z) * g.scale.x;
      const near = dist < 6.5;
      const ty = near ? clamp(Math.atan2(v.x, v.z), -0.95, 0.95) : Math.sin((t + phase) * 0.23) * 0.25;
      const tp = near ? clamp(-Math.atan2(player.y - headY, dist) * 0.7, -0.35, 0.3) : 0.08;
      const k1 = 1 - Math.exp(-dt * 3.5);
      lookYaw += (ty - lookYaw) * k1;
      lookPitch += (tp - lookPitch) * k1;
      // nəfəs və yüngül çəki dəyişməsi
      const br = Math.sin((t + phase) * 1.6);
      const sway = Math.sin((t + phase) * 0.37);
      pose(J.spine1, 0, lookYaw * 0.08, sway * 0.012);
      pose(J.spine3, br * 0.018, lookYaw * 0.18, 0);
      pose(J.neck, lookPitch * 0.4, lookYaw * 0.3);
      pose(J.head, lookPitch * 0.6, lookYaw * 0.45, -sway * 0.02);
      // sol qol (+x): skan zamanı lentə uzanıb qayıdır; sağ qol salam verəndə yellənir
      const s = Math.sin(Math.PI * clamp(scan, 0, 1));
      const idle = Math.sin((t + phase) * 1.3) * 0.015;
      pose(J.upL, -0.22 - s * 0.55 + idle, -s * 0.25, 0.04);
      pose(J.loL, -1.05 + s * 0.4, -0.3 - s * 0.1);
      waveT = Math.max(0, waveT - dt);
      const w = waveT > 0 ? Math.sin(Math.min(1, waveT) * Math.PI) : 0;
      const lerp = (a: number, b: number) => a + (b - a) * w;
      pose(J.upR, lerp(-0.22 - idle, -0.35), lerp(0, 0), lerp(-0.04, -2.35));
      pose(J.loR, lerp(-1.05, -0.2), lerp(0.3, 0), lerp(0, -0.55 + Math.sin(t * 11) * 0.38));
      // balon: yaxınlaşanda görünür
      if (!talk) return;
      bubble.set(say);
      const want = dist < 5.2 ? 1 : 0;
      bubble.mat.opacity += (want - bubble.mat.opacity) * (1 - Math.exp(-dt * 6));
      bubble.mesh.visible = bubble.mat.opacity > 0.02;
      bubble.mesh.lookAt(player.x, bubble.mesh.getWorldPosition(v).y, player.z);
    }
  };
}

export function buildCashier(k: Kit, { role = 'Kassir', talk = true, greeting = 'Salam! Xoş gəlmisiniz.', look = 'CashierF' }: CashierOpts = {}): Cashier {
  const real = k.staff?.get(look) ?? k.staff?.values().next().value;
  if (real) return buildRealCashier(k, real, role, talk, greeting);
  const g = new THREE.Group();
  const skin = k.mat('#efc7a0', { roughness: 0.62, env: 0.15 });
  const shirt = k.mat('#ffd23f', { roughness: 0.7, env: 0.2 });
  const vest = k.mat('#d71920', { roughness: 0.65, env: 0.2 });
  const pants = k.mat('#2a2e38', { roughness: 0.75, env: 0.15 });
  const shoe = k.mat('#f1f1f1', { roughness: 0.5, env: 0.3 });
  const hairM = k.mat('#33241b', { roughness: 0.7, env: 0.15 });
  const white = k.mat('#ffffff', { roughness: 0.3, env: 0.4 });
  const dark = k.basic('#14100e');
  const cheek = new THREE.MeshBasicMaterial({ color: k.srgb('#f09a8c'), transparent: true, opacity: 0.35, depthWrite: false });

  const m = <T extends THREE.BufferGeometry>(geo: T, mt: THREE.Material, x = 0, y = 0, z = 0, parent: THREE.Object3D = g) => {
    const mesh = new THREE.Mesh(geo, mt);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  const ell = (rx: number, ry: number, rz: number, mt: THREE.Material, x: number, y: number, z: number, parent?: THREE.Object3D) => {
    const s = m(new THREE.SphereGeometry(1, 20, 14), mt, x, y, z, parent);
    s.scale.set(rx, ry, rz);
    return s;
  };

  // ayaqlar və şalvar
  [-1, 1].forEach((s) => {
    m(new THREE.CylinderGeometry(0.058, 0.07, 0.8, 14), pants, s * 0.095, 0.47, 0);
    ell(0.062, 0.045, 0.125, shoe, s * 0.095, 0.045, 0.03);
  });
  m(new THREE.CylinderGeometry(0.17, 0.15, 0.24, 18), pants, 0, 0.95, 0);
  // gövdə: nəfəs alır
  const torso = new THREE.Group();
  torso.position.y = 1.05;
  g.add(torso);
  const body = m(new THREE.LatheGeometry([[0, 0], [0.155, 0], [0.18, 0.12], [0.205, 0.3], [0.2, 0.42], [0.15, 0.5], [0.07, 0.54], [0, 0.55]].map(([x, y]) => new THREE.Vector2(x, y)), 24), shirt, 0, 0, 0, torso);
  body.scale.z = 0.68;
  // qırmızı jilet və nişan
  const vestMesh = m(new THREE.LatheGeometry([[0, 0.02], [0.162, 0.02], [0.186, 0.12], [0.211, 0.3], [0.203, 0.4], [0.17, 0.44], [0, 0.44]].map(([x, y]) => new THREE.Vector2(x, y)), 24, 0, Math.PI * 1.1), vest, 0, 0, 0, torso);
  vestMesh.scale.z = 0.7; vestMesh.rotation.y = Math.PI * 0.45 - Math.PI * 0.55;
  const badge = new THREE.Mesh(new THREE.PlaneGeometry(0.075, 0.035), new THREE.MeshBasicMaterial({ map: k.canvasTex(128, 64, (c) => { c.fillStyle = '#fff'; c.fillRect(0, 0, 128, 64); c.fillStyle = '#d71920'; c.fillRect(0, 0, 128, 16); c.fillStyle = '#221716'; c.font = `800 26px ${FONT}`; c.textAlign = 'center'; c.fillText(role, 64, 52, 120); }) }));
  badge.position.set(-0.085, 0.36, 0.145);
  torso.add(badge);
  // yaxa və boyun
  m(new THREE.TorusGeometry(0.06, 0.016, 8, 18), white, 0, 0.55, 0.01, torso).rotation.x = Math.PI / 2;
  m(new THREE.CylinderGeometry(0.045, 0.05, 0.09, 14), skin, 0, 0.6, 0, torso);

  // baş
  const head = new THREE.Group();
  head.position.set(0, 0.74, 0);
  torso.add(head);
  ell(0.112, 0.125, 0.112, skin, 0, 0, 0, head);
  ell(0.026, 0.036, 0.018, skin, -0.113, -0.005, 0, head);
  ell(0.026, 0.036, 0.018, skin, 0.113, -0.005, 0, head);
  ell(0.017, 0.015, 0.02, skin, 0, -0.02, 0.112, head);
  // gözlər (qırpma üçün ayrıca qrup)
  const eyes: THREE.Group[] = [];
  [-1, 1].forEach((s) => {
    const eye = new THREE.Group();
    eye.position.set(s * 0.042, 0.018, 0.098);
    head.add(eye);
    ell(0.021, 0.024, 0.012, white, 0, 0, 0, eye);
    ell(0.0125, 0.0145, 0.008, dark, 0, 0, 0.007, eye);
    ell(0.004, 0.004, 0.004, new THREE.MeshBasicMaterial({ color: 0xffffff }), 0.004, 0.006, 0.014, eye);
    eyes.push(eye);
    const brow = m(new THREE.BoxGeometry(0.046, 0.01, 0.01), hairM, s * 0.044, 0.058, 0.103, head);
    brow.rotation.z = -s * 0.12;
    const blush = new THREE.Mesh(new THREE.CircleGeometry(0.022, 12), cheek);
    blush.position.set(s * 0.07, -0.032, 0.095);
    blush.lookAt(s * 0.15, -0.03, 0.3);
    head.add(blush);
  });
  // gülüş
  const smile = m(new THREE.TorusGeometry(0.036, 0.0055, 6, 16, Math.PI * 0.7), new THREE.MeshBasicMaterial({ color: k.srgb('#8a3a2c') }), 0, -0.04, 0.108, head);
  smile.rotation.z = Math.PI * 1.15;
  // saç və kepka
  const hair = m(new THREE.SphereGeometry(0.119, 22, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), hairM, 0, 0.012, -0.006, head);
  hair.rotation.x = -0.18;
  const capM = k.mat('#d71920', { roughness: 0.6, env: 0.25 });
  const cap = m(new THREE.SphereGeometry(0.128, 22, 12, 0, Math.PI * 2, 0, Math.PI * 0.46), capM, 0, 0.035, -0.004, head);
  cap.rotation.x = -0.12;
  const brim = m(new THREE.CylinderGeometry(0.1, 0.1, 0.012, 20, 1, false, -Math.PI * 0.5, Math.PI), capM, 0, 0.052, 0.1, head);
  brim.rotation.x = 0.12; brim.scale.set(1.1, 1, 0.9);
  const logo = new THREE.Mesh(new THREE.CircleGeometry(0.024, 16), new THREE.MeshBasicMaterial({ map: k.canvasTex(64, 64, (c) => { c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(32, 32, 32, 0, 7); c.fill(); c.fillStyle = '#d71920'; c.font = `900 40px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('M', 32, 35); }) }));
  logo.position.set(0, 0.105, 0.115);
  logo.rotation.x = -0.35;
  head.add(logo);

  // qollar: çiyin → dirsək → əl
  const arm = (side: number) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.215, 0.47, 0);
    torso.add(shoulder);
    ell(0.05, 0.05, 0.05, shirt, 0, 0, 0, shoulder);
    m(new THREE.CylinderGeometry(0.046, 0.04, 0.26, 12), shirt, 0, -0.14, 0, shoulder);
    const elbow = new THREE.Group();
    elbow.position.y = -0.27;
    shoulder.add(elbow);
    ell(0.037, 0.037, 0.037, skin, 0, 0, 0, elbow);
    m(new THREE.CylinderGeometry(0.036, 0.03, 0.23, 12), skin, 0, -0.12, 0, elbow);
    const hand = ell(0.036, 0.05, 0.026, skin, 0, -0.26, 0, elbow);
    void hand;
    return { shoulder, elbow };
  };
  const armR = arm(1), armL = arm(-1);
  g.scale.setScalar(1.04);

  // nitq balonu
  const bubble = makeBubble(k, 1.1, 0.42);
  bubble.mesh.position.set(0, 2.35, 0.15);
  if (talk) g.add(bubble.mesh);
  bubble.set(greeting);
  let say = greeting;
  let waveT = 0;
  let blink = 2.5, blinkT = 0;
  let lookYaw = 0, lookPitch = 0;
  const v = new THREE.Vector3();
  const base = { rShoulder: -1.0, rElbow: -0.9, lShoulder: -0.55, lElbow: -1.2 };

  return {
    group: g,
    wave() { waveT = 1.8; },
    say(text) { say = text; },
    update(dt, t, player, scan) {
      // oyunçuya baxış: baş (±55°) və az miqdarda gövdə
      g.updateWorldMatrix(true, false);
      g.worldToLocal(v.copy(player));
      const dist = Math.hypot(v.x, v.z) * g.scale.x;
      const near = dist < 6.5;
      const ty = near ? clamp(Math.atan2(v.x, v.z), -0.95, 0.95) : 0;
      const tp = near ? clamp(-Math.atan2(player.y - 1.7, dist) * 0.7, -0.35, 0.3) : 0;
      const k1 = 1 - Math.exp(-dt * 4);
      lookYaw += (ty - lookYaw) * k1;
      lookPitch += (tp - lookPitch) * k1;
      head.rotation.y = lookYaw * 0.75;
      head.rotation.x = lookPitch;
      torso.rotation.y = lookYaw * 0.25;
      // nəfəs
      const br = Math.sin(t * 1.7);
      torso.scale.set(1 + br * 0.006, 1 + br * 0.012, 1 + br * 0.006);
      torso.position.y = 1.05 + br * 0.003;
      // göz qırpma
      blink -= dt;
      if (blink <= 0) { blinkT = 0.14; blink = 2.2 + Math.random() * 3; }
      blinkT = Math.max(0, blinkT - dt);
      const sy = blinkT > 0 ? 0.08 : 1;
      eyes.forEach((e) => { e.scale.y += (sy - e.scale.y) * 0.6; });
      // qollar: sağ qol skan zamanı lentə uzanıb qayıdır; sol qol salam verəndə yellənir
      const s = Math.sin(Math.PI * clamp(scan, 0, 1));
      armR.shoulder.rotation.x = base.rShoulder - s * 0.5 + Math.sin(t * 1.3) * 0.015;
      armR.shoulder.rotation.z = -0.1 - s * 0.12;
      armR.elbow.rotation.x = base.rElbow + s * 0.4;
      waveT = Math.max(0, waveT - dt);
      const w = waveT > 0 ? Math.sin(Math.min(1, waveT) * Math.PI) : 0;
      armL.shoulder.rotation.x = base.lShoulder + (-2.5 - base.lShoulder) * w;
      armL.shoulder.rotation.z = 0.1 + (0.25 + Math.sin(t * 11) * 0.25) * w;
      armL.elbow.rotation.x = base.lElbow + (-0.3 - base.lElbow) * w;
      // balon: yaxınlaşanda görünür
      if (!talk) return;
      bubble.set(say);
      const want = dist < 5.2 ? 1 : 0;
      bubble.mat.opacity += (want - bubble.mat.opacity) * (1 - Math.exp(-dt * 6));
      bubble.mesh.visible = bubble.mat.opacity > 0.02;
      bubble.mesh.lookAt(player.x, bubble.mesh.getWorldPosition(v).y, player.z);
    }
  };
}

export interface Mascots { update: (dt: number, t: number, cam: THREE.Vector3) => void; dispose: () => void }

export function buildMascots(k: Kit, x0: number, z: number, step: number): Mascots {
  const { S } = k;
  const list = Object.values(MASCOTS);
  const base = k.mat('#25272b', { roughness: 0.4, metalness: 0.5, env: 0.7 });
  const ringM = k.basic('#ffd23f', { toneMapped: false });
  const glowTex = softGlow(k, 'rgba(255,214,120,1)');
  const shadowTex = k.canvasTex(64, 64, (c) => { const gr = c.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(0,0,0,.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(0, 0, 64, 64); }, false);
  const bubble = makeBubble(k, 1.9, 0.78);
  bubble.mesh.position.y = 2.2;
  S.add(bubble.mesh);

  interface M { mesh: THREE.Mesh; map: THREE.CanvasTexture; cols: number; rows: number; frames: number; fps: number; t: number; x: number; hello: string; glow: THREE.Mesh; cf: number }
  const ms: M[] = [];
  list.forEach((m, i) => {
    const x = x0 + i * step;
    const idle = m.idle ?? { file: 'idle', frames: 48, fps: 12 };
    const cols = 8, rows = Math.ceil(idle.frames / cols);
    // yarım ölçülü kompozit: yaddaş qənaəti (hər kadr 160×180)
    const cv = document.createElement('canvas');
    cv.width = cols * 160; cv.height = rows * 180;
    const map = k.tex(cv);
    map.generateMipmaps = false;
    map.minFilter = THREE.LinearFilter;
    map.wrapS = map.wrapT = THREE.ClampToEdgeWrapping;
    map.repeat.set(1 / cols, 1 / rows);
    const sheet = new Image();
    sheet.onload = () => { (cv.getContext('2d') as CanvasRenderingContext2D).drawImage(sheet, 0, 0, sheet.width, sheet.height, 0, 0, cv.width, cv.height); map.needsUpdate = true; };
    sheet.src = `${m.sheets}/${idle.file}.webp`;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.35), new THREE.MeshBasicMaterial({ map, transparent: true, alphaTest: 0.12, depthWrite: true, toneMapped: false }));
    mesh.position.set(x, 0.92, z);
    S.add(mesh);
    // postament: qara dairə, sarı halqa, yerə düşən kölgə
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.1, 32), base);
    pad.position.set(x, 0.05, z); pad.castShadow = true; pad.receiveShadow = true;
    S.add(pad);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.012, 6, 40), ringM);
    ring.rotation.x = Math.PI / 2; ring.position.set(x, 0.101, z);
    S.add(ring);
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, toneMapped: false, opacity: 0.8 }));
    sh.rotation.x = -Math.PI / 2; sh.position.set(x, 0.112, z);
    S.add(sh);
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.7), new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.16, toneMapped: false }));
    glow.position.set(x, 1.0, z - 0.05);
    S.add(glow);
    ms.push({ mesh, map, cols, rows, frames: idle.frames, fps: idle.fps, t: i * 1.7, x, hello: m.hello, glow, cf: -1 });
  });

  return {
    update(dt, t, cam) {
      let near: M | null = null, nd = 3.4;
      ms.forEach((m) => {
        m.t += dt;
        // irəli-geri (ping-pong) kadr dövrü
        const span = Math.max(1, m.frames - 1);
        const p = (m.t * m.fps) % (span * 2);
        const f = Math.round(p <= span ? p : span * 2 - p);
        if (f !== m.cf) {
          m.cf = f;
          const col = f % m.cols, row = Math.floor(f / m.cols);
          m.map.offset.set(col / m.cols, 1 - (row + 1) / m.rows);
        }
        const bob = Math.sin(t * 1.6 + m.x) * 0.035;
        m.mesh.position.y = 0.92 + bob;
        m.mesh.rotation.y = Math.atan2(cam.x - m.x, cam.z - m.mesh.position.z);
        m.glow.rotation.y = m.mesh.rotation.y;
        (m.glow.material as THREE.MeshBasicMaterial).opacity = 0.14 + Math.sin(t * 1.2 + m.x) * 0.03;
        const d = Math.hypot(cam.x - m.x, cam.z - m.mesh.position.z);
        if (d < nd) { nd = d; near = m; }
      });
      const want = near ? 1 : 0;
      const target = near as M | null;
      if (target) {
        bubble.set(target.hello);
        bubble.mesh.position.set(target.x, 2.18, z);
      }
      bubble.mat.opacity += (want - bubble.mat.opacity) * (1 - Math.exp(-dt * 6));
      bubble.mesh.visible = bubble.mat.opacity > 0.02;
      bubble.mesh.lookAt(cam.x, bubble.mesh.position.y, cam.z);
    },
    dispose() { ms.forEach((m) => m.map.dispose()); }
  };
}
