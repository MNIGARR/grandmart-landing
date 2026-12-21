import * as THREE from 'three';
import { BRAND } from '@/data/brand';
import { MASCOT_PROFILES } from '@/data/mascots';
import { FONT, type Kit } from './kit';
import { SERVICE } from './layout';
import { buildMegaDost } from './megadost';
import { MOTTO, wordmark } from './walls';
import { softGlow } from './textures';

function drawGuide(g: CanvasRenderingContext2D, girl?: HTMLImageElement, logo?: HTMLImageElement) {
  const w = 880,
    h = 1120;
  g.fillStyle = '#fff';
  g.fillRect(0, 0, w, h);
  wordmark(g, logo, 45, 35, 351);
  g.fillStyle = '#bc0a1e';
  g.font = '900 36px ' + FONT;
  g.fillText(MOTTO, 493, 117, 340);
  g.save();
  g.beginPath();
  g.rect(0, 185, w, h - 185);
  g.clip();
  const light = g.createLinearGradient(0, 185, 0, h);
  light.addColorStop(0, '#ffe482');
  light.addColorStop(1, '#ffb800');
  g.fillStyle = light;
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#fff0b3';
  g.beginPath();
  g.moveTo(321, 160);
  g.lineTo(25, 663);
  g.lineTo(190, 662);
  g.lineTo(-10, 1130);
  g.lineTo(599, 444);
  g.lineTo(337, 464);
  g.lineTo(569, 152);
  g.fill();
  g.fillStyle = '#102d2c';
  g.beginPath();
  g.moveTo(452, 160);
  g.lineTo(w, 160);
  g.lineTo(w, h);
  g.lineTo(350, h);
  g.fill();
  g.fillStyle = '#fff';
  g.font = '900 49px ' + FONT;
  g.fillText('Xoş gəlmisiniz!', 477, 290, 367);
  g.fillStyle = '#d2e5db';
  g.font = '600 27px ' + FONT;
  g.fillText('Mənim adım ' + MASCOT_PROFILES.qiz.name + '.', 477, 341, 360);
  g.fillText('Sizə necə kömək edək?', 477, 383, 363);
  const entries = [
    ['01', 'Məhsulu tapın', 'MegaDost-a yaxınlaşın.'],
    ['02', 'Məhsulu çəkin', 'T1 və ya T2 tərəzisi'],
    ['03', 'Ödəniş edin', 'Kassa 1 və ya 2'],
  ];
  entries.forEach(([number, name, caption], i) => {
    const y = 478 + i * 144;
    g.fillStyle = '#ffffff35';
    g.fillRect(477, y - 42, 352, 2);
    g.font = '800 23px ' + FONT;
    g.fillStyle = '#ffcb40';
    g.fillText(number, 477, y);
    g.fillStyle = '#fff';
    g.font = '800 32px ' + FONT;
    g.fillText(name, 525, y, 305);
    g.fillStyle = '#d0e5e0';
    g.font = '600 25px ' + FONT;
    g.fillText(caption, 477, y + 47, 349);
  });
  g.fillStyle = '#ffdc50';
  g.font = '800 27px ' + FONT;
  g.fillText('İŞ SAATLARI', 477, 927);
  g.fillStyle = '#fff';
  g.font = '800 33px ' + FONT;
  g.fillText(BRAND.hours[0], 477, 983, 355);
  if (girl) g.drawImage(girl, 5, 216, 427, 868);
  g.restore();
}

export function buildInformation(k: Kit, timber: THREE.Material, logo?: HTMLImageElement, girl?: HTMLImageElement) {
  const frame = k.mat('#24252b', { roughness: 0.47, metalness: 0.38, env: 0.74 });
  const bright = k.basic('#fff6df', { toneMapped: false });
  const metal = k.mat('#cfcac3', { roughness: 0.37, metalness: 0.8, env: 0.93 });
  const red = k.mat('#c40b23', { roughness: 0.32, metalness: 0.2, env: 0.45 });
  const z = (SERVICE.z0 + SERVICE.z1) * 0.5;
  const root = k.add(new THREE.Group(), SERVICE.x1, 0, z);
  root.rotation.y = -Math.PI / 2;
  root.updateMatrixWorld(true);
  const width = SERVICE.z1 - SERVICE.z0;
  const block = (
    w: number,
    h: number,
    d: number,
    m: THREE.Material,
    x: number,
    y: number,
    depth: number,
    uvm?: number,
  ) => {
    k.sbox(w, h, d, m, x, y, depth, root, { uvm, shadow: false });
  };
  const graphic = (w: number, h: number, tex: THREE.Texture, x: number, y: number, depth: number, yaw = 0) => {
    const panel = k.add(
      new THREE.Mesh(new THREE.PlaneGeometry(w, h), k.basic('#fff', { map: tex, toneMapped: false })),
      x,
      y,
      depth,
      root,
    );
    panel.rotation.y = yaw;
    return panel;
  };
  // Double-sided cabinet with a brushed kick plate and lit reveal.
  block(width, 2.76, 0.134, frame, 0, 1.4, 0.067);
  block(width - 0.04, 2.14, 0.035, timber, 0, 1.25, 0.15, 0.42);
  block(width - 0.04, 2.14, 0.022, timber, 0, 1.25, 0, 0.42);
  block(width, 0.15, 0.26, metal, 0, 0.095, 0.122);
  block(width, 0.052, 0.29, frame, 0, 0.03, 0.14);
  block(width, 0.46, 0.258, red, 0, 2.547, 0.128);
  block(width, 0.028, 0.245, bright, 0, 2.296, 0.135);
  for (const x of [-1.33, 1.33]) {
    block(0.012, 2.1, 0.02, bright, x, 1.23, 0.169);
    block(0.028, 1.45, 0.025, metal, x, 3.485, 0.12);
  }
  const header = k.canvasTex(1344, 204, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, 204);
    gr.addColorStop(0, '#ec1424');
    gr.addColorStop(1, '#b4081a');
    g.fillStyle = gr;
    g.fillRect(0, 0, 1344, 204);
    g.fillStyle = '#ffe24e';
    g.fillRect(0, 195, 1344, 9);
    g.font = '900 112px ' + FONT;
    g.fillStyle = '#fff';
    g.fillText('MƏLUMAT', 75, 139);
    g.fillStyle = '#ffe24e';
    g.font = '800 43px ' + FONT;
    g.fillText('MegaDost', 1029, 115);
    g.beginPath();
    g.arc(955, 98, 42, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#c41221';
    g.font = '900 65px ' + FONT;
    g.fillText('i', 945, 121);
  });
  graphic(2.795, 0.432, header, 0, 2.55, 0.259);
  graphic(2.795, 0.432, header, 0, 2.55, -0.003, Math.PI);
  const badge = k.canvasTex(192, 192, (g) => {
    g.fillStyle = '#c6111c';
    g.fillRect(0, 0, 192, 192);
    g.fillStyle = '#ffda48';
    g.beginPath();
    g.arc(96, 96, 79, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#bf101a';
    g.font = '900 134px ' + FONT;
    g.fillText('i', 75, 145);
  });
  block(0.044, 0.46, 0.7, red, 1.378, 2.547, 0.34);
  graphic(0.43, 0.43, badge, width / 2 + 0.003, 2.546, 0.43, Math.PI / 2);
  block(1.49, 1.888, 0.107, frame, -0.532, 1.259, 0.206);
  block(1.451, 1.842, 0.023, metal, -0.532, 1.259, 0.265);
  graphic(
    1.414,
    1.798,
    k.canvasTex(880, 1120, (g) => drawGuide(g, girl, logo)),
    -0.532,
    1.259,
    0.28,
  );
  const robot = buildMegaDost(k);
  k.add(robot.base, 0.754, 0, 0.485, root);
  const shadow = k.add(
    new THREE.Mesh(
      new THREE.PlaneGeometry(1.2, 0.86),
      k.basic('#fff', { transparent: true, depthWrite: false, map: softGlow(k, 'rgba(24,9,5,.98)') }),
    ),
    0.744,
    0.011,
    0.502,
    root,
  );
  shadow.rotation.x = -Math.PI / 2;
  const hit = new THREE.Box3(
    new THREE.Vector3(SERVICE.x0, 0.05, SERVICE.z0),
    new THREE.Vector3(SERVICE.x1, 2.79, SERVICE.z1),
  );
  const point = new THREE.Vector3();
  function selected(ray: THREE.Ray) {
    const p = ray.intersectBox(hit, point);
    return !!p && ray.origin.x < SERVICE.x0 && ray.origin.distanceToSquared(p) < 12.25;
  }
  const origin = robot.base.getWorldPosition(new THREE.Vector3());
  function update(dt: number, t: number, player: THREE.Vector3, reduce: boolean) {
    const distance = player.distanceToSquared(origin);
    robot.base.visible = distance < 144;
    if (!robot.base.visible) return;
    const angle = Math.atan2(player.z - origin.z, origin.x - player.x);
    robot.update(dt, t, distance < 20 ? angle : 0, distance < 9, reduce);
  }
  k.flush();
  return { selected, update, readout: robot.readout };
}
