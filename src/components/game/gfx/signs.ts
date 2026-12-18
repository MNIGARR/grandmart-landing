/**
 * Mağaza lövhələri: asma lövhə (ağ gövdə, qırmızı-sarı zolaq), giriş/çıxış paneli, kassa nömrəsi.
 * Yazılar canvas teksturasıdır; hamısı işıqdan təsirlənməyən (basic) materialdır.
 */
import * as THREE from 'three';
import { FONT, type Kit } from './kit';

export type ArrowDir = 'left' | 'right';

const GREEN = '#168a3d';
const RED = '#d71920';
const YELLOW = '#ffd23f';
const INK = '#1c1d20';

/** mətni verilmiş eninə sığana qədər kiçildir */
function fit(g: CanvasRenderingContext2D, text: string, size: number, maxWidth: number, weight = 800) {
  let s = size;
  g.font = `${weight} ${s}px ${FONT}`;
  while (g.measureText(text).width > maxWidth && s > 12) g.font = `${weight} ${(s -= 4)}px ${FONT}`;
  return s;
}

function arrow(g: CanvasRenderingContext2D, cx: number, cy: number, size: number, dir: ArrowDir, color: string) {
  const s = dir === 'left' ? -1 : 1;
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(cx + s * size * 0.5, cy);
  g.lineTo(cx, cy - size * 0.5);
  g.lineTo(cx, cy - size * 0.2);
  g.lineTo(cx - s * size * 0.5, cy - size * 0.2);
  g.lineTo(cx - s * size * 0.5, cy + size * 0.2);
  g.lineTo(cx, cy + size * 0.2);
  g.lineTo(cx, cy + size * 0.5);
  g.closePath();
  g.fill();
}

function plane(k: Kit, map: THREE.Texture, w: number, h: number) {
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, toneMapped: false }));
}

/** ağ gövdə, altda qırmızı zolaq və nazik sarı xətt (şəkildəki "KASSALAR" lövhəsi kimi) */
function boardTexture(k: Kit, text: string, w: number, h: number, arrowDir?: ArrowDir) {
  const W = 1024, H = Math.round((1024 * h) / w);
  return k.canvasTex(W, H, (g) => {
    g.fillStyle = '#fbfaf6'; g.fillRect(0, 0, W, H);
    const stripe = H * 0.15;
    g.fillStyle = RED; g.fillRect(0, H - stripe, W, stripe);
    g.fillStyle = YELLOW; g.fillRect(0, H - stripe - H * 0.035, W, H * 0.035);
    const bodyH = H - stripe - H * 0.035;
    g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'middle';
    const room = arrowDir ? W * 0.68 : W * 0.9;
    const cx = arrowDir ? (arrowDir === 'left' ? W * 0.58 : W * 0.42) : W / 2;
    fit(g, text, bodyH * 0.62, room);
    g.fillText(text, cx, bodyH / 2 + 3);
    if (arrowDir) arrow(g, arrowDir === 'left' ? W * 0.1 : W * 0.9, bodyH / 2, bodyH * 0.62, arrowDir, RED);
  });
}

export interface HangingSignOpts {
  text: string;
  w: number;
  h: number;
  /** lövhənin mərkəzi (dünya koordinatı) */
  x: number; y: number; z: number;
  /** 0: üzü +z tərəfə baxır; π/2: +x tərəfə */
  ry: number;
  /** üz tərəfdəki ox (baxanın sağ/sol tərəfi) */
  front?: ArrowDir;
  back?: ArrowDir;
  /** asqı dirəklərinin yerli x mövqeləri */
  hangers?: number[];
}

/** iki üzlü asma lövhə: çərçivə statikdir (birləşdirilir), yazılar ayrıca müstəvidir */
export function hangingSign(k: Kit, o: HangingSignOpts) {
  const g = new THREE.Group();
  g.position.set(o.x, o.y, o.z);
  g.rotation.y = o.ry;
  k.S.add(g);
  g.updateMatrixWorld(true);
  const dark = k.mat('#2b2d31', { roughness: 0.5, metalness: 0.3, env: 0.5 });
  const steel = k.mat('#b9c0c3', { metalness: 0.9, roughness: 0.28, env: 1 });
  k.sbox(o.w + 0.06, o.h + 0.06, 0.07, dark, 0, 0, 0, g, { shadow: false });
  const top = 4.2 - o.y;
  (o.hangers ?? [-o.w / 2 + 0.25, o.w / 2 - 0.25]).forEach((x) => k.sbox(0.02, top - o.h / 2, 0.02, steel, x, o.h / 2 + (top - o.h / 2) / 2, 0, g, { shadow: false }));
  const a = plane(k, boardTexture(k, o.text, o.w, o.h, o.front), o.w, o.h);
  a.position.z = 0.037;
  g.add(a);
  const b = plane(k, boardTexture(k, o.text, o.w, o.h, o.back), o.w, o.h);
  b.position.z = -0.037;
  b.rotation.y = Math.PI;
  g.add(b);
  return g;
}

/** kassa nömrəsi: ağ kvadrat, qırmızı başlıq, iri rəqəm */
function flagTexture(k: Kit, n: number) {
  return k.canvasTex(256, 256, (g) => {
    g.fillStyle = '#fbfaf6'; g.fillRect(0, 0, 256, 256);
    g.fillStyle = RED; g.fillRect(0, 0, 256, 64);
    g.fillStyle = YELLOW; g.fillRect(0, 64, 256, 8);
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `800 40px ${FONT}`; g.fillText('KASSA', 128, 34);
    g.fillStyle = INK; g.font = `900 150px ${FONT}`; g.fillText(String(n), 128, 160);
  });
}

/** kassanın üstündə asılan iki üzlü nömrə (üzlər ±lokal x tərəfə baxır) */
export function laneFlag(k: Kit, parent: THREE.Object3D, n: number, localX: number, y: number) {
  const size = 0.62;
  const tex = flagTexture(k, n);
  const dark = k.mat('#2b2d31', { roughness: 0.5, metalness: 0.3, env: 0.5 });
  const steel = k.mat('#b9c0c3', { metalness: 0.9, roughness: 0.28, env: 1 });
  parent.updateMatrixWorld(true);
  k.sbox(0.05, size + 0.05, size + 0.05, dark, localX, y, 0, parent, { shadow: false });
  const top = 4.2 - y;
  [-0.22, 0.22].forEach((z) => k.sbox(0.015, top - size / 2, 0.015, steel, localX, y + size / 2 + (top - size / 2) / 2, z, parent, { shadow: false }));
  for (const side of [-1, 1]) {
    const p = plane(k, tex, size, size);
    p.position.set(localX + side * 0.027, y, 0);
    p.rotation.y = side * (Math.PI / 2);
    parent.add(p);
  }
}

/** giriş/çıxış paneli: ağ fon, rəngli yazı, yanlarda ox işarəsi */
export function gateSign(k: Kit, kind: 'in' | 'out', w: number, h: number) {
  const color = kind === 'in' ? GREEN : RED;
  const text = kind === 'in' ? 'GİRİŞ' : 'ÇIXIŞ';
  const W = 512, H = Math.round((512 * h) / w);
  const map = k.canvasTex(W, H, (g) => {
    g.fillStyle = '#f7f6f1'; g.fillRect(0, 0, W, H);
    g.fillStyle = color; g.fillRect(0, H - H * 0.09, W, H * 0.09);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = color;
    fit(g, text, H * 0.62, W * 0.5);
    g.fillText(text, W / 2, H * 0.47);
    // qapı işarəsi: giriş içəri, çıxış bayıra
    for (const x of [W * 0.13, W * 0.87]) {
      g.strokeStyle = color; g.lineWidth = H * 0.05;
      g.strokeRect(x - H * 0.17, H * 0.47 - H * 0.24, H * 0.34, H * 0.48);
      arrow(g, x, H * 0.47, H * 0.34, kind === 'in' ? 'right' : 'left', color);
    }
  });
  return plane(k, map, w, h);
}

/** qapı şüşəsindəki rəngli zolaq (giriş yaşıl, çıxış qırmızı) */
export function doorStrip(k: Kit, kind: 'in' | 'out', w: number, h: number) {
  const color = kind === 'in' ? GREEN : RED;
  const text = kind === 'in' ? 'GİRİŞ' : 'ÇIXIŞ';
  const W = 512, H = Math.round((512 * h) / w);
  const map = k.canvasTex(W, H, (g) => {
    g.fillStyle = color; g.fillRect(0, 0, W, H);
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    fit(g, text, H * 0.6, W * 0.5);
    g.fillText(text, W / 2, H / 2 + 2);
    const dir: ArrowDir = kind === 'in' ? 'right' : 'left';
    arrow(g, W * 0.12, H / 2, H * 0.55, dir, '#fff');
    arrow(g, W * 0.88, H / 2, H * 0.55, dir, '#fff');
  });
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, toneMapped: false, transparent: true, opacity: 0.92 }));
}
