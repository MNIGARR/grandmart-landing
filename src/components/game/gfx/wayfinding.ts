/**
 * Giriş və kassa zonasının yönləndirməsi: giriş/çıxış zolaqlarını ayıran məhəccər, yerdəki oxlar
 * və kassalar üstündəki asma "KASSALAR" lövhələri.
 */
import * as THREE from 'three';
import type { Kit } from './kit';
import { CHECKOUT } from '@/data/game';
import { DIVIDER, DOOR_MID, LANES, LANE_IN, LANE_OUT } from './layout';
import { hangingSign } from './signs';

/** iki sıra çevron: yuxarı baxır (şimala); döşəməyə yatırılır */
function chevrons(k: Kit, color: string) {
  return k.canvasTex(128, 192, (g) => {
    g.fillStyle = color;
    for (const y of [20, 104]) {
      g.beginPath();
      g.moveTo(64, y); g.lineTo(118, y + 52); g.lineTo(118, y + 78); g.lineTo(64, y + 26); g.lineTo(10, y + 78); g.lineTo(10, y + 52);
      g.closePath();
      g.fill();
    }
  });
}

export function buildWayfinding(k: Kit) {
  const { S } = k;
  const steel = k.mat('#b9c0c3', { metalness: 0.9, roughness: 0.28, env: 1 });

  /* ---------- yerdəki oxlar: yaşıl içəri (şimal), qırmızı çölə (cənub) ---------- */
  const flat = (color: string, x: number, z: number, south: boolean) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 1.05), new THREE.MeshBasicMaterial({ map: chevrons(k, color), transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false }));
    m.rotation.set(-Math.PI / 2, 0, south ? Math.PI : 0);
    m.position.set(x, 0.013, z);
    m.renderOrder = 3;
    S.add(m);
  };
  for (const z of [14.5, 13.3]) {
    flat('#1c9c46', LANE_IN, z, false);
    flat('#d71920', LANE_OUT, z, true);
  }

  /* ---------- zolaq ayıran məhəccər: polad dirəklər və iki boru ---------- */
  const len = DIVIDER.z1 - DIVIDER.z0;
  const posts = [DIVIDER.z0, DIVIDER.z0 + len / 2, DIVIDER.z1];
  posts.forEach((z) => {
    k.sbox(0.05, 1.0, 0.05, steel, DOOR_MID, 0.5, z);
    k.sbox(0.3, 0.025, 0.3, steel, DOOR_MID, 0.0125, z);
    k.sbox(0.09, 0.05, 0.09, steel, DOOR_MID, 1.0, z);
  });
  for (const y of [0.92, 0.55]) k.sbox(0.03, 0.03, len, steel, DOOR_MID, y, DIVIDER.z0 + len / 2);

  /* ---------- "KASSALAR": alıcıların gəldiyi şimal tərəfə və girişdən baxanda şərq tərəfə ---------- */
  const mid = (LANES[0] + LANES[2]) / 2;
  const north = CHECKOUT.z - CHECKOUT.length / 2 - 1.6;
  hangingSign(k, { text: 'KASSALAR', w: 6.2, h: 0.8, x: mid, y: 3.35, z: north, ry: 0 });
  hangingSign(k, { text: 'KASSALAR', w: 1.9, h: 0.6, x: LANES[2] + 2.2, y: 3.4, z: CHECKOUT.z - 1.4, ry: Math.PI / 2 });
  k.flush();
}
