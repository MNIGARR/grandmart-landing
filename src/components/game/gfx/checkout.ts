/**
 * Kassa: piştaxta, hərəkət edən konveyer lenti, barkod skaneri, POS ekranı, ödəniş terminalı, kassa siyirtməsi,
 * kağız torbalar və kassir. Yerli koordinat: x – piştaxta boyu, −x – növbəyə doğru, y – yuxarı.
 */
import * as THREE from 'three';
import { FONT, type Kit } from './kit';
import { buildCashier, type Cashier } from './characters';
import { TILL_X, PAD } from './layout';
import { CHECKOUT } from '@/data/game';
import { softGlow } from './textures';
import { laneFlag } from './signs';

// Piştaxtanın yerli +x oxu dünyada şimala (−z) gedir: növbə və lentin başlanğıcı cənub ucundadır, kassir qərbdə, müştəri şərqdə.
const NORTH = -Math.PI / 2;
const SOUTH = Math.PI / 2;
export const BELT = { start: -1.08, scanner: -0.2, lane: 0.12, y: 1.025, seconds: 0.6 } as const;
const beltLength = 1.16;
const beltSpeed = (BELT.scanner - BELT.start) / BELT.seconds;

export interface Till {
  group: THREE.Group;
  hit: THREE.Mesh;
  cashier: Cashier;
  /** barkod oxundu: lazer və kassirin qolu hərəkət edir, POS-a sətir əlavə olunur */
  scanned: (name: string, price: string) => void;
  resetPos: () => void;
  belt: (moving: boolean) => void;
  update: (dt: number, t: number, player: THREE.Vector3) => void;
}

const num = (p: string) => {
  const n = parseFloat(p.replace(',', '.').replace(/[^\d.]/g, ''));
  return Number.isFinite(n) ? n : 0;
};

export interface TillOpts {
  /** piştaxtanın x mərkəzi */
  x?: number;
  /** kassa nömrəsi (lövhədə və ekranda) */
  n?: number;
  /** oynanan kassa: ödəniş zonası, oxlar və tıklama sahəsi yalnız burada olur; digərləri bəzəkdir */
  playable?: boolean;
}

export function buildTill(k: Kit, { x: tillX = TILL_X, n: laneNo = 2, playable = true }: TillOpts = {}): Till {
  const { S } = k;
  const till = new THREE.Group();
  till.position.set(tillX, 0, CHECKOUT.z);
  till.rotation.y = SOUTH;
  S.add(till);
  till.updateMatrixWorld(true);
  const sb = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, o?: Parameters<Kit['sbox']>[8]) => k.sbox(w, h, d, m, x, y, z, till, o);

  const body = k.mat('#e8e5dc', { roughness: 0.45, env: 0.4 });
  const bodyDark = k.mat('#33363b', { roughness: 0.4, metalness: 0.3, env: 0.5 });
  const top = k.mat('#2a2d31', { roughness: 0.22, metalness: 0.3, env: 0.9 });
  const steel = k.mat('#b9c0c3', { metalness: 0.9, roughness: 0.28, env: 1 });
  const red = k.mat('#d71920', { roughness: 0.38, env: 0.5 });
  const gold = k.mat('#ffd23f', { metalness: 0.4, roughness: 0.32, env: 0.8 });
  const plastic = k.mat('#1c1f22', { roughness: 0.35, env: 0.6 });
  const led = k.basic('#ffd9a0', { toneMapped: false });

  /* piştaxta gövdəsi */
  sb(2.6, 0.12, 0.9, bodyDark, 0, 0.06, 0); // altlıq
  sb(2.6, 0.8, 0.9, body, 0, 0.52, 0);
  sb(2.6, 0.2, 0.025, red, 0, 0.7, 0.452, { shadow: false }); // brend zolağı (alıcı tərəf)
  sb(2.6, 0.04, 0.03, gold, 0, 0.58, 0.452, { shadow: false });
  sb(2.62, 0.035, 1.0, top, 0, 0.94, 0); // üst lövhə
  sb(2.7, 0.02, 1.04, steel, 0, 0.9, 0, { shadow: false });
  sb(2.5, 0.012, 0.03, led, 0, 0.11, 0.46, { shadow: false }); // yerdə gizli işıq
  // alıcı tərəfdə dayaq/divar
  sb(0.04, 0.12, 0.9, steel, 1.31, 1.0, 0);
  sb(0.04, 0.12, 0.9, steel, -1.31, 1.0, 0);

  /* konveyer: lent + yan relslər */
  sb(1.22, 0.02, 0.56, steel, -0.58, 0.985, 0.12);
  sb(1.22, 0.07, 0.03, steel, -0.58, 1.04, -0.17);
  sb(1.22, 0.07, 0.03, steel, -0.58, 1.04, 0.41);
  sb(0.06, 0.08, 0.56, steel, -1.2, 1.01, 0.12);
  sb(0.03, 0.05, 0.03, plastic, -1.1, 1.04, -0.14);

  // Skan xətti lentə perpendikulyardır, oxuyucu şimala baxır.
  sb(0.22, 0.03, 0.4, plastic, BELT.scanner, 1.0, BELT.lane);
  sb(0.14, 0.004, 0.32, k.mat('#101a14', { roughness: 0.05, metalness: 0.6, env: 1.2 }), BELT.scanner, 1.017, BELT.lane, { shadow: false });
  sb(0.09, 0.14, 0.12, plastic, BELT.scanner, 1.07, -0.13);
  sb(0.01, 0.025, 0.09, led, BELT.scanner - 0.045, 1.09, -0.13, { shadow: false });

  // İşçi tərəfi: siyirtmə, klaviatura və printerin çıxışı kassirə (+x) baxır.
  const workZ = -0.34;
  sb(0.4, 0.08, 0.31, bodyDark, -0.29, 1, workZ);
  sb(0.015, 0.025, 0.14, steel, -0.085, 1, workZ);
  sb(0.15, 0.015, 0.3, plastic, -0.21, 1.05, workZ);
  for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) {
    sb(0.045, 0.012, 0.045, j ? body : steel, -0.24 + j * 0.058, 1.064, workZ + (i - 2) * 0.056, { shadow: false });
  }
  sb(0.18, 0.16, 0.18, plastic, 0.06, 1.04, workZ);
  sb(0.012, 0.028, 0.14, steel, 0.15, 1.08, workZ);
  sb(0.08, 0.004, 0.1, k.mat('#ffffff', { roughness: 0.9 }), 0.19, 1.095, workZ, { rz: 0.35 });

  /* ödəniş terminalı: müştəri tərəfində (+z, şərq), lentin başlanğıcında */
  sb(0.035, 0.26, 0.035, steel, -0.8, 1.11, 0.43, { shadow: false });
  const t = new THREE.Group();
  t.position.set(-0.8, 1.26, 0.43);
  t.rotation.set(-0.5, 0, 0, 'YXZ');
  till.add(t);
  const termScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.13, 0.08), new THREE.MeshBasicMaterial({
    toneMapped: false,
    map: k.canvasTex(256, 160, (c) => {
      c.fillStyle = '#0f1a2b'; c.fillRect(0, 0, 256, 160);
      c.fillStyle = '#38d977'; c.font = `800 22px ${FONT}`; c.textAlign = 'center'; c.fillText('KART / NFC', 128, 44);
      c.strokeStyle = '#ffffff'; c.lineWidth = 6; c.lineCap = 'round';
      for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(128 - 40, 110, 14 + i * 16, -0.9, 0.9); c.stroke(); }
      c.fillStyle = '#fff'; c.font = `700 16px ${FONT}`; c.fillText('Yaxınlaşdırın', 148, 122);
    })
  }));
  termScreen.position.z = 0.021;
  t.add(termScreen);
  const termBody = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.13, 0.04), plastic);
  termBody.position.y = 0.0;
  t.add(termBody);

  /* POS ekranı (kassirin qarşısında) və alıcıya baxan qiymət ekranı */
  const posCanvas = document.createElement('canvas');
  posCanvas.width = 384; posCanvas.height = 240;
  const pg = posCanvas.getContext('2d') as CanvasRenderingContext2D;
  const posTex = k.tex(posCanvas);
  const lines: { name: string; price: string }[] = [];
  const drawPos = () => {
    pg.fillStyle = '#0d1424'; pg.fillRect(0, 0, 384, 240);
    pg.fillStyle = '#d71920'; pg.fillRect(0, 0, 384, 34);
    pg.fillStyle = '#fff'; pg.font = `800 20px ${FONT}`; pg.textAlign = 'left'; pg.textBaseline = 'middle';
    pg.fillText(`MEGASTORE · KASSA ${laneNo}`, 12, 18);
    pg.font = `600 17px ${FONT}`;
    const shown = lines.slice(-5);
    shown.forEach((l, i) => {
      const y = 56 + i * 26;
      pg.fillStyle = '#cfd6e4'; pg.textAlign = 'left'; pg.fillText(l.name.length > 24 ? `${l.name.slice(0, 23)}…` : l.name, 12, y, 250);
      pg.fillStyle = '#ffd23f'; pg.textAlign = 'right'; pg.fillText(l.price, 372, y);
    });
    if (!lines.length) { pg.fillStyle = '#6b7690'; pg.textAlign = 'center'; pg.fillText('Məhsulları lentə qoyun', 192, 110); }
    pg.fillStyle = '#16213a'; pg.fillRect(0, 196, 384, 44);
    pg.fillStyle = '#9fb0d0'; pg.textAlign = 'left'; pg.font = `700 16px ${FONT}`; pg.fillText(`${lines.length} məhsul`, 12, 218);
    const total = lines.reduce((s, l) => s + num(l.price), 0);
    pg.fillStyle = '#38d977'; pg.textAlign = 'right'; pg.font = `800 26px ${FONT}`; pg.fillText(`${total.toFixed(2)} ₼`, 372, 218);
    posTex.needsUpdate = true;
  };
  drawPos();
  const posMount = new THREE.Group();
  posMount.position.set(-0.48, 1.36, workZ);
  posMount.rotation.set(-0.18, SOUTH, 0, 'YXZ');
  till.add(posMount);
  const mon = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.25, 0.03), plastic);
  mon.castShadow = true;
  posMount.add(mon);
  const monScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.35, 0.219), new THREE.MeshBasicMaterial({ map: posTex, toneMapped: false }));
  monScreen.position.z = 0.0166;
  posMount.add(monScreen);
  sb(0.04, 0.31, 0.04, steel, -0.48, 1.16, workZ);
  const cust = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.212), new THREE.MeshBasicMaterial({ map: posTex, toneMapped: false }));
  const custMount = new THREE.Group();
  custMount.position.set(-0.2, 1.38, 0.43);
  custMount.rotation.set(-0.14, 0, 0, 'YXZ');
  till.add(custMount);
  const custBody = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.25, 0.03), plastic);
  custMount.add(custBody);
  cust.position.z = 0.0166;
  custMount.add(cust);
  sb(0.04, 0.4, 0.04, steel, -0.2, 1.16, 0.43, { shadow: false });

  /* torbalar */
  const kraft = k.mat('#b98a55', { roughness: 0.95, env: 0.1 });
  const kraftIn = k.mat('#6b4a2a', { roughness: 1 });
  [0.95, 1.2].forEach((x, i) => {
    sb(0.28, 0.34, 0.2, kraft, x, 1.17, 0.12 + (i ? 0.03 : 0), { ry: i ? 0.3 : 0 });
    sb(0.24, 0.02, 0.16, kraftIn, x, 1.345, 0.12 + (i ? 0.03 : 0), { ry: i ? 0.3 : 0, shadow: false });
  });

  // Lentə giriş və paketləmə sahəsi
  for (const side of [-1, 1]) {
    const extension = CHECKOUT.length / 2 - 1.35;
    const x = side * (1.35 + extension / 2);
    sb(extension, 0.92, 0.9, body, x, 0.46, 0);
    sb(extension, 0.07, 1.04, top, x, 0.955, 0);
  }

  /* nömrə lövhəsi: növbə tərəfində (cənub ucu), hər iki üzü oxunur */
  laneFlag(k, till, laneNo, -CHECKOUT.length / 2 + 0.15, 2.95);

  /* tıklama sahəsi */
  const hit = new THREE.Mesh(new THREE.BoxGeometry(CHECKOUT.length, 1.8, 1.1), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.set(0, 0.9, 0);
  hit.userData.index = -1;
  if (playable) till.add(hit);

  /* lent: üstündəki dəyişən nişanlar */
  const beltTex = k.canvasTex(64, 256, (c) => {
    c.fillStyle = '#1a1b1d'; c.fillRect(0, 0, 64, 256);
    for (let y = 0; y < 256; y += 64) { c.fillStyle = '#26282b'; c.fillRect(0, y, 64, 7); c.fillStyle = '#0f1011'; c.fillRect(0, y + 7, 64, 2); }
    c.fillStyle = '#ffd23f'; c.fillRect(0, 0, 3, 256); c.fillRect(61, 0, 3, 256);
  });
  beltTex.wrapS = beltTex.wrapT = THREE.RepeatWrapping;
  beltTex.repeat.set(1, 1);
  const beltMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.52, beltLength), new THREE.MeshStandardMaterial({ map: beltTex, roughness: 0.85, metalness: 0, envMap: k.env, envMapIntensity: 0.15 }));
  beltMesh.rotation.x = -Math.PI / 2;
  beltMesh.rotation.z = -Math.PI / 2; // teksturanın +v istiqaməti lentin +x istiqamətidir
  beltMesh.position.set(-beltLength / 2, 0.997, BELT.lane);
  beltMesh.receiveShadow = true;
  till.add(beltMesh);

  /* lazer və skaner parıltısı */
  const laser = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.006, 0.34), new THREE.MeshBasicMaterial({ color: k.srgb('#ff3030'), toneMapped: false }));
  laser.position.set(BELT.scanner, BELT.y, BELT.lane);
  laser.visible = false;
  till.add(laser);
  const beam = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.34), new THREE.MeshBasicMaterial({ map: softGlow(k, 'rgba(255,60,60,1)'), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0, toneMapped: false }));
  beam.rotation.x = -Math.PI / 2;
  beam.position.set(BELT.scanner, BELT.y + 0.005, BELT.lane);
  till.add(beam);

  /* ödəniş zonası: yerdə parlaq sarı pad */
  const padW = PAD.x1 - PAD.x0, padD = PAD.z1 - PAD.z0;
  const pad = new THREE.Mesh(new THREE.PlaneGeometry(padW, padD), new THREE.MeshBasicMaterial({
    transparent: true, depthWrite: false, toneMapped: false, opacity: 0.9,
    map: k.canvasTex(256, 432, (c) => {
      c.clearRect(0, 0, 256, 432);
      c.fillStyle = 'rgba(255,210,63,.22)'; c.fillRect(0, 0, 256, 432);
      c.strokeStyle = '#ffd23f'; c.lineWidth = 8; c.strokeRect(6, 6, 244, 420);
      c.strokeStyle = 'rgba(255,255,255,.65)'; c.lineWidth = 2; c.strokeRect(16, 16, 224, 400);
      c.save(); c.translate(128, 216); c.rotate(Math.PI);
      c.fillStyle = 'rgba(255,210,63,.9)'; c.font = `900 38px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('KASSA', 0, 0); c.restore();
    })
  }));
  pad.rotation.x = -Math.PI / 2;
  pad.position.set((PAD.x0 + PAD.x1) / 2, 0.011, (PAD.z0 + PAD.z1) / 2);
  pad.renderOrder = 3;
  if (playable) S.add(pad);
  // yerdə oxlar
  const arrows = k.canvasTex(128, 128, (c) => {
    c.fillStyle = '#ffd23f';
    c.beginPath(); c.moveTo(64, 10); c.lineTo(116, 66); c.lineTo(88, 66); c.lineTo(88, 118); c.lineTo(40, 118); c.lineTo(40, 66); c.lineTo(12, 66); c.closePath(); c.fill();
  });
  const arrowMat = new THREE.MeshBasicMaterial({ map: arrows, transparent: true, opacity: 0.8, depthWrite: false, toneMapped: false });
  const arrowMeshes = [0.5, 1.25].map((offset) => {
    const a = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.6), arrowMat);
    a.rotation.set(-Math.PI / 2, 0, Math.PI);
    a.position.set((PAD.x0 + PAD.x1) / 2, 0.012, PAD.z0 - offset);
    a.renderOrder = 3;
    if (playable) S.add(a);
    return a;
  });

  /* kassir (bəzək kassalarında danışmır, vaxtaşırı özü skan edir) */
  const cashier = buildCashier(k, { talk: playable, look: laneNo === 1 ? 'CashierF2' : laneNo === 3 ? 'CashierM' : 'CashierF' });
  cashier.group.position.set(0.35, 0, -0.82);
  cashier.group.rotation.y = NORTH;
  till.add(cashier.group);

  let pulse = 0;
  let beltOn = false;
  let near = 0;
  let idle = 1.5 + laneNo * 1.7;
  return {
    group: till,
    hit,
    cashier,
    scanned(name, price) {
      pulse = 0.45;
      lines.push({ name, price });
      drawPos();
    },
    resetPos() { lines.length = 0; drawPos(); },
    belt(moving) { beltOn = moving; },
    update(dt, t, player) {
      if (!playable) {
        idle -= dt;
        if (idle <= 0) { pulse = 0.45; idle = 3.5 + Math.random() * 4.5; }
      }
      if (pulse > 0) {
        pulse = Math.max(0, pulse - dt);
        const kk = 1 - pulse / 0.45;
        laser.visible = pulse > 0.04 && Math.floor(kk * 8) % 2 === 0;
        (beam.material as THREE.MeshBasicMaterial).opacity = laser.visible ? 0.5 : 0;
        cashier.update(dt, t, player, kk);
      } else {
        laser.visible = false;
        (beam.material as THREE.MeshBasicMaterial).opacity = 0;
        cashier.update(dt, t, player, 0);
      }
      if (beltOn) beltTex.offset.y = (beltTex.offset.y - dt * beltSpeed / beltLength) % 1;
      if (!playable) return;
      // yaxınlaşanda pad nəbz vurur, oxlar sürüşür
      const d = player.distanceTo(pad.position);
      near = d < 5 ? 1 : 0;
      (pad.material as THREE.MeshBasicMaterial).opacity = 0.7 + Math.sin(t * 3) * 0.2 * (near ? 1 : 0.5);
      arrowMeshes.forEach((a, i) => { (a.material as THREE.MeshBasicMaterial).opacity = 0.45 + 0.4 * Math.max(0, Math.sin(t * 3.4 - i * 1.4)); });
    }
  };
}
