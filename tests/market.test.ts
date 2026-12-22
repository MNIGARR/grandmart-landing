import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { catalogue, lookup } from '@/components/game/guide';
import { grip } from '@/components/game/gfx/grip';
import { createKit, type Kit } from '@/components/game/gfx/kit';
import assert from 'node:assert/strict';
import { aisles, customerPath } from '@/components/game/gfx/customers';
import { pastry } from '@/components/game/gfx/bakes';
import { BAKES, CASHIERS } from '@/data/market';
import { PRODUCTS } from '@/data/products';
import { GAME_LEVELS, SHELF_FACES } from '@/data/game';
import {
  addPiece,
  attach,
  azn,
  cost,
  emptySale,
  FREE,
  goals,
  grams,
  loose,
  large,
  pay,
  plu,
  portion,
  printTicket,
  progress,
  removePiece,
  scan,
  total,
  TRIAL,
  valid,
  type Sale,
} from '@/components/game/shopping';
import { STOPS, acrossThreshold, blocked, nearby, planner, cartFits, steerCart, type Point } from '@/components/game/navigation';
import { SPAWN, LANE_IN, LANE_OUT, INNER, DOOR_MID } from '@/components/game/gfx/layout';
import { inBag, pile } from '@/components/game/gfx/pile';
import { frameBudget, monitor } from '@/components/game/timing';
import { localVector, pickPoint, toggleTurn } from '@/components/game/orientation';
import { Journey, routeLength, roadX } from '@/components/game/journey';

test('Oyanış, telefon, geyim, açarlar və naviqator ardıcıllığı', () => {
  const trip = new Journey();
  const phase = () => trip.snapshot().phase;
  assert.equal(phase(), 'sleep');
  trip.controls.add('gas');
  trip.tick(3, false);
  assert.equal(trip.distance, 0);
  trip.act();
  trip.act();
  assert.equal(phase(), 'rising');
  trip.tick(2.2, false);
  assert.equal(phase(), 'room');
  trip.overlay('phone');
  trip.act();
  assert.equal(phase(), 'room');
  trip.overlay(null);
  trip.act();
  trip.tick(1.4, false);
  assert.equal(phase(), 'wardrobe');
  trip.choose(2);
  trip.act();
  assert.equal(phase(), 'dressed');
  trip.choose(1);
  for (const next of ['keys', 'street', 'car', 'navigator', 'route']) {
    trip.act();
    trip.tick(.01, true);
    assert.equal(phase(), next);
    assert.equal(trip.snapshot().outfit, 2);
    assert.equal(trip.distance, 0);
  }
  trip.act();
  assert.equal(phase(), 'driving');
  trip.tick(.1, false);
  assert.equal(trip.speed, 0);
});

test('Qaz, sükan, fasilə, əyləc, dayanacaq və mağazaya giriş', () => {
  const trip = new Journey();
  for (let i = 0; i < 10; i++) {
    trip.act();
    trip.tick(.01, true);
  }
  assert.equal(trip.snapshot().phase, 'driving');
  const advance = (n: number) => {
    for (let i = 0; i < n; i++) trip.tick(1 / 60, false);
  };
  trip.controls.add('gas');
  trip.controls.add('right');
  advance(150);
  assert.ok(trip.speed > 0 && trip.offset > 0 && trip.offset <= 2.25);
  const before = trip.distance;
  trip.overlay('menu');
  advance(120);
  assert.equal(trip.distance, before);
  assert.equal(trip.controls.size, 0);
  trip.overlay(null);
  trip.controls.add('brake');
  advance(120);
  assert.equal(trip.speed, 0);
  trip.act();
  assert.equal(trip.snapshot().phase, 'driving');
  trip.controls.clear();
  trip.controls.add('gas');
  trip.controls.add('left');
  advance(1200);
  assert.equal(trip.distance, routeLength);
  assert.equal(roadX(trip.distance) + trip.offset, 0);
  assert.equal(trip.snapshot().phase, 'arrived');
  assert.equal(trip.snapshot().kmh, 0);
  assert.equal(trip.snapshot().remaining, 0);
  trip.act();
  advance(90);
  assert.equal(trip.snapshot().phase, 'entrance');
  trip.act();
  advance(240);
  assert.equal(trip.snapshot().phase, 'inside');
});

test('Telefon · dik və yan rejimlərdə görünüşü iki dəfə çevirmək ilkin istiqaməti bərpa edir', () => {
  assert.equal(toggleTurn(0, false), 1);
  assert.equal(toggleTurn(0, true), -1);
  for (const wide of [false, true]) assert.equal(toggleTurn(toggleTurn(0, wide), wide), 0);
});

test('Telefon · çevrilmiş səthdə sürüşdürmə və idarə çubuğu eyni istiqamətdə işləyir', () => {
  assert.deepEqual(localVector(32, -6, 0), {x:32, y:-6});
  assert.deepEqual(localVector(6, 32, 1), {x:32, y:-6});
  assert.deepEqual(localVector(-6, -32, -1), {x:32, y:-6});
});

test('Telefon · rəf və MegaDost üçün toxunuş koordinatları hər iki bucaqda eynidir', () => {
  const rect = {left:5, top:10, width:400, height:800};
  const point = {x:0.5, y:0.25};
  assert.deepEqual(pickPoint(305, 310, rect, 0), point);
  assert.deepEqual(pickPoint(255, 610, rect, 1), point);
  assert.deepEqual(pickPoint(155, 210, rect, -1), point);
  assert.deepEqual(pickPoint(0, 0, rect, 1), {x:0,y:0});
});

test('Təndir vitrini · MegaDost, 3D modellər və K2 qəbzi eyni malları göstərir', () => {
  const baked = lookup('tendir ve sirniyyat');
  assert.equal(baked.length, 4);
  let sale = emptySale();
  for (const [i, b] of BAKES.entries()) {
    assert.equal(lookup(b.name)[0].id, b.id);
    assert.equal(loose(b.id), false);
    assert.ok(!PRODUCTS.some((x) => x.id === b.id));
    for (const lod of [0, 1, 2]) {
      const model = pastry(b.id, lod > 0, lod === 2);
      model.computeBoundingBox();
      assert.ok(model.attributes.position.count > 0 && model.boundingBox!.max.y > 0.03);
      assert.ok((model.attributes.color.array as Float32Array).every(Number.isFinite));
      model.dispose();
    }
    sale = addPiece(sale, portion(b.id, 140000 + i, 0), 'basket');
  }
  assert.equal(sale.lines.length, 4);
  for (const line of sale.lines) sale = scan(sale, line.uid, 2);
  sale = pay(sale, FREE, 'card', total(sale));
  assert.equal(sale.payment?.total, 605);
  assert.equal(CASHIERS[sale.lane!], 'Leyla');
});

test('Alıcılar · rəfə yaxınlaşma, arabanı buraxma və sərbəst keçid', () => {
  assert.equal(aisles.length, 3);
  const far = { x: 20, z: 17 };
  for (const lane of aisles) {
    const advance = customerPath(lane);
    const first = advance(0, far);
    const cart = { x: first.x, z: first.z };
    let looks = 0,
      walks = 0;
    for (let i = 1; i <= 1800; i++) {
      const p = advance(1 / 30, far, i < 90 ? cart : undefined);
      if (i === 30) assert.ok(Math.hypot(p.x - cart.x, p.z - cart.z) > 0.8);
      assert.ok(!blocked(p.x, p.z, 0.4));
      if (p.reach > 0.8) looks++;
      if (p.speed > 0.9) walks++;
    }
    assert.ok(looks > 50 && walks > 50);
  }
});

function cucumbers() {
  let sale: Sale = { ...emptySale(), roll: 'open' };
  for (let n = 0; n < 3; n++) sale = addPiece(sale, portion('cucumber', n, n), 'cart');
  return sale;
}
function weigh(s: Sale, station: 1 | 2 = 2) {
  const l = s.lines.at(-1)!;
  const label = printTicket(s, l, plu(l.id), station);
  assert.ok(label);
  return attach(s, l.uid, label);
}

test('Xiyar · torba açılmalı, çeşid və rəf mövqeyi təkrarlanmamalıdır', () => {
  const a = emptySale();
  const p = portion('cucumber', 0, 0);
  assert.equal(addPiece(a, p, 'hands'), a);
  const flat: Sale = { ...a, roll: 'flat' };
  assert.equal(addPiece(flat, p, 'basket'), flat);
  const b = cucumbers();
  assert.equal(grams(b.lines[0]), 620);
  assert.equal(addPiece(b, p, 'cart'), b);
  assert.equal(addPiece(b, portion('apple', 3, 0), 'cart'), b);
  assert.equal(scan(b, b.lines[0].uid, 1), b);
  assert.equal(printTicket(b, b.lines[0], plu('apple'), 1), null);
  assert.equal(total(b), 0);
  assert.equal(progress(b, TRIAL).ready, false);
});
test('Etiket yalnız eyni torbaya bir dəfə yapışdırılır, tərkib dəyişəndə qüvvədən düşür', () => {
  const s = cucumbers(),
    l = s.lines[0];
  const label = printTicket(s, l, plu('cucumber'), 1)!;
  assert.equal(label.cents, 136);
  const b = attach(s, l.uid, label);
  assert.equal(attach(b, l.uid, label), b);
  assert.equal(progress(b, TRIAL).ready, true);
  const c = removePiece(b, 2);
  assert.equal(valid(c.lines[0]), false);
  assert.equal(attach(c, l.uid, label), c);
  assert.equal(progress(weigh(c), TRIAL).ready, false);
  assert.equal(azn(cost('cucumber', 625)), '1,38 ₼');
});
test('620 q xiyar + 2 Borjomi, təkrar skan və ödənişdən qoruma, 64 qəpik qalıq', () => {
  let s = weigh(cucumbers());
  for (const n of [4, 5]) s = addPiece(s, portion('borjomi', n, 0), 'cart');
  assert.equal(total(s), 436);
  s = scan(s, s.lines[0].uid, 2);
  assert.equal(scan(s, s.lines[0].uid, 2), s);
  assert.equal(scan(s, s.lines[1].uid, 1), s);
  assert.equal(removePiece(s, 0), s);
  assert.equal(pay(s, FREE, 'cash', 500), s);
  for (const l of s.lines) s = scan(s, l.uid, 2);
  assert.equal(pay(s, FREE, 'cash', 435), s);
  assert.equal(pay(s, TRIAL, 'card', 436), s);
  const end = pay(s, FREE, 'cash', 500);
  assert.equal(end.payment!.tender - end.payment!.total, 64);
  assert.equal(pay(end, FREE, 'cash', 500), end);
});
test('Bütün kataloq rəflərdədir, bütün kassalara və tərəzilərə keçid açıqdır', () => {
  const ids = new Set(SHELF_FACES.flatMap((f) => f.ids));
  assert.deepEqual(
    PRODUCTS.filter((p) => !ids.has(p.id)).map((p) => p.id),
    [],
  );
  const route = planner();
  for (const [id, p] of Object.entries(STOPS)) {
    assert.equal(nearby(p.x, p.z), id);
    assert.ok(!blocked(p.x, p.z), id);
    for (const other of Object.values(STOPS)) {
      if (other === p) continue;
      const end = route(other, p).at(-1);
      assert.ok(end && nearby(end.x, end.z) === id, id);
    }
  }
});
test('Qapı · yalnız çıxış zolağında irəli addım küçəyə aparır', () => {
  const z = INNER.z1 - 0.3;
  assert.equal(acrossThreshold(LANE_OUT, z, Math.PI, 1), true);
  assert.equal(acrossThreshold(LANE_OUT, z, -Math.PI, 0.6), true);
  assert.equal(acrossThreshold(LANE_OUT, z, Math.PI, 0), false);
  assert.equal(acrossThreshold(LANE_OUT, z, 0, 1), false);
  assert.equal(acrossThreshold(LANE_IN, z, Math.PI, 1), false);
  assert.equal(acrossThreshold(DOOR_MID, z, Math.PI, 1), false);
  assert.equal(acrossThreshold(STOPS.exit.x, STOPS.exit.z, Math.PI, 1), false);
  assert.ok(cartFits(LANE_OUT, z, Math.PI));
  assert.ok(!cartFits(DOOR_MID, z, Math.PI));
  assert.ok(blocked(LANE_OUT, INNER.z1 + 1));
});
test('Küçə · üç maşının həndəsəsi və teksturası yerli paketdədir', () => {
  for (const id of ['sedan','cross','hatch']) {
    const bytes = readFileSync('public/market/' + id + '.glb');
    assert.equal(bytes.toString('ascii',0,4), 'glTF');
    const file = JSON.parse(bytes.toString('utf8', 20, 20 + bytes.readUInt32LE(12)));
    const part = file.meshes[0].primitives[0];
    const shape = file.accessors[part.attributes.POSITION];
    assert.ok(shape.max[2] - shape.min[2] > 4 && shape.max[2] - shape.min[2] < 5);
    assert.ok(Math.abs(shape.min[1]) < 0.005);
    assert.ok(file.accessors[part.indices].count <= 36000);
    assert.equal(file.images[0].uri, undefined);
  }
});
test('Araba bütün məşq marşrutu boyu rəf və piştaxtalardan kənarda qalır', () => {
  const route = planner();
  let prev: Point = SPAWN,
    angle = 0;
  for (const goal of [STOPS.bay, STOPS.roll, { x: -11.5, z: 6.6 }, STOPS.t2, STOPS.k1, STOPS.exit]) {
    const points = route(prev, goal);
    assert.ok(points.length);
    for (const p of points) {
      const dx = p.x - prev.x,
        dz = p.z - prev.z;
      const steps = Math.ceil(Math.hypot(dx, dz) * 30);
      for (let i = 1; i <= steps; i++) {
        const at = { x: prev.x + (dx * i) / steps, z: prev.z + (dz * i) / steps };
        assert.ok(!blocked(at.x, at.z), JSON.stringify(at));
        if (goal === STOPS.bay) continue;
        const a = steerCart(at, angle, Math.atan2(-dx, -dz), 1 / 40);
        assert.ok(a !== null && cartFits(at.x, at.z, a), JSON.stringify(at));
        angle = a;
      }
      prev = p;
    }
  }
});
for (const [level, stage] of GAME_LEVELS.entries()) {
  test(stage.title + ' · siyahı, çəki, kassa və kart', () => {
    let s = emptySale(),
      key = 1;
    for (const g of goals(level)) {
      if (loose(g.id) && !large(g.id)) s = { ...s, roll: 'open' };
      for (let i = 0; i < (g.id === 'tomato' ? 6 : g.n); i++) s = addPiece(s, portion(g.id, key++, i), 'cart');
      if (loose(g.id)) s = weigh(s);
    }
    assert.ok(progress(s, level).ready, JSON.stringify(progress(s, level).list.filter((g) => !g.done)));
    for (const l of s.lines) s = scan(s, l.uid, 1);
    const paid = pay(s, level, 'card', total(s));
    assert.equal(paid.payment?.total, total(s));
  });
}
test('Kadr hesabatında 50 ms üstü gecikmələr gizlədilmir', () => {
  const m = monitor();
  m.mark('K1');
  for (let i = 0; i < 99; i++) m.add(16, 3, 40);
  m.add(222, 3, 40);
  const r = m.report();
  assert.equal(r.badAt, 'K1');
  assert.equal(r.peak, 222);
  assert.equal(r.stalls, 1);
  assert.equal(r.p95, 16);
  m.reset();
  assert.equal(m.report().frames, 0);
});

test('427 q + 193 q · iki ayrı torbanın öz çəkisi, etiketi və barkodu olur', () => {
  const s = weigh(removePiece(cucumbers(), 2), 1);
  assert.equal(grams(s.lines[0]), 427);
  assert.equal(total(s), 94);
  assert.equal(progress(s, TRIAL).ready, false);
  const two = addPiece({ ...s, roll: 'open' }, portion('cucumber', 2, 2), 'basket');
  const wrong = printTicket(two, two.lines[1], plu('cucumber'), 2)!;
  assert.equal(attach(two, two.lines[0].uid, wrong), two);
  const tagged = weigh(two, 2);
  assert.notEqual(tagged.lines[0].ticket!.serial, tagged.lines[1].ticket!.serial);
  assert.equal(total(tagged), 136);
  assert.equal(progress(tagged, TRIAL).ready, true);
  const a = scan(tagged, tagged.lines[0].uid, 1);
  assert.equal(pay(a, TRIAL, 'card', 136), a);
  const b = scan(a, tagged.lines[1].uid, 1);
  assert.equal(pay(b, TRIAL, 'card', 136).payment?.total, 136);
});

test('İki kiloqramlıq hədd və daşıma vasitəsinin tutumu aşılmır', () => {
  let s = cucumbers();
  for (let i = 3; i < 9; i++) s = addPiece(s, portion('cucumber', i, i), 'hands');
  assert.equal(grams(s.lines[0]), 1860);
  assert.equal(addPiece(s, portion('cucumber', 9, 9), 'hands'), s);
  const water = portion('borjomi', 10, 0);
  assert.equal(addPiece(s, water, 'hands'), s);
  assert.equal(addPiece(s, water, 'basket').lines.length, 2);
  assert.equal(addPiece(emptySale(), portion('pumpkin-mini', 0, 0), 'hands').lines.length, 1);
});

test('Xiyar yeşiyində sıx yığım, sərhədlər və yaddaş üçün sabit mövqelər', () => {
  const vegetable = { shape: 'long' as const, w: 0.237, h: 0.042, d: 0.056, color: '#437639' };
  const generate = () => pile('cucumber', vegetable, 1.36, 0.64, 40, 927);
  const pieces = generate();
  assert.deepEqual(pieces, generate());
  assert.ok(pieces.length >= 90);
  assert.ok(new Set(pieces.map((p) => Math.round(p.yaw * 6))).size > 15);
  assert.ok(pieces.some((p) => p.y > 0.08));
  for (const p of pieces) {
    const x = 0.5 * p.size * (vegetable.w * Math.abs(Math.cos(p.yaw)) + vegetable.d * Math.abs(Math.sin(p.yaw)));
    const z = 0.5 * p.size * (vegetable.d * Math.abs(Math.cos(p.yaw)) + vegetable.w * Math.abs(Math.sin(p.yaw)));
    assert.ok(Math.abs(p.x) + x < 0.68 && Math.abs(p.z) + z < 0.32);
    assert.ok(p.y >= 0 && p.y < 0.24);
  }
});

test('Torbadakı xiyarların düzülüşü tərəzidə və kassada dəyişmir', () => {
  const poses = Array.from({ length: 9 }, (_, i) => inBag('cucumber', i + 60, i));
  assert.ok(poses[0].z < 0 && poses[1].z > 0);
  assert.ok(poses[2].y > poses[1].y && Math.abs(poses[2].yaw - poses[0].yaw) > 0.4);
  poses.forEach((p, i) => {
    assert.deepEqual(p, inBag('cucumber', i + 60, i));
    assert.ok(p.y >= 0 && p.y < 0.18);
    assert.ok(Math.abs(p.x) + 0.12 * Math.abs(Math.cos(p.yaw)) < 0.15);
    assert.ok(Math.abs(p.z) + 0.12 * Math.abs(Math.sin(p.yaw)) < 0.09);
  });
});

test('Əl modeli · tutuşun dəyişməsi, güzgü simmetriyası və əliboş gediş', () => {
  const bytes = readFileSync('public/market/grips.glb');
  const json = JSON.parse(bytes.toString('utf8', 20, 20 + bytes.readUInt32LE(12)));
  const source = new THREE.Group();
  for (const node of json.nodes) {
    const model = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial());
    model.name = node.name;
    source.add(model);
  }
  const kit: Pick<Kit, 'mat' | 'srgb'> = {
    mat: () => new THREE.MeshStandardMaterial(),
    srgb: (c) => new THREE.Color(c),
  };
  const hands = grip(kit as Kit, source);
  const visible = () => {
    const names: string[] = [];
    hands.group.traverseVisible((m) => {
      if (m.name) names.push(m.name);
    });
    return names.sort();
  };
  for (const hand of [hands.left, hands.right]) {
    hand.at('rail', 0, 0, 0, 0.12, 0.055, 0);
  }
  assert.deepEqual(visible(), ['rail', 'rail']);
  const a = hands.left.anchor.children[0].getWorldPosition(new THREE.Vector3());
  const b = hands.right.anchor.children[0].getWorldPosition(new THREE.Vector3());
  assert.ok(Math.abs(a.x + b.x) < 1e-6 && a.y === b.y && a.z === b.z);
  hands.left.at('pinch', -0.12, -0.14, -0.54, 1, 0.4, 0.2);
  const at = new THREE.Vector3(0.02, -0.08, -0.42);
  hands.right.support(at, 0.042, 0.056, true);
  assert.deepEqual(visible(), ['pinch', 'slim']);
  hands.right.support(at, 0.1, 0.1, false);
  assert.deepEqual(visible(), ['cup', 'pinch']);
  hands.right.support(at, 0.2, 0.23, false);
  assert.deepEqual(visible(), ['flat', 'pinch']);
  hands.clear();
  assert.deepEqual(visible(), []);
  assert.ok(hands.group.children.every((arm) => !arm.visible));
});

test('MegaDost · kataloq rəflə, qiymətlə və endirimlə uyğun gəlir', () => {
  const ids = new Set(SHELF_FACES.flatMap((s) => s.ids));
  assert.equal(catalogue.length, ids.size);
  for (const p of catalogue) {
    assert.ok(ids.has(p.id));
    assert.ok(SHELF_FACES.some((s) => s.sign === p.section && s.ids.includes(p.id)));
    assert.equal(p.amount, azn(Math.round(p.product.price * 100)) + (loose(p.id) ? '/kq' : ''));
  }
  assert.deepEqual(
    lookup('  XIYAR  ').map((p) => p.id),
    ['cucumber'],
  );
  assert.ok(lookup('sud mehsullari').some((p) => p.section === 'SÜD MƏHSULLARI'));
  assert.equal(lookup('mövcud olmayan məhsul').length, 0);
  const offers = lookup('', true);
  assert.ok(offers.length > 0 && offers.every((p) => p.product.old && p.product.old > p.product.price));
});

test('MegaDost · arabanın robotun qarşısında dayanması və girişin açıq qalması', () => {
  const stop = STOPS.info;
  assert.equal(nearby(stop.x, stop.z), 'info');
  assert.ok(cartFits(stop.x, stop.z, -Math.PI / 2));
  assert.ok(blocked(13.88, 13.84));
  assert.equal(nearby(SPAWN.x, SPAWN.z), null);
});

test('Tək uzun kadr təsvir ölçüsünü dəyişmir, davamlı yük tez azaldılır', () => {
  const budget = frameBudget();
  function simulate(count: number, interval: number, allowIncrease: boolean) {
    const changes: number[] = [];
    for (let i = 0; i < count; i++) {
      const scale = budget.sample(interval, allowIncrease);
      if (scale !== undefined) changes.push(scale);
    }
    return changes;
  }
  assert.deepEqual(simulate(1, 4800, true), []);
  assert.deepEqual(simulate(60, 16.67, true), []);
  budget.reset();
  assert.deepEqual(simulate(26, 45, false), [0.74]);
  assert.deepEqual(simulate(80, 40, false), [0.62]);
  assert.deepEqual(simulate(750, 16, false), []);
  assert.deepEqual(simulate(80, 16, true), [0.74]);
  budget.reset();
  assert.deepEqual(simulate(110, 16.67, true), []);
});

test('Uzaq obyektlər mövcud 3D modellərin təpələrindən istifadə edir', () => {
  const bytes = readFileSync('public/market/aisle.bin');
  const counts = new Map<string, number>();
  for (const file of ['aysel', 'murad', 'leyla', 'fruit']) {
    const model = readFileSync('public/market/' + file + '.glb');
    const json = JSON.parse(model.toString('utf8', 20, 20 + model.readUInt32LE(12)));
    for (const mesh of json.meshes) {
      const pos = mesh.primitives[0].attributes.POSITION;
      counts.set(mesh.name, json.accessors[pos].count);
    }
  }
  let models = 0;
  for (let i = 0; i < bytes.length; models++) {
    const name = bytes.toString('utf8', i, i + 32).split('\0')[0];
    const vertices = bytes.readUInt32LE(i + 32);
    const length = bytes.readUInt32LE(i + 36);
    assert.equal(counts.get(name), vertices);
    assert.ok(length > 0 && length % 3 === 0);
    i += 40;
    for (let end = i + length * 2; i < end; i += 2) assert.ok(bytes.readUInt16LE(i) < vertices);
  }
  assert.equal(models, 9);
});

test('Yüksək FPS rejimi uzanan kadrları avtomatik rejimdən daha tez yüngülləşdirir', () => {
  const fast = frameBudget();
  const auto = frameBudget();
  let change: number | undefined;
  for (let i = 0; i < 48; i++) {
    change = fast.sample(18.7, false, true) ?? change;
    assert.equal(auto.sample(18.7, false), undefined);
  }
  assert.equal(change, 0.87);
  const stats = monitor();
  for (let i = 0; i < 60; i++) stats.add(1000 / 60, 144, 110000, 4.5);
  assert.equal(stats.report().fps, 60);
  assert.equal(stats.report().cpu95, 4.5);
  stats.reset();
  assert.equal(stats.report().cpu95, 0);
});

test('Bir saniyəlik minimum kadr tezliyi qısa gecikməni gizlətmir', () => {
  const m = monitor();
  for (let i = 0; i < 99; i++) m.add(10, 1, 0);
  assert.equal(m.report().lowest, null);
  m.add(10, 1, 0);
  assert.equal(m.report().lowest, 100);
  m.add(100, 1, 0);
  assert.equal(m.report().lowest, 91);
  for (let i = 0; i < 7300; i++) m.add(10, 1, 0);
  assert.equal(m.report().lowest, 91);
  assert.equal(m.report().fps, 100);
  m.add(2500, 1, 0);
  assert.equal(m.report().lowest, 0.4);
  m.reset();
  assert.equal(m.report().lowest, null);
  for (let i = 0; i < 120; i++) m.add(1000 / 60, 1, 0);
  assert.equal(m.report().lowest, 60);
});

test('Statik hissələr bir çəkilişdə öz rəngini, metalını və parlaqlığını saxlayır', () => {
  const scene = new THREE.Scene();
  const renderer = { capabilities: { getMaxAnisotropy: () => 4 }, shadowMap: { needsUpdate: false } };
  const kit = createKit(renderer as unknown as THREE.WebGLRenderer, scene, new THREE.Texture(), false);
  const finishes = [
    kit.mat('#c51628', { roughness: 0.3, metalness: 0.1, env: 0.25 }),
    kit.mat('#aaaabb', { roughness: 0.21, metalness: 0.9, env: 0.86 }),
  ];
  finishes.forEach((m, i) => kit.sbox(1, 1, 1, m, i * 2, 0, -3));
  kit.sbox(1, 1, 1, kit.mat('#ffffff', { map: new THREE.Texture() }), 40, 0, -3);
  kit.flush();
  assert.equal(scene.children.length, 2);
  const batch = scene.children[0] as THREE.Mesh;
  const { color, finish } = batch.geometry.attributes;
  for (let i = 0; i < finish.count; i++) {
    const material = finishes[Math.floor(i / 36)];
    assert.ok(Math.abs(finish.getX(i) - material.roughness) < 1e-6);
    assert.ok(Math.abs(finish.getY(i) - material.metalness) < 1e-6);
    assert.ok(Math.abs(finish.getZ(i) - material.envMapIntensity) < 1e-6);
    assert.ok(Math.abs(color.getX(i) - material.color.r) < 1e-6);
  }
  const eye = new THREE.PerspectiveCamera(60, 1, 0.1, 30);
  const frustum = new THREE.Frustum().setFromProjectionMatrix(eye.projectionMatrix);
  kit.cullStatic(frustum, eye.position);
  assert.equal(batch.visible, true);
  assert.equal(scene.children[1].visible, false);
  kit.shadowDirty();
  kit.cullStatic(frustum, eye.position);
  assert.equal(scene.children[1].visible, true);
});
