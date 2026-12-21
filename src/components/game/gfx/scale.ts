/**
 * Meyvə-tərəvəz bölməsinin tərəzi masası (real marketdəki kimi): taxta şkaf, üstündə tərəzi (polad lövhə,
 * dirəkdə iki üzlü ekran), etiket printeri, yanda kisə rulonu və arxada işçi. Alıcı qarşıdakı yaşıl zonada dayanır.
 *
 * Yerli koordinat: +z – alıcı tərəfi (cənub), −z – işçi tərəfi (şimal), mənşə masanın döşəmədəki mərkəzidir.
 * Kisə modeli (`buildBag`) və etiket teksturası (`labelTexture`) kassada da istifadə olunur.
 */
import * as THREE from 'three';
import { FONT, type Kit } from './kit';
import { buildCashier, type Cashier } from './characters';
import { hangingSign } from './signs';
import { woodSlats } from './textures';
import { SCALE_PAD } from './layout';
import { SCALE_DESK } from '@/data/game';
import { eanBits, kgText } from '../weigh';

export interface LabelInfo { name: string; kg: number; unit: string; total: string; code: string }

export interface ScaleStation {
  group: THREE.Group;
  /** tıklama sahəsi (`userData.index = -2`) */
  hit: THREE.Mesh;
  worker: Cashier;
  /** tərəzinin lövhəsinin üstü (dünya) */
  platter: THREE.Vector3;
  /** printerin etiket çıxan yeri (dünya) */
  slot: THREE.Vector3;
  /** ekran: çəki, qiymət və məbləğ; `null` – boş tərəzi */
  display: (o: { name: string; kg: number; unit: string; total: string } | null) => void;
  /** printer işləyir: yaşıl işıq yanıb-sönür */
  printing: (on: boolean) => void;
  update: (dt: number, t: number, player: THREE.Vector3, arm: number) => void;
}

/** Tərəzinin çap etdiyi barkodlu etiket (320×200) */
export function labelTexture(k: Kit, o: LabelInfo) {
  return k.canvasTex(320, 200, (g) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, 320, 200);
    g.fillStyle = '#d71920'; g.fillRect(0, 0, 320, 30);
    g.fillStyle = '#fff'; g.font = `900 18px ${FONT}`; g.textBaseline = 'middle'; g.textAlign = 'left';
    g.fillText('MEGASTORE', 12, 16);
    g.textAlign = 'right'; g.font = `700 13px ${FONT}`; g.fillText('Meyvə-tərəvəz', 308, 16);
    g.fillStyle = '#1c1d20'; g.textAlign = 'left'; g.font = `800 20px ${FONT}`;
    g.fillText(o.name, 12, 48, 296);
    g.font = `600 14px ${FONT}`; g.fillStyle = '#4a4b50';
    g.fillText(`Çəki: ${kgText(o.kg)}`, 12, 72);
    g.fillText(`Qiymət: ${o.unit}/kq`, 12, 92);
    g.textAlign = 'right'; g.fillStyle = '#1c1d20'; g.font = `900 30px ${FONT}`;
    g.fillText(o.total, 308, 84);
    // barkod: 95 modul + hər tərəfdə boşluq
    const bits = eanBits(o.code), mod = 2.6, x0 = (320 - bits.length * mod) / 2;
    g.fillStyle = '#000';
    for (let i = 0; i < bits.length; i++) {
      if (bits[i] !== '1') continue;
      const guard = i < 3 || (i >= 45 && i < 50) || i >= 92;
      g.fillRect(x0 + i * mod, 108, mod, guard ? 66 : 58);
    }
    g.font = `700 15px ${FONT}`; g.textAlign = 'center'; g.fillStyle = '#000';
    g.fillText(`${o.code[0]}  ${o.code.slice(1, 7)}  ${o.code.slice(7)}`, 160, 186);
  });
}

export interface BagModel {
  group: THREE.Group;
  /** kisənin hündürlüyü: mənşə dibindədir */
  height: number;
  /** etiketin yeri (kisənin yerli koordinatı) */
  labelPos: THREE.Vector3;
  setLabel: (tex: THREE.Texture) => void;
  dispose: () => void;
}

/**
 * Şəffaf polietilen kisə və içində məhsulun ədədləri. `piece()` mərkəzi ortada olan bir ədəd qaytarır.
 * Çox ədəd olanda yalnız ilk 9-u göstərilir (kisə şişmir).
 */
export function buildBag(piece: () => THREE.Object3D, spec: { w: number; h: number; d: number }, n: number): BagModel {
  const g = new THREE.Group();
  const shown = Math.min(n, 9);
  const per = shown === 1 ? 1 : Math.min(3, shown);
  const layers = Math.ceil(shown / per);
  const ring = per === 1 ? 0 : Math.max(spec.w, spec.d) * 0.58;
  for (let i = 0; i < shown; i++) {
    const layer = Math.floor(i / per), j = i % per;
    const a = (j / per) * Math.PI * 2 + layer * 0.9;
    const p = piece();
    p.position.set(Math.cos(a) * ring, spec.h / 2 + layer * spec.h * 0.88, Math.sin(a) * ring);
    p.rotation.y = a * 1.7;
    g.add(p);
  }
  const R = Math.max(spec.w, spec.d) / 2 + ring + 0.018;
  const H = layers * spec.h * 0.88 + spec.h * 0.12 + 0.05;
  const film = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.26, roughness: 0.25, metalness: 0, side: THREE.DoubleSide, depthWrite: false });
  const bodyGeo = new THREE.CylinderGeometry(R * 0.92, R, H, 14, 1, true);
  const body = new THREE.Mesh(bodyGeo, film);
  body.position.y = H / 2;
  body.renderOrder = 2;
  // yuxarıda büzülmüş ağız və düyün
  const neckGeo = new THREE.CylinderGeometry(0.012, R * 0.92, Math.min(0.09, R * 0.8), 14, 1, true);
  const neck = new THREE.Mesh(neckGeo, film);
  neck.position.y = H + Math.min(0.09, R * 0.8) / 2;
  neck.renderOrder = 2;
  const knotGeo = new THREE.SphereGeometry(0.016, 8, 6);
  const knot = new THREE.Mesh(knotGeo, film);
  knot.position.y = H + Math.min(0.09, R * 0.8);
  g.add(body, neck, knot);
  const labelGeo = new THREE.PlaneGeometry(0.1, 0.0625);
  let label: THREE.Mesh | null = null;
  const labelPos = new THREE.Vector3(0, H * 0.5, R * 0.96 + 0.004);
  return {
    group: g,
    height: H,
    labelPos,
    setLabel(tex) {
      if (!label) {
        label = new THREE.Mesh(labelGeo, new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
        // etiket kisənin qabağına (yerli +z) yapışır
        label.position.copy(labelPos);
        label.rotation.x = -0.02;
        g.add(label);
      } else {
        (label.material as THREE.MeshBasicMaterial).map = tex;
      }
    },
    dispose() {
      // ədədlərin həndəsə/materialı ortaq keşdədir: yalnız kisənin öz hissələri atılır
      bodyGeo.dispose(); neckGeo.dispose(); knotGeo.dispose(); labelGeo.dispose(); film.dispose();
      if (label) (label.material as THREE.Material).dispose();
      g.parent?.remove(g);
    }
  };
}

export function buildScale(k: Kit): ScaleStation {
  const { S } = k;
  const W = SCALE_DESK.width, D = SCALE_DESK.depth;
  const desk = new THREE.Group();
  desk.position.set(SCALE_DESK.x, 0, SCALE_DESK.z);
  S.add(desk);
  desk.updateMatrixWorld(true);
  const sb = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, o?: Parameters<Kit['sbox']>[8]) => k.sbox(w, h, d, m, x, y, z, desk, o);

  const oak = k.mat('#ffffff', { map: woodSlats(k, '#c49a68', 4), roughness: 0.7, env: 0.15 });
  const oakDark = k.mat('#8c6a45', { roughness: 0.7, env: 0.15 });
  const top = k.mat('#3a3c40', { roughness: 0.3, metalness: 0.2, env: 0.7 });
  const steel = k.mat('#c3c9cc', { metalness: 0.9, roughness: 0.25, env: 1 });
  const white = k.mat('#eef0ef', { roughness: 0.35, env: 0.5 });
  const black = k.mat('#1d1f22', { roughness: 0.4, env: 0.5 });
  const paper = k.mat('#f7f7f4', { roughness: 0.85 });
  const ledOn = k.basic('#38d977', { toneMapped: false });

  /* şkaf: taxta gövdə, iki qapaq, tünd üst lövhə, polad ayaqlar */
  for (const x of [-1, 1]) for (const z of [-1, 1]) sb(0.05, 0.08, 0.05, steel, x * (W / 2 - 0.06), 0.04, z * (D / 2 - 0.06));
  sb(W, 0.82, D, oak, 0, 0.49, 0, { uvm: 0.9 });
  for (const x of [-1, 1]) {
    sb(W / 2 - 0.04, 0.6, 0.012, oak, x * (W / 4), 0.47, D / 2 + 0.006, { uvm: 0.9 });
    sb(0.012, 0.16, 0.02, steel, x * 0.05, 0.62, D / 2 + 0.018, { shadow: false });
  }
  sb(W, 0.12, 0.012, oakDark, 0, 0.84, D / 2 + 0.006);
  sb(W + 0.04, 0.04, D + 0.04, top, 0, 0.92, 0);

  /* tərəzi: ağ gövdə, polad lövhə, arxada dirək və iki üzlü ekran */
  const sx = -0.24;
  sb(0.4, 0.08, 0.42, white, sx, 0.98, 0.02);
  sb(0.36, 0.014, 0.34, steel, sx, 1.027, 0.04);
  sb(0.05, 0.42, 0.05, white, sx, 1.23, -0.17);
  sb(0.36, 0.25, 0.06, white, sx, 1.55, -0.17);
  // işçi tərəfində kiçik klaviatura
  sb(0.2, 0.025, 0.07, black, sx, 0.995, -0.2, { rx: 0.25 });

  /* etiket printeri */
  const px = 0.28;
  sb(0.26, 0.17, 0.3, black, px, 1.025, -0.02);
  sb(0.2, 0.012, 0.012, k.basic('#0b0b0c'), px, 1.06, 0.135, { shadow: false });
  sb(0.08, 0.02, 0.004, paper, px, 1.05, 0.133, { shadow: false });

  /* yanda kisə rulonu (şəkildəki kimi qolda) və asılan kisə */
  const rx = W / 2 + 0.05;
  sb(0.03, 0.03, 0.03, steel, rx - 0.02, 0.98, 0.05, { shadow: false });
  sb(0.16, 0.015, 0.015, steel, rx + 0.06, 0.98, 0.05, { shadow: false });
  const roll = new THREE.CylinderGeometry(0.075, 0.075, 0.24, 18);
  roll.rotateX(Math.PI / 2);
  k.sgeo(roll, paper, new THREE.Matrix4().makeTranslation(rx + 0.11, 0.98, 0.05).premultiply(desk.matrixWorld));
  roll.dispose();
  k.flush();
  const hanging = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.4), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, roughness: 0.3, side: THREE.DoubleSide, depthWrite: false }));
  hanging.position.set(rx + 0.11, 0.76, 0.13);
  hanging.rotation.y = 0.2;
  desk.add(hanging);

  /* ekran: alıcı tərəfə və işçi tərəfə baxan iki üz, eyni tekstura */
  const screen = document.createElement('canvas');
  screen.width = 320; screen.height = 200;
  const sg = screen.getContext('2d') as CanvasRenderingContext2D;
  const screenTex = k.tex(screen);
  const draw = (o: { name: string; kg: number; unit: string; total: string } | null) => {
    sg.fillStyle = '#0e1726'; sg.fillRect(0, 0, 320, 200);
    sg.fillStyle = '#168a3d'; sg.fillRect(0, 0, 320, 34);
    sg.fillStyle = '#fff'; sg.font = `800 17px ${FONT}`; sg.textAlign = 'left'; sg.textBaseline = 'middle';
    sg.fillText('TƏRƏZİ', 12, 18);
    sg.textAlign = 'right'; sg.font = `700 14px ${FONT}`; sg.fillText(o ? o.name : 'Hazırdır', 308, 18, 200);
    const row = (label: string, value: string, y: number, big: boolean, color: string) => {
      sg.textAlign = 'left'; sg.fillStyle = '#8fa1c0'; sg.font = `700 13px ${FONT}`; sg.fillText(label, 12, y);
      sg.textAlign = 'right'; sg.fillStyle = color; sg.font = `800 ${big ? 40 : 24}px ${FONT}`; sg.fillText(value, 308, y);
    };
    row('ÇƏKİ, kq', (o?.kg ?? 0).toFixed(3), 70, true, '#38d977');
    row('QİYMƏT, ₼/kq', o ? o.unit.replace(/\s*₼/, '') : '0,00', 122, false, '#ffd23f');
    row('MƏBLƏĞ, ₼', o ? o.total.replace(/\s*₼/, '') : '0,00', 166, false, '#ffffff');
    screenTex.needsUpdate = true;
  };
  draw(null);
  for (const side of [1, -1]) {
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.33, 0.206), new THREE.MeshBasicMaterial({ map: screenTex, toneMapped: false }));
    face.position.set(sx, 1.55, -0.17 + side * 0.0305);
    if (side < 0) face.rotation.y = Math.PI;
    desk.add(face);
  }
  const led = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.012, 0.006), ledOn);
  led.position.set(px + 0.09, 1.09, 0.135);
  desk.add(led);

  /* qabaqda kiçik lövhə: nə etmək lazımdır */
  const note = k.textPlane('Meyvə-tərəvəzi burada çəkdirin', 0.9, 0.12, '#168a3d', '#fff', { border: 'rgba(255,255,255,.35)' });
  note.position.set(0, 0.84, D / 2 + 0.014);
  desk.add(note);

  /* asma lövhə və yerdə yaşıl zona */
  hangingSign(k, { text: 'TƏRƏZİ', w: 1.7, h: 0.5, x: SCALE_DESK.x, y: 3.05, z: SCALE_DESK.z, ry: 0 });
  const padW = SCALE_PAD.x1 - SCALE_PAD.x0, padD = SCALE_PAD.z1 - SCALE_PAD.z0;
  const pad = new THREE.Mesh(new THREE.PlaneGeometry(padW, padD), new THREE.MeshBasicMaterial({
    transparent: true, depthWrite: false, toneMapped: false, opacity: 0.85,
    map: k.canvasTex(384, 320, (c) => {
      c.fillStyle = 'rgba(56,217,119,.18)'; c.fillRect(0, 0, 384, 320);
      c.strokeStyle = '#38d977'; c.lineWidth = 8; c.strokeRect(6, 6, 372, 308);
      c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 2; c.strokeRect(17, 17, 350, 286);
      c.fillStyle = 'rgba(56,217,119,.95)'; c.font = `900 50px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText('TƏRƏZİ', 192, 160);
    })
  }));
  pad.rotation.x = -Math.PI / 2;
  pad.position.set((SCALE_PAD.x0 + SCALE_PAD.x1) / 2, 0.011, (SCALE_PAD.z0 + SCALE_PAD.z1) / 2);
  pad.renderOrder = 3;
  S.add(pad);

  /* işçi: masanın arxasında, alıcıya baxır */
  const worker = buildCashier(k, { role: 'Tərəzi', greeting: 'Buyurun, meyvə-tərəvəzinizi çəkim!', look: 'WorkerM' });
  worker.group.position.set(0.1, 0, -(D / 2 + 0.42));
  desk.add(worker.group);

  const hit = new THREE.Mesh(new THREE.BoxGeometry(W + 0.2, 1.8, D + 0.3), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.set(0, 0.9, 0);
  hit.userData.index = -2;
  desk.add(hit);
  desk.updateMatrixWorld(true);

  let print = false;
  return {
    group: desk,
    hit,
    worker,
    platter: desk.localToWorld(new THREE.Vector3(sx, 1.035, 0.04)),
    slot: desk.localToWorld(new THREE.Vector3(px, 1.05, 0.15)),
    display: draw,
    printing(on) { print = on; },
    update(dt, t, player, arm) {
      worker.update(dt, t, player, arm);
      led.visible = !print || Math.floor(t * 10) % 2 === 0;
      (pad.material as THREE.MeshBasicMaterial).opacity = 0.65 + Math.sin(t * 3) * 0.2 * (player.distanceTo(pad.position) < 5 ? 1 : 0.4);
    }
  };
}
