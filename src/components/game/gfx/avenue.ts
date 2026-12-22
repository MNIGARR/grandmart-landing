import * as THREE from 'three';
import { roadX, routeLength } from '../journey';
import { rng, type Kit } from './kit';
import { carFinish } from './traffic';
import { paving } from './pavement';
import type { loadPeople } from './staff';
import { wordmark } from './walls';

export function avenue(k: Kit, models: Awaited<ReturnType<typeof loadPeople>>) {
  const { S, mat, basic, add, box, sbox } = k;
  const end = -routeLength, iron = mat('#273947'), white = mat('#fcf7e7');
  const red = mat('#bf1828'), glass = mat('#416777', { roughness: .14, metalness: .5, env: 1 });
  const road = paving(k, true), pavement = paving(k, false);
  road.map!.repeat.x = 32;
  pavement.map!.repeat.x = 46;
  // One continuous ribbon per surface with UVs measured along the route.
  function strip(left: number, width: number, y: number, material: THREE.Material, slope = 0) {
    const geo = new THREE.PlaneGeometry(width, routeLength + 24, 1, 120);
    const { position, uv } = geo.attributes;
    for (let i = 0; i < position.count; i++) {
      const m = position.getY(i) + routeLength / 2 - 3;
      const across = uv.getX(i);
      position.setXYZ(i, roadX(m) + left + width * across, y + slope * across, -m);
      uv.setXY(i, uv.getY(i), material === road ? .01 + across * .48 : across);
    }
    geo.computeVertexNormals();
    S.add(new THREE.Mesh(geo, material));
  }
  strip(-4.6, 9.2, 0, road);
  strip(-4.59, .11, .004, white);
  strip(4.48, .11, .004, white);
  const random = rng(162);
  const bark = mat('#644735');
  const shadow = basic('#151c1a', { transparent: true, opacity: .45, depthWrite: false,
    map: k.canvasTex(128, 128, (g) => {
      const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      grad.addColorStop(0, '#ffffff'); grad.addColorStop(1, '#ffffff00');
      g.fillStyle = grad; g.fillRect(0, 0, 128, 128);
    }),
  });
  const foliage = [mat('#58804b'), mat('#749441'), mat('#3b6947')];
  const tree = new THREE.DodecahedronGeometry(1, 1);
  const city = models.street.city;
  for (const side of [-1, 1]) {
    strip(side < 0 ? -26.6 : 4.6, 22, .09, pavement);
    strip(side < 0 ? -4.62 : 4.59, .03, side < 0 ? .1 : -.01, white, .11 * side);
    if (city) {
      const facade = add(new THREE.Mesh(new THREE.PlaneGeometry(266, 24), basic('white', { map: city, toneMapped: false })),
        side < 0 ? -12 : 24, 10.8, end / 2);
      facade.rotation.y = -side * Math.PI / 2;
    }
    for (let m = 8; m < routeLength; m += 12) {
      const x = roadX(m) + side * 6.35;
      sbox(.22, 3.2, .22, bark, x, 1.6, -m);
      add(new THREE.Mesh(new THREE.PlaneGeometry(5, 5), shadow), x, .097, -m).rotation.x = -Math.PI / 2;
      const height = random() * .9;
      for (let i = 0; i < 10; i++) {
        const a = i * 2.4, r = .66 + random() * .5;
        const crown = new THREE.Matrix4().makeScale(r, r * 1.26, r);
        crown.setPosition(x + Math.cos(a) * .82, 2.8 + i * .19 + height, -m + Math.sin(a) * .82);
        k.sgeo(tree, foliage[i % 3], crown, false);
      }
      if (m % 24 === 8) {
        const pole = roadX(m - 5) + side * 5;
        sbox(.11, 5.3, .11, iron, pole, 2.65, 5 - m);
        sbox(1.56, .09, .12, iron, pole - side * .73, 5.3, 5 - m);
        sbox(.75, .12, .38, white, pole - side * 1.54, 5.22, 5 - m);
      }
    }
  }
  tree.dispose();
  for (const m of [42, 112, 174]) {
    const x = roadX(m) + 5.04;
    sbox(.085, 3, .085, iron, x, 1.5, -m);
    add(k.textPlane('↑   Megastore   ' + (routeLength - m) + ' m', 3.65, .77, '#11624f'), x, 3, -m + .1);
  }
  // Storefront and automatic sliding glass doors.
  sbox(40, 9, 6, white, 0, 4.5, end - 10);
  sbox(40, .15, 1.5, iron, 0, 3.49, end - 6.48);
  sbox(40, 1.98, .3, red, 0, 4.62, end - 6.87);
  sbox(40, .13, .32, mat('#ffcd33'), 0, 3.71, end - 6.84);
  const sign = k.canvasTex(1024, 256, (g) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, 1024, 256);
    wordmark(g, models.marks.sign, 152, 14, 720);
  });
  add(new THREE.Mesh(new THREE.PlaneGeometry(8, 2), basic('white', { map: sign, toneMapped: false })), 0, 4.64, end - 6.64);
  for (let x = -19; x <= 19; x += 2) {
    if (Math.abs(x) < 2) continue;
    sbox(1.9, 3.26, .12, glass, x, 1.71, end - 6.85);
    sbox(1.93, .14, .13, red, x, 1.42, end - 6.83);
  }
  sbox(4.2, 3.4, .08, iron, 0, 1.7, end - 6.91);
  add(k.textPlane('GİRİŞ', 2.35, .54, '#196655'), 0, 3.02, end - 6.54);
  const doors = [-1, 1].map((s) => {
    const door = add(new THREE.Group(), s, 0, end - 6.6);
    box(1.95, 2.7, .09, glass, 0, 1.35, 0, door);
    box(1.96, .14, .11, red, 0, 1.42, 0, door);
    box(.08, 2.7, .11, white, -.96 * s, 1.35, 0, door);
    box(.08, .77, .11, iron, -.82 * s, 1.32, .09, door);
    return door;
  });
  for (const x of [-4, -2.6, 2.6, 4]) {
    sbox(.18, .96, .18, iron, x, .48, end - 4.8);
    sbox(.19, .12, .19, white, x, .81, end - 4.8);
  }
  k.flush();
  const car = add(new THREE.Group(), 0, 0, 0);
  const vehicle = models.street.cars.find((c) => c?.id === 'hatch') ?? models.street.cars.find(Boolean);
  const paint = vehicle && city && carFinish(vehicle.paint, city, vehicle.id, 0xffffff);
  const lights = basic('#ae1222', { toneMapped: false });
  if (vehicle) {
    const shell = add(new THREE.Mesh(vehicle.geometry, paint ?? mat('#ffffff', {
      map: vehicle.paint, roughness: .32, metalness: .15, env: .48,
    })), 0, 0, 0, car);
    shell.rotation.y = Math.PI;
    if (vehicle.id === 'hatch') {
      box(.556, .162, .034, iron, 0, .45, 2.04, car);
      add(k.textPlane('10-MG-010', .522, .135, '#ffffff', '#182023'), 0, .45, 2.061, car);
      for (const s of [-1, 1]) {
        const tail = add(new THREE.Group(), s * .64, .764, 1.903, car);
        tail.rotation.y = s * .52;
        box(.46, .147, .076, iron, 0, 0, 0, tail);
        box(.435, .105, .05, lights, 0, .006, .044, tail);
        box(.17, .026, .05, white, -s * .11, -.01, .046, tail);
      }
    }
  } else {
    box(2, .8, 4.38, red, 0, .68, 0, car);
    box(1.78, .62, 2.23, glass, 0, 1.31, .14, car);
    for (const x of [-.95, .95]) for (const z of [-1.4, 1.4])
      add(new THREE.Mesh(new THREE.CylinderGeometry(.35, .35, .2), iron), x, .35, z, car).rotation.z = Math.PI / 2;
  }
  const shade = k.canvasTex(128, 256, (g) => {
    g.filter = 'blur(7px)'; g.fillRect(17, 18, 94, 220);
  });
  add(new THREE.Mesh(new THREE.PlaneGeometry(3, 5.4), basic('#0a1218', {
    map: shade, transparent: true, opacity: .8, depthWrite: false,
  })), 0, .012, 0, car).rotation.x = -Math.PI / 2;
  return {
    car,
    drive(distance: number, braking: boolean) {
      if (paint) paint.uniforms.spin.value = distance / .329;
      lights.color.copy(k.srgb(braking ? '#ff4532' : '#ae1222'));
    },
    open: (u: number) => doors.forEach((door, i) => { door.position.x = (i ? 1 : -1) * (1 + 1.65 * u); }),
  };
}
