/**
 * Marketdə alış-veriş edən NPC-lər: rəflər arasında gəzir, malın qarşısında dayanıb baxır, növbəti rəfə keçir.
 * İkisi araba sürür, ikisi əl səbəti daşıyır. Yeriş skeletin sümükləri üzərindən prosedur verilir.
 */
import * as THREE from 'three';
import { SHELF_FACES } from '@/data/game';
import { CartPack } from './cart';
import type { Kit } from './kit';
import { createNav, type Disc, type Nav, type Point } from './navigation';
import { specOf } from './products';
import { pose, rigModel, type Joint } from './rig';
import type { StaffModels } from './staffModels';

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const damp = (a: number, b: number, rate: number, dt: number) => a + (b - a) * (1 - Math.exp(-dt * rate));

const PLAYER_R = 0.42;
const BODY_R = 0.3;
const CART_R = 0.42;
const CART_SCALE = 1.15;
/** arabanın tutacağı (buildCart ilə eyni həndəsə, təkərlər yerdə) */
const HANDLE = { y: (0.26 + 0.53) * CART_SCALE, z: 0.63 * CART_SCALE };
/** rəfdən dayanma məsafəsi: araba ilə / səbətlə */
const GAP = { cart: 0.85, basket: 0.65 } as const;

interface Spec { look: string; gear: keyof typeof GAP; speed: number; goods: readonly string[]; start: number }
/** alıcıların səbətinə düşən mallar (məşhur məhsullar) */
const GOODS = {
  breakfast: ['qaymaq-qatiq', 'akadia-feta', 'zira-fig', 'final-tea'],
  dinner: ['ankara-spaghetti', 'shirvan-quarters', 'tomato', 'borjomi'],
  cleaning: ['fairy', 'chaika', 'sun-dispenser', 'aura-towel', 'pure-sense-soap'],
  guests: ['apple', 'orange', 'banana', 'merci', 'natura-pomegranate', 'nescafe-classic-jar', 'shirvan-file']
} as const;
/** `start` – ilk rəfin SHELF_FACES siyahısındakı yeri (0..1): alıcılar mağazaya səpələnir */
const SPECS: readonly Spec[] = [
  { look: 'ShopperF1', gear: 'basket', speed: 0.95, goods: GOODS.breakfast.slice(0, 2), start: 0.55 },
  { look: 'ShopperM1', gear: 'cart', speed: 1, goods: [...GOODS.dinner, ...GOODS.cleaning], start: 0.8 },
  { look: 'ShopperF2', gear: 'cart', speed: 0.8, goods: [...GOODS.breakfast, ...GOODS.guests], start: 0.3 },
  { look: 'ShopperM2', gear: 'basket', speed: 0.62, goods: GOODS.dinner.slice(0, 2), start: 0.1 }
];

/** rəfin qarşısında dayanma nöqtəsi; `look` – rəfə baxan istiqamət */
interface Stop extends Point { look: number }

function shelfStop(index: number, gap: number): Stop {
  const f = SHELF_FACES[index];
  const s = f.facing[0] === '+' ? 1 : -1;
  const along = (Math.random() - 0.5) * Math.max(0, f.length - 1.4);
  return f.facing[1] === 'x'
    ? { x: f.x + s * (f.depth / 2 + gap), z: f.z + along, look: -s * Math.PI / 2 }
    : { x: f.x + along, z: f.z + s * (f.depth / 2 + gap), look: s > 0 ? Math.PI : 0 };
}

/** Əl səbəti: mənşə tutacağın ortasıdır, səbət ondan sallanır */
function buildBasket(k: Kit) {
  const g = new THREE.Group();
  const shell = k.mat('#d71920', { roughness: 0.4, env: 0.5 });
  shell.side = THREE.DoubleSide;
  const dark = k.mat('#1f2124', { roughness: 0.55, env: 0.4 });
  const wall = new THREE.CylinderGeometry(0.2, 0.165, 0.19, 4, 1, true);
  wall.rotateY(Math.PI / 4);
  wall.scale(0.95, 1, 1.4);
  const body = new THREE.Mesh(wall, shell);
  body.position.y = -0.27;
  const floor = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.012, 0.325), shell);
  floor.position.y = -0.36;
  const grip = new THREE.TorusGeometry(0.17, 0.009, 6, 18, Math.PI);
  grip.rotateY(Math.PI / 2);
  const handle = new THREE.Mesh(grip, dark);
  handle.position.y = -0.17;
  g.add(body, floor, handle);
  return g;
}

interface Shopper {
  group: THREE.Group;
  /** bədən və (varsa) araba: toqquşma dairələri */
  discs: () => Disc[];
  goal: Point;
  update: (dt: number, t: number, player: THREE.Vector3, others: readonly Shopper[]) => void;
}

interface Shared { cart: THREE.Group; prototype: (id: string) => THREE.Object3D; shadow: THREE.Texture }

function buildShopper(k: Kit, src: THREE.Object3D, spec: Spec, nav: Nav, { cart: cartProto, prototype, shadow }: Shared): Shopper {
  const withCart = spec.gear === 'cart';
  const gap = GAP[spec.gear];
  const g = new THREE.Group();
  const { model, joint } = rigModel(k, g, src);
  // kölgə xəritəsi statikdir: hərəkət edən personaj ora düşmür, ayaqaltı yumşaq ləkə alır
  model.traverse((n) => { n.castShadow = false; });
  const J = {
    spine1: joint('spine_01'), spine3: joint('spine_03'), neck: joint('neck_01'), head: joint('head'),
    upL: joint('upperarm_l'), loL: joint('lowerarm_l'), haL: joint('hand_l'),
    upR: joint('upperarm_r'), loR: joint('lowerarm_r'), haR: joint('hand_r'),
    thL: joint('thigh_l'), caL: joint('calf_l'), foL: joint('foot_l'),
    thR: joint('thigh_r'), caR: joint('calf_r'), foR: joint('foot_r')
  };
  /** tutacağı qavrayan barmaqlar */
  const fingers = withCart
    ? ['index', 'middle', 'ring', 'pinky'].flatMap((f) => ['01', '02'].flatMap((n) => ['l', 'r'].map((s) => joint(`${f}_${n}_${s}`))))
    : [];
  const at = (j: Joint | null, y: number) => j?.at ?? new THREE.Vector3(0, y, 0);
  const span = (a: THREE.Vector3, b: THREE.Vector3) => Math.max(0.05, Math.hypot(a.y - b.y, a.z - b.z));
  /** sümüyün yan (YZ) müstəvisində şaqulidən irəliyə bucağı */
  const lean = (a: THREE.Vector3, b: THREE.Vector3) => Math.atan2(b.z - a.z, a.y - b.y);

  /* ayaqlar: A-pozadan qalan aralıq yığılır, addım uzunluğu ayağın boyundan hesablanır (ayaq yerdə sürüşmür) */
  const hip = at(J.thL, 0.9), knee = at(J.caL, 0.48), ankle = at(J.foL, 0.08);
  const l1 = span(hip, knee), l2 = span(knee, ankle);
  const splay = Math.atan2(ankle.x - hip.x, hip.y - ankle.y) * 0.8;
  const SWING = 0.4;
  const stride = 4 * Math.sin(SWING) * (l1 + l2);

  /* arabanı tutan qollar: çiyin–dirsək–bilək iki bəndli IK (YZ müstəvisi) */
  const sh = at(J.upL, 1.3), el = at(J.loL, 1.05), wr = at(J.haL, 0.85);
  const a1 = span(sh, el), a2 = span(el, wr), r1 = lean(sh, el), r2 = lean(el, wr);
  const drop = sh.y - (HANDLE.y + 0.05); // bilək tutacaqdan azca yuxarıda və geridədir, ovuc üstünə düşür
  const reach = Math.sqrt(Math.max(0.02, (0.94 * (a1 + a2)) ** 2 - drop * drop));
  const dist = Math.min(0.97 * (a1 + a2), Math.hypot(drop, reach));
  const elbow = Math.acos(clamp((a1 * a1 + dist * dist - a2 * a2) / (2 * a1 * dist), -1, 1));
  const wrist = Math.acos(clamp((a2 * a2 + dist * dist - a1 * a1) / (2 * a2 * dist), -1, 1));
  const aimAt = Math.atan2(reach, drop);
  const pushUp = -(aimAt - elbow - r1);
  const pushLo = -(aimAt + wrist - r2) - pushUp;

  /** idarə nöqtəsi (arabanın mərkəzi və ya bədənin azca qabağı) ilə bədən arasındakı məsafə */
  const LEAD = withCart ? HANDLE.z + sh.z + reach + 0.075 : 0.22;

  /* ləvazimat: araba və ya səbət, içində real mallar */
  let basket: THREE.Group | null = null;
  if (withCart) {
    const cart = cartProto.clone();
    cart.rotation.y = Math.PI;
    cart.scale.setScalar(CART_SCALE);
    cart.position.set(0, 0.26 * CART_SCALE, LEAD);
    const pack = new CartPack();
    spec.goods.forEach((id, key) => {
      const s = specOf(id), obj = new THREE.Group(), item = prototype(id).clone();
      item.position.y = -s.h / 2;
      obj.add(item);
      obj.scale.setScalar(pack.scale);
      cart.add(obj);
      pack.add({ key, obj, w: s.w, h: s.h, d: s.d, lying: false, pos: obj.position, quat: obj.quaternion });
    });
    cart.traverse((n) => { n.castShadow = false; });
    g.add(cart);
  } else {
    basket = buildBasket(k);
    for (const [i, id] of spec.goods.entries()) {
      const s = specOf(id), item = prototype(id).clone();
      item.scale.setScalar(Math.min(0.75, 0.13 / Math.max(s.w, s.d), 0.24 / s.h));
      item.position.set(0, -0.35, i ? -0.08 : 0.08);
      basket.add(item);
    }
    basket.traverse((n) => { n.castShadow = false; });
    g.add(basket);
  }
  const blob = (w: number, d: number, z: number, opacity: number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: shadow, transparent: true, depthWrite: false, toneMapped: false, opacity }));
    m.rotation.x = -Math.PI / 2;
    m.position.set(0, 0.008, z);
    g.add(m);
  };
  blob(0.95, 0.85, 0.02, 0.75);
  if (withCart) blob(1, 1.5, LEAD, 0.6);
  k.S.add(g);

  /* ---------- vəziyyət ---------- */
  let stop = shelfStop(Math.round(spec.start * (SHELF_FACES.length - 1)), gap);
  for (let n = 0; n < 40 && !nav.free(stop.x, stop.z); n++) stop = shelfStop(Math.floor(Math.random() * SHELF_FACES.length), gap);
  const lead: Point = { x: stop.x, z: stop.z };
  const behind = (x: number, z: number, h: number): Point => ({ x: x - Math.sin(h) * LEAD, z: z - Math.cos(h) * LEAD });
  // başlanğıcda keçid boyu durur: bədən rəfin içinə düşməyən ilk istiqamət
  let heading = [1, -1, 0, 2].map((q) => stop.look + q * Math.PI / 2)
    .find((h) => { const b = behind(lead.x, lead.z, h); return nav.free(b.x, b.z); }) ?? stop.look;
  let route: Point[] = [];
  let next = 0;
  let browsing = true;
  let timer = 1 + Math.random() * 5;
  let waited = 0;
  let pivot = 0, turned = 0; // yerində dönmə istiqaməti (hədəf arxadadırsa) və müddəti
  let seeking = false, tries = 0;
  let found: { stop: Stop; route: Point[] } | null = null;
  let stuck = 0, squeeze = 0; // irəliləyişsiz keçən saniyələr
  let speed = 0, amp = 0, phase = Math.random() * 6, face = 0, hold = 1;
  let lookYaw = 0, lookPitch = 0;
  const seed = Math.random() * 10;
  const patience = 2 + Math.random() * 2;
  const hand = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), dangle = new THREE.Vector3();

  const discsAt = (x: number, z: number, h: number): Disc[] => {
    const person = { ...behind(x, z, h), r: BODY_R };
    return withCart ? [person, { x, z, r: CART_R }] : [person];
  };
  /** yeni vəziyyət kiməsə dəyir və ona yaxınlaşdırırmı (uzaqlaşmaq həmişə olar) */
  const bumps = (now: readonly Disc[], then: readonly Disc[], others: readonly Disc[]) => then.some((d, i) => others.some((o) => {
    const dn = Math.hypot(d.x - o.x, d.z - o.z);
    return dn < d.r + o.r + 0.1 && dn < Math.hypot(now[i].x - o.x, now[i].z - o.z);
  }));

  /** növbəti rəfə keçir: kadrda bir yol axtarışı (kadr ləngiməsin), mümkünsə qabaqda olan rəf seçilir */
  const seek = (others: readonly Shopper[], avoid: readonly Disc[]) => {
    tries++;
    const s = shelfStop(Math.floor(Math.random() * SHELF_FACES.length), gap);
    const fits = nav.free(s.x, s.z) && Math.hypot(s.x - lead.x, s.z - lead.z) >= 2.5
      && !others.some((o) => o !== self && Math.hypot(o.goal.x - s.x, o.goal.z - s.z) < 2.4);
    const r = fits ? nav.path(lead, s, avoid) : null;
    const ahead = !!r && r.length > 1 && Math.abs(wrap(Math.atan2(r[1].x - lead.x, r[1].z - lead.z) - heading)) < 1.6;
    if (r && r.length > 1 && (ahead || !found)) found = { stop: s, route: r };
    if (!ahead && tries < 14) return;
    tries = 0;
    if (!found) return;
    ({ stop, route } = found);
    found = null;
    next = 1;
    self.goal = stop;
    browsing = seeking = false;
    pivot = turned = waited = 0;
  };

  /** yerində dönmə: bədən və araba nə rəfə, nə də adama dəyməyən ilk manevr; heç biri alınmasa `false` */
  const turnAround = (dt: number, people: readonly Disc[]) => {
    const a = (withCart ? 0.8 : 2) * dt, mid = behind(lead.x, lead.z, heading), now = self.discs();
    const go = (x: number, z: number, h: number) => {
      const b = behind(x, z, h);
      if (!nav.clear(b.x, b.z, 0.24) || (withCart && !nav.clear(x, z, 0.45)) || bumps(now, discsAt(x, z, h), people)) return false;
      lead.x = x; lead.z = z; heading = wrap(h);
      return true;
    };
    /** bədən yerində qalır, qabaqdakı nöqtə (araba) fırlanır */
    const onFoot = (h: number) => go(mid.x + Math.sin(h) * LEAD, mid.z + Math.cos(h) * LEAD, h);
    const onCart = (h: number) => go(lead.x, lead.z, h);
    const slide = (d: number) => go(lead.x + Math.sin(heading) * d, lead.z + Math.cos(heading) * d, heading);
    for (const s of [pivot, -pivot]) {
      const h = heading + s * a;
      if (withCart ? onCart(h) || onFoot(h) : onFoot(h)) { pivot = s; return true; }
    }
    return slide(0.4 * dt) || slide(-0.3 * dt);
  };

  /** marşrut üzrə bir addım */
  const walk = (dt: number, player: THREE.Vector3, others: readonly Shopper[]) => {
    // uzun ilişmədə alıcılar bir-birinin yanından sıxılıb keçir (oyunçunun içindən heç vaxt)
    squeeze = Math.max(0, squeeze - dt);
    if (stuck > 8) { stuck = 0; squeeze = 2.5; }
    const crowd = others.flatMap((o) => (o === self ? [] : o.discs()));
    const visitor: Disc = { x: player.x, z: player.z, r: PLAYER_R };
    const people = squeeze ? [visitor] : [...crowd, visitor];
    if (seeking) {
      stuck += dt;
      seek(others, people);
      return;
    }
    while (next < route.length - 1 && Math.hypot(route[next].x - lead.x, route[next].z - lead.z) < 0.22) next++;
    const p = route[next], d = Math.hypot(p.x - lead.x, p.z - lead.z), last = next === route.length - 1;
    if (last && d < 0.12) {
      browsing = true;
      timer = 4 + Math.random() * 6;
      waited = stuck = 0;
      return;
    }
    const dir = Math.atan2(p.x - lead.x, p.z - lead.z), off = wrap(dir - heading);
    if (!pivot && Math.abs(off) > 1.75) {
      // arxaya dönmə: bədənin keçəcəyi qövs boş olan tərəf seçilir
      const shut = (s: number) => {
        const arc = s === Math.sign(off) ? Math.abs(off) : 2 * Math.PI - Math.abs(off);
        let c = 0;
        for (let a = 0.2; a < arc; a += 0.2) { const b = behind(lead.x, lead.z, heading + s * a); if (!nav.clear(b.x, b.z, 0.24)) c++; }
        return c;
      };
      const near = Math.sign(off) || 1;
      pivot = shut(near) <= shut(-near) ? near : -near;
      turned = 0;
    }
    let moved: boolean;
    if (pivot) {
      moved = turnAround(dt, people);
      speed = moved ? damp(speed, withCart ? 0.6 : 0.3, 6, dt) : 0;
      turned += dt;
      if (turned > 9) stuck += dt; // manevr uzanır: o tərəf-bu tərəfə dönüb qalmasın
      if (Math.abs(off) < 0.5) pivot = 0;
    } else {
      speed = damp(speed, spec.speed * clamp((last ? d : 9) / 0.6, 0.25, 1) * (Math.abs(off) > 0.8 ? 0.6 : 1), 5, dt);
      // qabaqdakı nöqtə marşrutla gedir, bədən onun arxasınca qoşqu kimi gəlir: araba küncdə rəfə dəymir
      const b = behind(lead.x, lead.z, heading), step = Math.min(speed * dt, d), sx = Math.sin(dir), sz = Math.cos(dir);
      const nx = lead.x + sx * step, nz = lead.z + sz * step;
      const nh = heading + clamp(wrap(Math.atan2(nx - b.x, nz - b.z) - heading), -2.6 * dt, 2.6 * dt);
      moved = !bumps(self.discs(), discsAt(nx + sx * 0.3, nz + sz * 0.3, nh), people);
      if (moved) {
        lead.x = nx;
        lead.z = nz;
        heading = wrap(nh);
        stuck = Math.max(0, stuck - dt * 2);
      }
    }
    if (moved) { waited = 0; return; }
    speed = 0;
    stuck += dt;
    waited += dt;
    // yol uzun müddət bağlıdırsa, başqa rəfə dolanır
    if (waited > patience) { waited = 0; seeking = true; }
  };

  /** bir ayağın pozası; çanaqdan pəncəyə şaquli məsafəni qaytarır */
  const leg = (th: Joint | null, ca: Joint | null, fo: Joint | null, s: number, c: number, side: number) => {
    const swing = Math.max(0, c); // ayaq havadadır və irəli gedir
    const hipX = -(SWING * s + 0.1 * swing) * amp;
    const bend = (0.1 + 0.85 * swing ** 1.4) * amp + 0.02;
    pose(th, hipX, 0, -side * splay);
    pose(ca, bend);
    // dayaq ayağının altı yerə paralel qalır, havadakı ayağın barmaqları azca sallanır
    pose(fo, -(hipX + bend) * (1 - 0.35 * swing), 0, side * splay);
    return l1 * Math.cos(hipX) + l2 * Math.cos(hipX + bend);
  };

  const self: Shopper = {
    group: g,
    goal: stop,
    discs: () => discsAt(lead.x, lead.z, heading),
    update(dt, t, player, others) {
      if (browsing) {
        speed = 0;
        timer -= dt;
        if (timer <= 0) seek(others, []);
      } else walk(dt, player, others);

      const b = behind(lead.x, lead.z, heading);
      g.position.set(b.x, 0, b.z);
      g.rotation.y = heading;

      /* ---------- poza ---------- */
      amp = damp(amp, clamp(speed / 0.7, 0, 1), 7, dt);
      phase += (speed * dt * Math.PI * 2) / (stride * Math.max(0.5, amp));
      // dayananda rəfə dönür (araba yerində qalır), gedəndə yenidən tutacağa qayıdır
      const turn = wrap(stop.look - heading);
      face = damp(face, browsing ? turn : 0, browsing ? 2.6 : 6, dt);
      hold = damp(hold, withCart && (!browsing || Math.abs(turn) < 0.35) ? 1 : 0, 6, dt);
      model.rotation.y = face;

      // baxış: yaxındakı oyunçuya, yoxsa rəfə və ya qabağa
      const rel = wrap(Math.atan2(player.x - b.x, player.z - b.z) - heading - face);
      const notice = Math.hypot(player.x - b.x, player.z - b.z) < 2.2 && Math.abs(rel) < 1.3 && Math.sin(t * 0.5 + seed) > -0.3;
      const scan = Math.sin(t * 0.55 + seed) * 0.5 + Math.sin(t * 0.23 + seed * 2) * 0.25;
      lookYaw = damp(lookYaw, notice ? clamp(rel, -1, 1) : browsing ? scan : scan * 0.4, 3, dt);
      lookPitch = damp(lookPitch, notice ? 0 : browsing ? 0.12 + Math.sin(t * 0.37 + seed) * 0.28 : 0.06, 3, dt);

      const sn = Math.sin(phase), cs = Math.cos(phase);
      const tall = Math.max(leg(J.thL, J.caL, J.foL, sn, cs, 1), leg(J.thR, J.caR, J.foR, -sn, -cs, -1));
      model.position.y = tall - (l1 + l2);

      const bow = 0.03 * amp + 0.05 * hold;
      pose(J.spine1, bow, sn * 0.05 * amp + lookYaw * 0.08, cs * 0.02 * amp);
      pose(J.spine3, Math.sin(t * 1.6 + seed) * 0.015, -sn * 0.1 * amp + lookYaw * 0.14);
      pose(J.neck, lookPitch * 0.4, lookYaw * 0.3);
      pose(J.head, lookPitch * 0.6, lookYaw * 0.4);

      // sağ əl arada rəfə uzanır
      const cycle = (t * 0.16 + seed) % 1;
      const grab = browsing && Math.abs(turn - face) < 0.3 && cycle < 0.4 ? Math.sin(cycle / 0.4 * Math.PI) ** 2 : 0;
      const mix = (free: number, push: number) => free + (push - free) * hold;
      // gövdənin əyilməsi qolda geri alınır ki, əl tutacaqdan sürüşməsin
      pose(J.upR, mix(-sn * 0.34 * amp - grab * 1.15, pushUp - bow));
      pose(J.loR, mix(-0.12 * amp - grab * 0.35, pushLo));
      if (!basket) {
        pose(J.upL, mix(sn * 0.34 * amp, pushUp - bow));
        pose(J.loL, mix(-0.12 * amp, pushLo));
        pose(J.haL, -0.75 * hold);
        pose(J.haR, -0.75 * hold);
        for (const f of fingers) pose(f, 0.75 * hold);
        return;
      }
      // səbətli qol az yellənir; səbət ovucdan sallanır və şaquli qalır
      pose(J.upL, sn * 0.08 * amp, 0, 0.2);
      pose(J.loL, 0.15);
      if (!J.haL) return;
      g.updateMatrixWorld(true);
      g.worldToLocal(J.haL.bone.getWorldPosition(hand));
      basket.position.copy(hand).add(dangle.set(0.02, -0.06, 0.02).applyAxisAngle(up, face));
      basket.rotation.set(Math.sin(phase + 0.6) * 0.07 * amp, face, 0, 'YXZ');
    }
  };
  return self;
}

export interface Shoppers {
  update: (dt: number, t: number, player: THREE.Vector3) => void;
  /** oyunçunun (px, pz) → (x, z) addımı alıcıya dəyirmi; ondan uzaqlaşmaq həmişə mümkündür */
  blocks: (x: number, z: number, px: number, pz: number) => boolean;
  list: readonly Shopper[];
}

export function buildShoppers(k: Kit, models: StaffModels | null, cart: THREE.Group, prototype: (id: string) => THREE.Object3D): Shoppers {
  const list: Shopper[] = [];
  if (models) {
    const navs = { basket: createNav(0.4), cart: createNav(0.6) };
    const shadow = k.canvasTex(64, 64, (c) => {
      const gr = c.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, 'rgba(0,0,0,.6)'); gr.addColorStop(0.45, 'rgba(0,0,0,.3)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = gr; c.fillRect(0, 0, 64, 64);
    }, false);
    for (const s of SPECS) {
      const src = models.get(s.look);
      if (src) list.push(buildShopper(k, src, s, navs[s.gear], { cart, prototype, shadow }));
    }
  }
  return {
    list,
    update(dt, t, player) { list.forEach((s) => s.update(dt, t, player, list)); },
    blocks: (x, z, px, pz) => list.some((s) => s.discs().some((d) => {
      const dn = Math.hypot(x - d.x, z - d.z);
      return dn < d.r + 0.22 && dn < Math.hypot(px - d.x, pz - d.z);
    }))
  };
}
