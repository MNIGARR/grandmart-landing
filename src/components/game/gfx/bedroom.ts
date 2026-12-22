import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { rng, type Kit } from './kit';
import { outfits } from '../journey';
import { oak } from './walls';

export function bedroom(k: Kit, city?: THREE.Texture) {
  const { mat, basic, box, add } = k;
  const wood = mat('#ad6941'), ivory = mat('#fff3db'), brass = mat('#e4ad57', { metalness: .5 });
  const teal = mat('#245358'), dark = mat('#273032'), slats = oak(k);
  function soft(w: number, h: number, d: number, r: number, m: THREE.Material, x: number, y: number, z: number) {
    const mesh = add(new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, r), m), x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  }
  const rnd = rng(86);
  const floor = k.canvasTex(1024, 1024, (g) => {
    for (let i = 0; i < 32; i++) {
      const x = i * 32;
      g.fillStyle = '#88583c';
      g.fillRect(x, 0, 32, 1024);
      for (let y = -rnd() * 260; y < 1024; y += 260) {
        g.fillStyle = 'hsl(28 45% ' + (57 + rnd() * 10) + '%)';
        g.fillRect(x + 1, y, 31, 259);
        for (let j = 0; j < 180; j++) {
          g.fillStyle = j % 2 ? '#592f160d' : '#ffefcd16';
          g.fillRect(x + rnd() * 31, y + rnd() * 245, 1, rnd() * 50);
        }
      }
    }
  });
  box(8, .1, 8, mat('#ffffff', { map: floor }), .6, -.05, 1.7);
  box(8, 3.8, .12, mat('#ebd9ba'), .6, 1.9, -2.14);
  box(8, .14, .05, ivory, .6, .07, -2.06);
  box(3.05, 3.8, .045, slats, -1.63, 1.9, -2.05);
  box(.12, 3.8, 8, ivory, -3.2, 1.9, 1.7);
  box(.12, 3.8, 8, ivory, 4.45, 1.9, 1.7);
  // Daylight and linen curtains.
  const windowMat = basic('#fff6e4', { map: city ?? null, toneMapped: false });
  const view = add(new THREE.Mesh(new THREE.PlaneGeometry(2.7, 2.55), windowMat), -3.12, 1.65, .5);
  view.rotation.y = Math.PI / 2;
  for (const z of [-.87, .5, 1.86]) box(.1, 2.64, .07, ivory, -3.09, 1.65, z);
  for (const y of [.37, 2.93]) box(.18, .07, 2.87, ivory, -3.06, y, .5);
  for (const side of [-1, 1]) for (let i = 0; i < 6; i++)
    soft(.13, 3.05, .13, .06, ivory, -2.98 + (i % 2) * .05, 1.56, .5 + side * (1.09 + i * .09));
  // Framed landscape above the bed.
  const art = k.canvasTex(768, 384, (g) => {
    g.fillStyle = '#f7dfb7'; g.fillRect(0, 0, 768, 384);
    g.fillStyle = '#e98148'; g.beginPath(); g.arc(482, 139, 93, 0, 7); g.fill();
    ['#bf7954', '#567e78', '#204a4d'].forEach((color, i) => {
      g.fillStyle = color; g.beginPath(); g.moveTo(0, 384);
      for (let x = 0; x <= 768; x++)
        g.lineTo(x, 184 + 58 * i + Math.sin(x / 108 + i * 2) * 53 + Math.sin(x / 53) * 10);
      g.lineTo(768, 384); g.fill();
    });
  });
  box(1.84, .95, .07, brass, -1.57, 1.96, -1.98);
  add(new THREE.Mesh(new THREE.PlaneGeometry(1.78, .89), basic('white', { map: art })), -1.57, 1.96, -1.94);
  const rug = k.canvasTex(512, 512, (g) => {
    g.fillStyle = '#d7b78b'; g.fillRect(0, 0, 512, 512);
    for (const pad of [9, 15, 36, 42]) {
      g.strokeStyle = '#994d38'; g.lineWidth = 3; g.strokeRect(pad, pad, 512 - pad * 2, 512 - pad * 2);
    }
    for (let y = 0; y < 512; y += 2) {
      g.fillStyle = '#60473728'; g.fillRect(0, y, 512, 1);
    }
  });
  box(3.44, .014, 2.93, mat('white', { map: rug }), -1.13, .007, .34);
  soft(1.56, .34, 2.26, .08, teal, -1.51, .26, -.72);
  soft(1.59, 1.23, .16, .076, teal, -1.51, .63, -1.89);
  for (let i = 0; i < 8; i++) soft(.189, .83, .09, .045, teal, -2.18 + i * .192, .81, -1.8);
  soft(1.51, .22, 2.15, .095, ivory, -1.51, .53, -.72);
  for (const x of [-1.92, -1.23]) {
    soft(.68, .16, .48, .08, ivory, x, .71, -1.45).rotation.x = .12;
  }
  const blanket = soft(1.6, .38, 1.39, .16, mat('#448e89'), -1.51, .79, -.28);
  const fold = soft(1.595, .084, .23, .04, mat('#b2d5c3'), -1.51, .97, -.77);
  for (const mesh of [blanket, fold]) {
    const p = mesh.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      p.setY(i, p.getY(i) + .014 * Math.sin(x * 24 + z) + .094 * Math.exp(-15 * (x - .23) ** 2));
    }
    mesh.geometry.computeVertexNormals();
  }
  // Nightstand, lamp, books and phone.
  box(.54, .6, .52, wood, -.39, .33, -1.53);
  box(.5, .23, .03, ivory, -.39, .47, -1.26);
  box(.13, .022, .04, brass, -.39, .47, -1.23);
  box(.21, .04, .18, brass, -.42, .65, -1.63);
  box(.024, .32, .024, brass, -.42, .82, -1.63);
  add(new THREE.Mesh(new THREE.CylinderGeometry(.115, .164, .25, 32), basic('#ffe6b3')), -.42, 1.04, -1.63);
  add(new THREE.PointLight(0xffb562, .9, 1.6), -.42, 1, -1.56);
  const phone = add(new THREE.Group(), -.27, .65, -1.4);
  box(.12, .017, .22, dark, 0, 0, 0, phone);
  box(.104, .004, .19, basic('#7dddff'), 0, .011, 0, phone);
  // Built-in wardrobe with sliding panels and hanging clothes.
  box(1.72, 2.55, .58, wood, .93, 1.28, -1.77);
  box(1.56, 2.37, .04, dark, .93, 1.27, -1.47);
  box(1.48, .028, .032, brass, .93, 2.04, -1.34);
  for (let i = 0; i < 5; i++) {
    const x = .36 + i * .29, cloth = mat(outfits[(i + 2) % 3].shirt);
    box(.017, .17, .024, brass, x, 1.97, -1.34);
    const hanger = add(new THREE.Group(), x, 1.9, -1.33);
    hanger.rotation.y = -.38;
    box(.32, .61, .068, cloth, 0, -.35, 0, hanger);
    box(.32, .038, .071, ivory, 0, -.29, 0, hanger);
    for (const s of [-1, 1]) {
      box(.25, .018, .022, brass, s * .11, -.044, 0, hanger).rotation.z = -s * .37;
      box(.13, .42, .076, cloth, s * .178, -.274, 0, hanger).rotation.z = s * .21;
    }
  }
  for (const y of [.25, .61]) box(1.54, .33, .26, ivory, .93, y, -1.35);
  const panels = [-1, 1].map((side) => {
    const panel = add(new THREE.Group(), .93 + side * .42, 1.28, -1.15);
    box(.833, 2.5, .072, mat('#eee0c9'), 0, 0, 0, panel);
    box(.034, .58, .067, brass, -side * .32, -.1, .06, panel);
    return panel;
  });
  // Hall console, key ring and front door.
  box(.76, .09, .43, wood, 2.25, .87, -1.79);
  for (const x of [1.95, 2.55]) box(.06, .86, .29, dark, x, .43, -1.79);
  const mirror = add(new THREE.Mesh(new THREE.CircleGeometry(.34, 48), mat('#a0bec2', { metalness: .7 })), 2.25, 1.57, -2.02);
  add(new THREE.Mesh(new THREE.TorusGeometry(.34, .022, 8, 48), brass), 0, 0, .02, mirror);
  const keys = add(new THREE.Group(), 2.23, .94, -1.71);
  add(new THREE.Mesh(new THREE.TorusGeometry(.058, .009, 8, 24), brass), 0, 0, 0, keys).rotation.x = Math.PI / 2;
  box(.12, .024, .073, dark, -.09, 0, 0, keys);
  box(.13, .013, .026, brass, .093, 0, 0, keys);
  box(.026, .014, .03, brass, .14, 0, .02, keys);
  box(1.26, 2.48, .13, dark, 3.44, 1.24, -2);
  const door = add(new THREE.Group(), 4.01, 0, -1.91);
  box(1.16, 2.42, .07, teal, -.58, 1.21, 0, door);
  for (const x of [-1.05, -.14]) box(.017, 2.11, .02, brass, x, 1.21, .04, door);
  box(.18, .04, .12, brass, -.96, 1.06, .09, door);
  return (wake: number, open: number, taken: boolean, exit: number) => {
    phone.visible = wake < 1;
    blanket.position.y = .79 - .08 * wake;
    fold.position.y = .97 - .08 * wake;
    blanket.scale.z = 1 - .52 * wake;
    blanket.position.z = -.28 + .36 * wake;
    fold.position.z = -.77 + .7 * wake;
    panels.forEach((p, i) => { p.position.x = .93 + (i ? 1 : -1) * (.42 + .36 * open); });
    keys.visible = !taken;
    door.rotation.y = exit * 1.45;
  };
}
