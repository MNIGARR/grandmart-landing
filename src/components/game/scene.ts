import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { PRODUCT_BY_ID, isBake } from '@/data/market';
import { SHELF_FACES } from '@/data/game';
import { fitWalls, oak } from './gfx/walls';
import { buildInformation } from './gfx/information';
import { aisle } from './hud/util';
import { createKit } from './gfx/kit';
import { journeyScene } from './gfx/journeyScene';
import type { Journey } from './journey';
import { buildStreet } from './gfx/street';
import { buildEnvironment, buildLobby } from './gfx/environment';
import { grip } from './gfx/grip';
import { buildCart, CART_HANDLE } from './gfx/cart';
import { buildTill, BELT } from './gfx/checkout';
import { createProducts, specOf } from './gfx/products';
import { LONG } from './gfx/pile';
import { displayStock } from './gfx/stock';
import { buildShelves } from './gfx/shelves';
import { buildWayfinding } from './gfx/wayfinding';
import { createSfx } from './gfx/sfx';
import { SPAWN, LANES, INNER, LANE_OUT } from './gfx/layout';
import { customers } from './gfx/customers';
import { attendant, loadPeople } from './gfx/staff';
import { detailKit, fixtures } from './gfx/market';
import { STOPS, nearby, planner, acrossThreshold, blocked, steerCart, type Point, type Destination, type Stop } from './navigation';
import { emptySale, azn, price, value, valid, loose, weighted, grams, kg, type Sale, type Carrier } from './shopping';
import { createDetailLevels } from './gfx/detail';
import { frameBudget, monitor } from './timing';
import { localVector, pickPoint, type Turn } from './orientation';
export { loadPeople };
export type Pose = { x: number; z: number; yaw: number; pitch: number };
export type Stage = 'idle' | 'settle' | 'select' | 'price' | 'print' | 'stick';
/** back: the ray rests on the empty spot of a piece already in the basket, so a click returns it. */
export type Focus = { id: string; key: number; close: boolean; back?: boolean } | null;
export type View = {
  turn: Turn;
  sale: Sale;
  carrier: Carrier;
  held: number | null;
  station: 1 | 2 | null;
  scaleLine: number | null;
  stage: Stage;
  leaving: boolean;
  paused: boolean;
  panel: boolean;
  /** The open panel (the hall map) still lets the player walk and look around. */
  roam: boolean;
  sidePanel: boolean;
  guide: boolean;
  guideItem: string | null;
  reduce: boolean;
  music: boolean;
  quality: 'fast' | 'auto' | 'high' | 'eco';
};
export type GameController = ReturnType<typeof createGame>;
interface Options {
  canvas: HTMLCanvasElement;
  focus: (v: Focus) => void;
  pick: (id: string, key: number) => void;
  restore: (key: number) => void;
  stop: (s: Stop | null) => void;
  action: () => void;
  cross: () => void;
  home: () => void;
  message: (s: string) => void;
  pause: () => void;
  locked: (l: boolean) => void;
  walk: (b: boolean, target?: string) => void;
  distance: (metres: number) => void;
  parked: (b: boolean) => void;
}
const clamp = THREE.MathUtils.clamp;
const V = THREE.Vector3;
const turn = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
const eye = 1.6;
export function createGame(o: Options, models: Awaited<ReturnType<typeof loadPeople>>) {
  const { canvas } = o;
  const lite = matchMedia('(pointer:coarse)').matches || navigator.hardwareConcurrency <= 4;
  const R = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  // A remount (Fast Refresh, leaving and re-entering the page) reuses this canvas's WebGL context.
  // three assumes a fresh context, e.g. it never turns off blending the previous renderer left on,
  // which corrupts the packed shadow map and leaves the floor and metal surfaces black.
  R.resetState();
  R.outputEncoding = THREE.sRGBEncoding;
  R.toneMapping = THREE.ACESFilmicToneMapping;
  R.toneMappingExposure = 0.89;
  R.shadowMap.enabled = !lite;
  R.shadowMap.type = THREE.PCFSoftShadowMap;
  R.shadowMap.autoUpdate = false;
  R.autoClear = false;
  R.info.autoReset = false;
  const S = new THREE.Scene(),
    cam = new THREE.PerspectiveCamera(65, 1, 0.032, 75);
  cam.rotation.order = 'YXZ';
  S.background = new THREE.Color('#c0c7c9');
  const pmrem = new THREE.PMREMGenerator(R);
  const environment = pmrem.fromScene(new RoomEnvironment(), 0.035);
  pmrem.dispose();
  const k = createKit(R, S, environment.texture, lite);
  let journey: ReturnType<typeof journeyScene> | undefined;
  const sfx = createSfx(),
    world = buildEnvironment(k);
  const street = buildStreet(k,models.street);
  world.onDoor((open) => sfx.door(open));
  if (models.cucumber) {
    const m = models.cucumber.material as THREE.MeshStandardMaterial;
    m.envMap = k.env;
    m.envMapIntensity = 0.32;
    m.normalScale.setScalar(0.76);
  }
  const P = createProducts(k, (id) => PRODUCT_BY_ID[id].name, models.cucumber, models.fruit);
  const { items, chunks } = buildShelves(k, SHELF_FACES, {
    info: (id) => ({ name: PRODUCT_BY_ID[id].name, price: azn(price(id)) }),
    jitter: P.jitter,
    onProducePhoto: P.onProducePhoto,
  });
  const detail = createDetailLevels(models.levels);
  const stock = displayStock(k, chunks, P, detail, models.fruit);
  const empty = { group: new THREE.Group(), update() {}, say() {}, wave() {} };
  const tills = LANES.map((x, i) =>
    buildTill(k, {
      x,
      n: i + 1,
      playable: i < 2,
      cashier:
        i === 2
          ? empty
          : attendant(k, i ? (models.leyla ?? models.woman) : (models.woman ?? models.leyla), i ? 2 : 1, models.marks),
    }),
  );
  const clerk = attendant(k, models.woman, 3, models.marks);
  const { rolls, scales } = fixtures(k, clerk);
  const cart = buildCart(k),
    details = detailKit(k);
  const bay = buildLobby(k, cart);
  const timber = oak(k);
  fitWalls(k, models.marks.sign, timber);
  const info = buildInformation(k, timber, models.marks.sign, models.flash);
  function screenText(open: boolean, id: string | null) {
    if (open && id && PRODUCT_BY_ID[id]) {
      info.readout(PRODUCT_BY_ID[id].name, aisle(id), azn(price(id)) + (loose(id) ? ' / kq' : ''));
    } else if (open) {
      info.readout('Nə axtarırsınız?', 'Məhsulu və ya şöbəni seçin', 'Axtarış açıqdır');
    } else info.readout('Salam!', 'Məhsulun yerini öyrənin', 'Ekrana toxunun   →');
  }
  screenText(false, null);
  const bayBox = new THREE.Box3(new V(13.4, 0, 15.57), new V(19.6, 1.26, 17.45));
  buildWayfinding(k);
  k.flush();
  k.shadowDirty();
  S.add(cart, cam);
  const wheels = cart.children.filter((c) => c.name === 'wheel');
  details.shadow(cart, 0, -0.421, 0, 1.1, 1.6);
  for (const t of tills.slice(0, 2)) details.shadow(t.group, 0.1, 0.009, -0.86, 0.95, 0.8);
  cart.traverse((o) => (o.castShadow = false));
  const visitors = customers(k, models, detail, details, stock.occluded);
  const basket = details.basket;
  cam.add(basket);
  basket.position.set(-0.26, -0.64, -0.62);
  const emptyBag = details.bag(true, 0);
  cam.add(emptyBag);
  const heldRoot = new THREE.Group();
  cam.add(heldRoot);
  const route = planner();
  const stats = monitor();
  const budget = frameBudget();
  const keys = new Set<string>(),
    stick = { x: 0, y: 0 };
  const pos = new V(SPAWN.x, eye, SPAWN.z);
  let yaw: number = SPAWN.yaw,
    pitch = -0.09,
    cartYaw = 0,
    parked = false;
  let state: View = {
    turn: 0,
    sale: emptySale(),
    carrier: 'hands',
    held: null,
    station: null,
    scaleLine: null,
    stage: 'idle',
    leaving: false,
    paused: true,
    panel: false,
    roam: false,
    sidePanel: false,
    guide: false,
    guideItem: null,
    quality: 'high',
    reduce: false,
    music: true,
  };
  let active: Stop | null = null,
    hover: Focus = null;
  let lastMetres = 0;
  let path: Point[] = [],
    dest: Destination | null = null,
    stuck = 0;
  let spin = 0,
    zoom = 1,
    pickTime = 0,
    rollTime = 0;
  let warming = true;
  let disposeFlag = false,
    dirty = true,
    inactive = false;
  const objects = new Map<number, THREE.Group>();
  const flat = items.map((item, key) => {
    const p = new V().setFromMatrixPosition(item.matrix);
    const dir = new V(0, 0, 1).transformDirection(item.hit.parent!.matrixWorld);
    return { id: item.id, key, p, dir };
  });
  const targets = new Map<string, typeof flat>();
  flat.forEach((a) => {
    const prev = targets.get(a.id);
    if (prev) prev.push(a);
    else targets.set(a.id, [a]);
  });
  const visibleKeys = new Set<number>();
  const model = (key: number) => {
    const item = items[key],
      g = P.prototype(item.id).group.clone();
    item.matrix.decompose(g.position, g.quaternion, g.scale);
    g.position.set(0, 0, 0);
    g.rotation.set(0, 0, 0);
    if (LONG.has(item.id) && item.slot % 2) g.rotation.y = Math.PI;
    g.traverse((a) => (a.castShadow = false));
    return g;
  };
  function hideUsed() {
    const taken = new Set(state.sale.lines.flatMap((l) => l.items.map((p) => p.key)));
    if (state.held !== null) taken.add(state.held);
    for (const key of visibleKeys)
      if (!taken.has(key)) {
        stock.setVisible(items[key], true);
        visibleKeys.delete(key);
      }
    for (const key of taken)
      if (!visibleKeys.has(key) && items[key]) {
        stock.setVisible(items[key], false);
        visibleKeys.add(key);
      }
  }
  const hands = grip(k, models.grips);
  const { left, right } = hands;
  cam.add(hands.group);
  const handleRotation = new THREE.Quaternion();
  const handlePoint = new V();
  let previousScans = 0;
  // Object transfer takes place in the destination parent's coordinate system.
  const from = new V(),
    to = new V(),
    lift = new V();
  let transfer: { mesh: THREE.Object3D; elapsed: number } | null = null;
  function place(mesh: THREE.Object3D, start: THREE.Vector3) {
    if (!mesh.parent || state.reduce) return;
    mesh.parent.worldToLocal(from.copy(start));
    to.copy(mesh.position);
    mesh.position.copy(from);
    transfer = { mesh, elapsed: 0 };
  }
  // Keep the load and supporting hand inside the narrower portrait frustum.
  function handLoadPosition(id: string, target: THREE.Vector3) {
    const narrow = THREE.MathUtils.smoothstep(1 - cam.aspect, 0.12, 0.56);
    if (loose(id)) return target.set(-0.186 + 0.13 * narrow, -0.4, -0.545 - narrow * 0.13);
    const size = specOf(id);
    const offset = clamp(0.24 - size.w * 0.82, 0.025, 0.1);
    target.set(0.1 + narrow * (offset - 0.1), -0.187 - size.h * 0.44 - narrow * 0.06, -0.605 - narrow * 0.14);
  }
  const currentLabel = (uid: number) => state.sale.lines.find((l) => l.uid === uid);
  function refreshCargo() {
    transfer = null;
    for (const child of objects.values()) child.parent?.remove(child);
    objects.clear();
    const { sale, carrier } = state;
    let slot = 0;
    for (const l of sale.lines) {
      const g = details.parcel(l, model, l.uid === sale.filling);
      objects.set(l.uid, g);
      heights.set(l.uid, new THREE.Box3().setFromObject(g).max.y);
      const scanning = sale.scanned.indexOf(l.uid);
      // A single piece taken out of the basket to be returned is shown in the hand only.
      if (sale.packed || (state.held !== null && l.items.length === 1 && l.items[0].key === state.held)) {
        g.visible = false;
      } else if (scanning >= 0 && sale.lane) {
        const index = scanning;
        tills[sale.lane - 1].group.add(g);
        packedSlot(index, g.position);
      } else if (l.uid === state.scaleLine && state.station) {
        scales[state.station - 1].root.add(g);
        g.position.set(0, 0.998, 0.06);
      } else if (l.uid === sale.filling || carrier === 'hands') {
        cam.add(g);
        if (l.uid === sale.filling) g.position.set(-0.147, -0.416, -0.552);
        else handLoadPosition(l.id, g.position);
      } else {
        const useCart = carrier === 'cart',
          cols = useCart ? 3 : 2;
        const parent = useCart ? cart : basket;
        parent.add(g);
        g.position.set(
          ((slot % cols) - (cols - 1) / 2) * (useCart ? 0.166 : 0.193),
          0.022 + Math.floor(slot / (useCart ? 12 : 4)) * 0.18,
          (Math.floor(slot / cols) % (useCart ? 4 : 2)) * (useCart ? 0.19 : 0.14) - (useCart ? 0.27 : 0.075),
        );
        slot++;
      }
    }
    basket.visible = carrier === 'basket' && !sale.packed;
    cart.visible = carrier === 'cart';
    emptyBag.visible = !!sale.roll;
    emptyBag.position.set(-0.147, -0.411, -0.51);
    emptyBag.scale.set(0.78, 0.92, sale.roll === 'flat' ? 0.035 : 0.59);
    hideUsed();
  }
  const packed = k.box(0.32, 0.314, 0.2, k.mat('#bc8c5e', { roughness: 0.88 }), 0, 0.03, 0, cart, false);
  const top = k.box(0.307, 0.009, 0.19, k.mat('#78543b'), 0, 0.16, 0, packed, false);
  top.name = 'package';
  const scanV = new V(),
    scanEnd = new V(),
    scanTo = new V();
  // Packing area past the scanner: two rows of three spots between the customer display and the
  // paper bags, standing on the counter top; later goods stack on whatever already stands there.
  const PACK_TOP = 0.958,
    BELT_TOP = 0.999,
    PACK: [number, number][] = [
      [0.32, -0.18],
      [0.32, 0.06],
      [0.32, 0.28],
      [0.56, -0.18],
      [0.56, 0.06],
      [0.56, 0.28],
    ];
  const heights = new Map<number, number>();
  function packedSlot(index: number, out: THREE.Vector3) {
    const [x, z] = PACK[index % PACK.length];
    let y = PACK_TOP;
    for (let i = index % PACK.length; i < index; i += PACK.length) y += (heights.get(state.sale.scanned[i]) ?? 0.1) + 0.002;
    return out.set(x, y, z);
  }
  let scanRun: { id: number; lane: 1 | 2; t: number; done: () => void } | null = null;
  function runScan(uid: number, lane: 1 | 2, done: () => void) {
    const obj = objects.get(uid),
      l = currentLabel(uid);
    if (!l || !obj || !valid(l) || scanRun) return false;
    stats.mark('Kassa ' + lane);
    const till = tills[lane - 1];
    till.group.attach(obj);
    scanV.copy(obj.position);
    packedSlot(state.sale.scanned.length, scanTo);
    scanRun = { id: uid, lane, t: 0, done };
    till.belt(true);
    return true;
  }
  function animateScan(dt: number) {
    if (!scanRun) return;
    const run = scanRun,
      obj = objects.get(run.id);
    if (!obj) {
      scanRun = null;
      return;
    }
    const t = (run.t += dt);
    if (t < 0.43) {
      // Lift out of the basket and set down flat on the belt.
      const u = t / 0.43;
      obj.position.lerpVectors(scanV, v.set(BELT.start, BELT_TOP, BELT.lane), u);
      obj.position.y += Math.sin(Math.PI * u) * 0.23;
      obj.rotation.x *= 0.8;
      obj.rotation.y *= 0.8;
      obj.rotation.z *= 0.8;
    } else if (t < 1.04) {
      // Ride the belt, then glide over the scanner glass (just above it, never into the housing).
      const u = clamp((t - 0.43) / 0.6, 0, 1);
      obj.position.set(BELT.start + (BELT.scanner - BELT.start) * u, BELT_TOP + 0.022 * u * u, BELT.lane);
      obj.rotation.set(0, -0.35 * u, 0);
    } else {
      // Past the scanner: slide onto its own spot in the packing area, upright again.
      const u = clamp((t - 1.04) / 0.46, 0, 1),
        e = u * u * (3 - 2 * u);
      scanEnd.set(BELT.scanner, BELT_TOP + 0.022, BELT.lane);
      obj.position.lerpVectors(scanEnd, scanTo, e);
      obj.position.y += Math.sin(Math.PI * u) * 0.07;
      obj.rotation.set(0, -0.35 * (1 - e), 0);
    }
    if (t > 1.5) {
      scanRun = null;
      tills[run.lane - 1].belt(false);
      run.done();
    }
  }
  const origin = new V(),
    v = new V();
  const clear = () => {
    keys.clear();
    stick.x = stick.y = 0;
  };
  function cancelWalk() {
    if (dest) o.walk(false);
    dest = null;
    path = [];
    stuck = 0;
  }
  // The game drops pointer lock while a product is held or a panel/pause is open.
  // Remember that the player chose mouse look, so it comes back afterwards.
  let wantLock = false,
    releasing = false;
  function unlock() {
    if (document.pointerLockElement === canvas) {
      releasing = true;
      document.exitPointerLock();
    }
  }
  function relock(quiet: boolean) {
    if (locked || !matchMedia('(pointer:fine)').matches) return;
    const fail = () => {
      if (!quiet) o.message('Baxmaq üçün sürüşdürün');
    };
    try {
      const p = canvas.requestPointerLock() as unknown as Promise<void> | undefined;
      if (p) void p.catch(fail);
    } catch {
      fail();
    }
  }
  function setPark(p: boolean) {
    parked = p;
    o.parked(p);
  }
  // From the sensor to the pavement the camera is still in the shop's world.
  // Do not let navigation, saved poses or pointer lock keep moving the player.
  let departure: (Pose & { elapsed: number; done: boolean; trolley: number }) | null = null;
  function walkOutside(dt: number) {
    const start = departure;
    if (!start || start.done) return;
    const elapsed = (start.elapsed += dt);
    const smooth = (x: number) => THREE.MathUtils.smoothstep(x, 0, 1);
    const align = state.reduce ? 1 : smooth(elapsed / 0.75);
    const u = state.reduce ? 1 : smooth((elapsed - 0.26) / 3.4);
    const distance = INNER.z1 + 2.18 - start.z;
    const previous = pos.z;
    pos.x = THREE.MathUtils.lerp(start.x, LANE_OUT, align);
    pos.z = start.z + distance * u;
    const moved = pos.z - previous;
    yaw = start.yaw + turn(start.yaw, Math.PI) * align + 0.15 * u;
    pitch = THREE.MathUtils.lerp(start.pitch, -0.035, align) + 0.073 * u;
    travel += moved;
    if (!state.reduce && travel >= 0.69) {
      sfx.step(0.63);
      travel -= 0.69;
    }
    const rolling = cart.visible && !parked;
    if (rolling) {
      cartYaw = start.trolley + turn(start.trolley, Math.PI) * align;
      cart.rotation.y = cartYaw;
      cart.position.set(pos.x - Math.sin(cartYaw) * 0.98, 0.43, pos.z - Math.cos(cartYaw) * 0.98);
      for (const wheel of wheels) wheel.rotation.x -= moved / 0.06;
    }
    sfx.roll(rolling && !state.reduce ? moved / dt * 0.38 : 0);
    cam.position.set(pos.x, eye + (state.reduce ? 0 : 0.008 * Math.sin(u * distance * 9.1) * Math.sin(u * Math.PI)), pos.z);
    cam.rotation.set(pitch, yaw, 0);
    cam.updateMatrixWorld(true);
    if (elapsed >= (state.reduce ? 1.8 : 4.25)) {
      start.done = true;
      o.home();
    }
  }
  function update(next: View) {
    const last = state;
    state = next;
    if (next.turn !== last.turn) {
      resetPointer();
      unlock();
    }
    if (next.leaving && !last.leaving)
      departure = { x: pos.x, z: pos.z, yaw, pitch, elapsed: 0, done: false, trolley: cartYaw };
    if (next.paused || next.panel) {
      clear();
      unlock();
      cancelWalk();
    }
    const free = (v: View) => !v.paused && !v.panel && v.held === null && !v.leaving;
    if (wantLock && free(next) && !free(last) && next.turn === last.turn) relock(true);
    const sale = state.sale;
    const depositing =
      last.held !== null && next.held === null
        ? sale.lines.find((l) => l.items.some((p) => p.key === last.held))
        : undefined;
    const weighing =
      next.station && next.scaleLine !== null && last.scaleLine !== next.scaleLine ? objects.get(next.scaleLine) : null;
    if (depositing) heldRoot.getWorldPosition(lift);
    else if (weighing) weighing.getWorldPosition(lift);
    if (next.held !== last.held) {
      heldRoot.visible = next.held !== null;
      heldRoot.clear();
      spin = 0;
      zoom = 1;
      if (next.held !== null) {
        // Keep mouse look: the mouse turns the product, left click/F adds it,
        // right click/Backspace puts it back on the shelf.
        cancelWalk();
        const key = next.held,
          item = items[key];
        P.requestPhoto(item.id);
        const g = model(key);
        const product = specOf(item.id);
        const height = product.h * g.scale.y;
        g.position.y = -height / 2;
        if (isBake(item.id)) {
          const wrap = details.bakeryWrap(item.id);
          wrap.position.y = -0.004;
          g.add(wrap);
        }
        heldRoot.add(g);
        pickTime = 0.28;
        stats.mark('Məhsul');
        sfx.pick();
        cam.worldToLocal(origin.copy(flat[key].p));
      } else sfx.put();
    }
    if (next.carrier !== last.carrier) {
      setPark(false);
      if (next.carrier === 'cart' && active === 'bay') {
        yaw = 0;
        pitch = -0.29;
      }
      cartYaw = yaw;
    }
    if (
      sale !== last.sale ||
      next.carrier !== last.carrier ||
      next.held !== last.held ||
      next.scaleLine !== last.scaleLine ||
      next.station !== last.station
    ) {
      refreshCargo();
      if (depositing) {
        const contents = objects.get(depositing.uid);
        const index = depositing.items.findIndex((p) => p.key === last.held);
        if (contents) place(contents.children[index], lift);
      } else if (weighing && next.scaleLine !== null) {
        const target = objects.get(next.scaleLine);
        if (target) place(target, lift);
      }
      if (sale.roll !== last.sale.roll && sale.roll) {
        rollTime = 0.46;
        sfx.rustle();
        stats.mark('Torba');
      }
      if (sale.lines.length > last.sale.lines.length) sfx.drop();
      if (sale.scanned.length < previousScans || !sale.lane) tills.forEach((t) => t.resetPos());
      if (sale.lane && sale.scanned.length > previousScans) {
        const till = tills[sale.lane - 1];
        for (const uid of sale.scanned.slice(previousScans)) {
          const l = currentLabel(uid);
          if (l) till.scanned(PRODUCT_BY_ID[l.id].name + (loose(l.id) ? ' ' + kg(grams(l)) : ''), value(l));
        }
        sfx.beep();
      }
      previousScans = sale.scanned.length;
      if (sale.payment && !last.sale.payment) {
        sfx.win();
        tills[sale.lane! - 1].cashier.wave();
      }
      packed.visible = sale.packed;
      if (sale.packed) {
        const onCart = next.carrier === 'cart';
        (onCart ? cart : cam).add(packed);
        packed.position.set(0, onCart ? 0.18 : -0.395, onCart ? 0 : -0.57);
      }
    }
    if (next.station !== last.station || next.stage !== last.stage || next.scaleLine !== last.scaleLine) {
      scales.forEach(({ slip, draw }, i) => {
        if (state.station !== i + 1 && last.station !== i + 1) return;
        const l = state.station === i + 1 && state.scaleLine !== null ? currentLabel(state.scaleLine) : null;
        draw(l ?? null, state.stage !== 'settle', ['price', 'print', 'stick'].includes(state.stage));
        slip.visible = !!l && ['print', 'stick'].includes(state.stage);
      });
      if (next.stage === 'print' && next.station) {
        scales[next.station - 1].slip.scale.z = 0.01;
        sfx.print();
        stats.mark('Etiket');
      }
    }
    if (next.station && next.station !== last.station) stats.mark('T' + next.station + ' · çəki');
    if (next.paused !== last.paused || next.music !== last.music) sfx.ambience(next.paused, next.music);
    if (next.paused !== last.paused) {
      lastTime = 0;
      if (next.paused) sfx.roll(0);
      else {
        sfx.resume();
        stats.mark('Giriş');
      }
    }
    if (next.guide !== last.guide || next.guideItem !== last.guideItem) screenText(next.guide, next.guideItem);
    if (next.sidePanel !== last.sidePanel || next.guide !== last.guide) compose();
    if (next.quality !== last.quality) {
      budget.reset();
      world.fastFloor(next.quality === 'fast' || next.quality === 'eco');
      ratio = next.quality === 'eco' ? 0.69 : 1;
      resize();
    }
    dirty = true;
  }
  const mouse = new THREE.Vector2(),
    ray = new THREE.Raycaster();
  const hits: THREE.Intersection[] = [];
  const reach = 1.04;
  let drag: { id: number; x: number; y: number; start: number; dist: number } | null = null;
  let mx = 0,
    my = 0,
    locked = false;
  function cast(x: number, y: number): Focus {
    if (state.panel || state.paused || state.held !== null || state.sale.payment || dest) return null;
    pointRay(x, y);
    ray.far = 2.53;
    hits.length = 0;
    ray.intersectObjects(stock.hits, false, hits);
    const hit = hits.find((a) => a.object.visible);
    const gap = hits[0];
    if (gap && !gap.object.visible) {
      // Aiming at the empty spot a basket piece came from: offer to put it back. While a bag of
      // that produce is still being filled, keep picking instead (the gaps would steal clicks).
      const key = gap.object.userData.index as number;
      const line = state.sale.lines.find((l) => l.items.some((p) => p.key === key));
      if (line && line.uid !== state.sale.filling && !state.sale.scanned.includes(line.uid) && (!hit || hit.distance - gap.distance > 0.02)) {
        const { p, id } = flat[key];
        return { key, id, close: Math.hypot(pos.x - p.x, pos.z - p.z) <= reach, back: true };
      }
    }
    if (!hit && !x && !y && !dest) {
      // A picked piece leaves an empty spot. Snap only to a visible neighbour on the same tray.
      const id = state.sale.lines.find((l) => l.uid === state.sale.filling)?.id ?? hover?.id;
      if (!id) return null;
      let distance = 0.224 ** 2,
        choice: Focus = null;
      for (const m of stock.hits) {
        const key = m.userData.index as number;
        const a = flat[key];
        if (!m.visible || id !== a.id || Math.hypot(pos.x - a.p.x, pos.z - a.p.z) > reach) continue;
        const d = ray.ray.distanceSqToPoint(a.p);
        if (d < distance) {
          choice = { key, id, close: true };
          distance = d;
        }
      }
      return choice;
    }
    if (!hit) return null;
    const key = hit.object.userData.index as number;
    const { p, id } = flat[key];
    const dist = Math.hypot(pos.x - p.x, pos.z - p.z);
    return { key, id, close: dist <= reach };
  }
  function pointRay(x: number, y: number) {
    const point = pickPoint(x, y, canvas.getBoundingClientRect(), state.turn);
    mouse.set(point.x, point.y);
    ray.setFromCamera(mouse, cam);
  }
  function act(x = 0, y = 0) {
    if (state.panel || state.paused || dest) return;
    if (state.held === null && !state.sale.payment) {
      pointRay(x, y);
      if (info.selected(ray.ray)) {
        if (active === 'info') o.action();
        else go('info');
        return;
      }
    }
    const h = cast(x, y);
    if (h) {
      if (!h.close) {
        o.message('Məhsula bir az yaxınlaşın');
        return;
      }
      if (h.back) o.restore(h.key);
      else o.pick(h.id, h.key);
    } else if (!x && !y) o.action();
  }
  function resetPointer() {
    drag = null;
    mx = my = 0;
    stick.x = stick.y = 0;
  }
  /** A panel that blocks walking and looking (the hall map does not). */
  const still = () => state.panel && !state.roam;
  function look(screenX: number, screenY: number) {
    if (state.paused || still()) return;
    const { x: dx, y: dy } = localVector(screenX, screenY, state.turn);
    if (state.held !== null) {
      spin += dx * 0.012;
      return;
    }
    if (dest && Math.abs(dx) + Math.abs(dy) > 3) cancelWalk();
    const touchSpeed = clamp(2.45 / canvas.clientWidth, 0.005, 0.008);
    yaw -= dx * (lite ? touchSpeed : 0.0026);
    pitch = clamp(pitch - dy * (lite ? 0.005 : 0.0026), -1.31, 1.06);
  }
  const input = new AbortController();
  const signal = input.signal;
  function down(e: PointerEvent) {
    if (state.paused || still() || e.button !== 0) return;
    sfx.resume();
    // Chrome throws InvalidStateError for pointer capture while the pointer is locked,
    // which used to swallow clicks (no pick) in mouse-look mode.
    if (!locked) {
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        // Capture is only a convenience for dragging outside the canvas.
      }
    }
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, start: performance.now(), dist: 0 };
  }
  function move(e: PointerEvent) {
    if (!locked) {
      mx = e.clientX;
      my = e.clientY;
    }
    if (drag && drag.id === e.pointerId) {
      const dx = e.clientX - drag.x,
        dy = e.clientY - drag.y;
      drag.dist += Math.abs(dx) + Math.abs(dy);
      if (!locked) look(dx, dy);
      drag.x = e.clientX;
      drag.y = e.clientY;
    }
  }
  function up(e: PointerEvent) {
    if (!drag || drag.id !== e.pointerId) return;
    if (drag.dist < 8 && performance.now() - drag.start < 620) act(locked ? 0 : e.clientX, locked ? 0 : e.clientY);
    drag = null;
    if (e.pointerType === 'touch') mx = my = 0;
  }
  canvas.addEventListener('pointerdown', down, { signal });
  canvas.addEventListener('pointermove', move, { signal });
  canvas.addEventListener('pointerup', up, { signal });
  canvas.addEventListener('pointercancel', () => (drag = null), { signal });
  canvas.addEventListener(
    'pointerleave',
    () => {
      mx = my = 0;
    },
    { signal },
  );
  canvas.addEventListener(
    'contextmenu',
    (e) => {
      e.preventDefault();
      if (!state.paused) o.pause();
    },
    { signal },
  );
  canvas.addEventListener(
    'wheel',
    (e) => {
      if (state.held !== null) {
        e.preventDefault();
        zoom = clamp(zoom - e.deltaY * 0.001, 0.7, 1.45);
      }
    },
    { passive: false, signal },
  );
  document.addEventListener(
    'pointerlockchange',
    () => {
      locked = document.pointerLockElement === canvas;
      // Esc, Alt+Tab or the browser ending the lock means the player wants the cursor back.
      if (!locked && !releasing) wantLock = false;
      releasing = false;
      drag = null;
      mx = my = 0;
      o.locked(locked);
    },
    { signal },
  );
  document.addEventListener(
    'mousemove',
    (e) => {
      if (locked) look(e.movementX, e.movementY);
    },
    { signal },
  );
  window.addEventListener(
    'keydown',
    (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || state.paused || still() || e.target instanceof HTMLInputElement)
        return;
      if (e.code === 'KeyF') {
        e.preventDefault();
        if (!e.repeat) act();
        return;
      }
      if (
        ['KeyW', 'KeyS', 'KeyA', 'KeyD', 'ArrowUp', 'ArrowLeft', 'ArrowRight', 'ArrowDown', 'KeyQ', 'KeyE'].includes(
          e.code,
        )
      ) {
        e.preventDefault();
        cancelWalk();
        keys.add(e.code);
      }
    },
    { signal },
  );
  window.addEventListener('keyup', (e) => keys.delete(e.code), { signal });
  window.addEventListener(
    'blur',
    () => {
      clear();
      drag = null;
    },
    { signal },
  );
  document.addEventListener(
    'visibilitychange',
    () => {
      clear();
      lastTime = 0;
      if (document.hidden) {
        sfx.ambience(true, state.music);
        sfx.roll(0);
      }
    },
    { signal },
  );
  canvas.addEventListener(
    'webglcontextlost',
    (e) => {
      e.preventDefault();
      inactive = true;
      clear();
      o.pause();
      o.message('Qrafika dayanıb. Alışınız saxlanılır.');
    },
    { signal },
  );
  canvas.addEventListener(
    'webglcontextrestored',
    () => {
      inactive = false;
      k.shadowDirty();
      dirty = true;
      lastTime = 0;
      o.message('Görüntü bərpa olundu');
    },
    { signal },
  );

  function go(target: string | number) {
    const source =
      typeof target === 'number' ? flat[target] : targets.get(target)?.find((a) => !visibleKeys.has(a.key));
    let goal: Destination | undefined;
    if (source) {
      const { p, dir } = source;
      goal = {
        look: { x: p.x, y: p.y + specOf(source.id).h * 0.54, z: p.z },
        x: p.x + dir.x * 0.78,
        z: p.z + dir.z * 0.78,
      };
    } else if (typeof target === 'string' && Object.hasOwn(STOPS, target)) goal = STOPS[target as Stop];
    if (!goal) {
      o.message('Bu mövqedə boş yer yoxdur');
      return;
    }
    if (goal === STOPS.info && cam.aspect < 0.88) {
      // Keep the robot in frame when there isn't room to show both sides of the counter.
      goal = { ...goal, look: { ...goal.look, z: 13.57 } };
    }
    if (goal === STOPS.oven && cam.aspect < 1.25) {
      goal = { ...goal, z: Math.min(-7.6, -14 + 4.1 / cam.aspect) };
    }
    const points = route(pos, goal);
    if (!points.length && Math.hypot(pos.x - goal.x, pos.z - goal.z) > 1) {
      o.message('Keçid bağlıdır. Bir addım geri çəkilin.');
      return;
    }
    if (state.carrier === 'cart' && parked && nearCart()) toggleCart();
    mx = my = 0;
    stats.mark(source ? 'Rəf' : String(target).toUpperCase());
    path = points;
    dest = goal;
    stuck = 0;
    clear();
    lastMetres = -1;
    o.walk(true, source?.id ?? String(target));
  }
  function nearCart() {
    return !parked || Math.hypot(pos.x - cart.position.x, pos.z - cart.position.z) < 1.92;
  }
  function toggleCart() {
    if (state.carrier !== 'cart') return;
    if (!nearCart()) {
      const goal = {
        x: cart.position.x + Math.sin(cartYaw) * 0.98,
        z: cart.position.z + Math.cos(cartYaw) * 0.98,
        look: { x: cart.position.x, y: 1, z: cart.position.z },
      };
      const points = route(pos, goal);
      if (!points.length) {
        o.message('Arabanıza yaxınlaşın');
        return;
      }
      path = points;
      dest = goal;
      stuck = 0;
      clear();
      o.walk(true);
      return;
    }
    if (parked) cartYaw = cart.rotation.y;
    setPark(!parked);
  }
  let bob = 0,
    dx = 0,
    dz = 0,
    travel = 0;
  function step(dt: number) {
    const push = state.carrier === 'cart' && !parked;
    const speed = push ? 1.28 : state.carrier === 'basket' ? 1.39 : 1.55;
    const key = (a: string, b?: string) => +(keys.has(a) || (!!b && keys.has(b)));
    const held = state.held !== null;
    let ahead = held ? 0 : key('KeyW', 'ArrowUp') - key('KeyS', 'ArrowDown') + stick.y;
    let side = held ? 0 : key('KeyD') - key('KeyA') + stick.x;
    let targetYaw = yaw;
    yaw += dt * 1.83 * (key('KeyQ', 'ArrowLeft') - key('KeyE', 'ArrowRight'));
    if (dest) {
      const pt = path[0] ?? dest.look;
      // Count the length of the actual bends, not a line through the shelves.
      let remaining = 0;
      for (let i = 0; i < path.length; i++) {
        const start = i > 0 ? path[i - 1] : pos;
        remaining += Math.hypot(path[i].x - start.x, path[i].z - start.z);
      }
      const metres = Math.ceil(remaining);
      if (metres !== lastMetres) {
        o.distance(metres);
        lastMetres = metres;
      }
      targetYaw = Math.atan2(pos.x - pt.x, pos.z - pt.z);
      yaw += turn(yaw, targetYaw) * Math.min(1, dt * 9);
      const d = Math.hypot(pos.x - pt.x, pos.z - pt.z);
      pitch +=
        (path.length ? (push ? -0.233 : -0.115) - pitch : Math.atan2(dest.look.y - eye, d) - pitch) *
        Math.min(1, dt * 8);
      if (!path.length) {
        dx = dz = 0;
        if (Math.abs(turn(yaw, targetYaw)) < 0.016 && Math.abs(Math.atan2(dest.look.y - eye, d) - pitch) < 0.03)
          cancelWalk();
      } else if (d < 0.076) {
        path.shift();
        dx = dz = 0;
      } else {
        const s = Math.min(speed, d / dt);
        dx = ((pt.x - pos.x) / d) * s;
        dz = ((pt.z - pos.z) / d) * s;
      }
    } else {
      const len = Math.max(1, Math.hypot(ahead, side));
      ahead /= len;
      side /= len;
      const sy = Math.sin(yaw),
        cy = Math.cos(yaw);
      const ease = 1 - Math.exp(-dt * 14);
      dx += ((side * cy - ahead * sy) * (ahead < 0 ? 0.84 : speed) - dx) * ease;
      dz += ((-side * sy - ahead * cy) * (ahead < 0 ? 0.84 : speed) - dz) * ease;
    }
    const ox = pos.x,
      oz = pos.z;
    if (!blocked(pos.x + dx * dt, pos.z)) pos.x += dx * dt;
    if (!blocked(pos.x, pos.z + dz * dt)) pos.z += dz * dt;
    if (push) {
      const steer = dest && path.length ? targetYaw : yaw;
      const a = steerCart(pos, cartYaw, steer, dt);
      if (a === null) {
        pos.x = ox;
        pos.z = oz;
      } else cartYaw = a;
      cart.rotation.y = cartYaw;
      cart.position.set(pos.x - Math.sin(cartYaw) * 0.98, 0.43, pos.z - Math.cos(cartYaw) * 0.98);
      cart.updateMatrixWorld(true);
    }
    if (!dest && !held && acrossThreshold(pos.x, pos.z, yaw, ahead) && oz < INNER.z1 - 0.36)
      o.cross();
    const dist = Math.hypot(pos.x - ox, pos.z - oz);
    if (dest && path.length && dist < 0.00005) {
      stuck += dt;
      if (stuck > 0.63) {
        cancelWalk();
        o.message('Keçid dardır. Arabanı saxlayıb davam edin.');
      }
    } else stuck = 0;
    const moved = dist;
    if (push) for (const wheel of wheels) wheel.rotation.x -= moved / 0.06;
    travel += moved;
    bob += moved * 5;
    if (travel > 0.68) {
      sfx.step(0.72);
      travel -= 0.68;
    }
    sfx.roll(push ? (moved / dt) * 0.44 : 0);
    cam.position.set(pos.x, eye + (state.reduce ? 0 : Math.sin(bob * 2) * 0.007 * clamp(moved / dt, 0, 1)), pos.z);
    cam.rotation.set(pitch, yaw, 0);
    cam.updateMatrixWorld(true);
  }
  function orient(target: Point & { y: number }) {
    yaw = Math.atan2(pos.x - target.x, pos.z - target.z);
    pitch = Math.atan2(target.y - eye, Math.hypot(pos.x - target.x, pos.z - target.z));
  }
  let ratio = 1,
    raf = 0,
    lastTime = 0,
    t = 0,
    tick = 0,
    cpuMs = 0;
  function resize() {
    const w = canvas.clientWidth || innerWidth,
      h = canvas.clientHeight || innerHeight;
    const fast = state.quality === 'fast';
    const high = state.quality === 'high';
    const maxPixels = fast ? (lite ? 620000 : 930000) : lite ? 850000 : high ? 2450000 : 1200000;
    const base = Math.min(devicePixelRatio || 1, lite ? 1.24 : high ? 1.5 : 1, Math.sqrt(maxPixels / (w * h)));
    const pixels = base * ratio;
    // In r128 setting pixel ratio and size separately can reallocate the buffer twice.
    if (canvas.width !== Math.floor(w * pixels) || canvas.height !== Math.floor(h * pixels))
      R.setDrawingBufferSize(w, h, pixels);
    compose();
    dirty = true;
  }
  function compose() {
    const w = canvas.clientWidth || innerWidth,
      h = canvas.clientHeight || innerHeight;
    cam.clearViewOffset();
    cam.aspect = w / h;
    cam.fov = w < h ? 80 : 65;
    if (state.carrier === 'hands' && !state.sale.packed) {
      for (const line of state.sale.lines) {
        const parcel = objects.get(line.uid);
        if (parcel?.parent !== cam || state.sale.filling === line.uid) continue;
        handLoadPosition(line.id, transfer?.mesh === parcel ? to : parcel.position);
      }
    }
    if (state.sidePanel) {
      if (w > 560 || h <= 520) cam.setViewOffset(w, h, Math.min(202, w * 0.2), 0, w, h);
      else cam.setViewOffset(w, h, 0, h * 0.226, w, h);
    }
    cam.updateProjectionMatrix();
    dirty = true;
  }
  let sizeTimer: number | undefined;
  let lastWidth = canvas.clientWidth,
    lastHeight = canvas.clientHeight;
  const ro = new ResizeObserver(() => {
    if (lastWidth === canvas.clientWidth && lastHeight === canvas.clientHeight) return;
    if ((lastWidth > lastHeight) !== (canvas.clientWidth > canvas.clientHeight)) resetPointer();
    lastWidth = canvas.clientWidth;
    lastHeight = canvas.clientHeight;
    // The browser can send a whole burst while its side pane is being dragged.
    // Keep the view aligned, then allocate one new framebuffer at the final size.
    compose();
    window.clearTimeout(sizeTimer);
    sizeTimer = window.setTimeout(resize, 90);
  });
  ro.observe(canvas);
  resize();
  // r128 does not cull deformed characters against the animated skeleton.
  const staff = [clerk.group, tills[0].cashier.group, tills[1].cashier.group];
  const staffDetail = staff.map((g, index) =>
    detail.person(g, (index === 2 ? models.leyla : index === 1 && !models.woman) ? 'business-woman' : 'casual-woman'),
  );
  const uniformBox = new THREE.Box3();
  const sphere = new THREE.Sphere(new V(), 1.14),
    planes = new THREE.Frustum(),
    clip = new THREE.Matrix4();
  S.updateMatrixWorld(true);
  S.matrixAutoUpdate = false;
  for (const chunk of chunks) {
    chunk.prices.parent!.matrixAutoUpdate = false;
    chunk.prices.traverse((m) => (m.matrixAutoUpdate = false));
  }
  S.traverse((m) => {
    if (m instanceof THREE.InstancedMesh) m.matrixAutoUpdate = false;
  });
  function updateVisibility(dt = 0) {
    const economy =
      state.quality !== 'high' && (lite || state.quality === 'eco' || state.quality === 'fast' || ratio < 0.8);
    planes.setFromProjectionMatrix(clip.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const road = street(planes,cam.position,t);
    if (!warming && tick % 4 === 0) {
      const openness = THREE.MathUtils.smoothstep(cam.position.z,INNER.z1-4,INNER.z1)
        * (1 - THREE.MathUtils.smoothstep(Math.abs(cam.position.x - LANE_OUT),2.25,5));
      sfx.traffic((road?.level ?? 0) * openness,road?.pan ?? 0, state.leaving);
    }
    k.cullStatic(planes, cam.position, stock.occluded);
    bay.visible = planes.intersectsBox(bayBox) && bayBox.distanceToPoint(cam.position) < 20;
    for (let i = 0; i < staff.length; i++) {
      const g = staff[i];
      sphere.center.setFromMatrixPosition(g.matrixWorld);
      sphere.center.y += 0.95;
      g.visible = planes.intersectsSphere(sphere);
      if (g.visible) {
        const { x, z } = sphere.center;
        uniformBox.min.set(x - 0.84, 0, z - 0.84);
        uniformBox.max.set(x + 0.84, 1.84, z + 0.84);
        g.visible = !stock.occluded(cam.position, uniformBox);
      }
      if (g.visible) staffDetail[i](sphere.center.distanceToSquared(cam.position));
    }
    visitors(dt, planes, cam.position, pos, cart.visible ? cart.position : undefined);
    stock.update(cam, 1.7, economy);
  }
  let nextPhoto = 0;
  const trayPoint = new V();
  function supportTray(id: string, point: THREE.Vector3, tilt: number, bottom: number, twoHands: boolean) {
    // The outer thumb clears the rim. The highest fingertips of the flat grip
    // are 31 mm above its reference point. Tilt the whole contact plane together.
    const offset = specOf(id).w * 0.5 - 0.024;
    const y = bottom - 0.032;
    trayPoint.set(point.x, point.y + y * Math.cos(tilt), point.z + y * Math.sin(tilt));
    right.at('flat', trayPoint.x + offset, trayPoint.y, trayPoint.z, 0.08, 0.28, Math.PI);
    right.anchor.rotation.x = tilt;
    if (twoHands && id === 'tendir') {
      left.at('flat', trayPoint.x - offset, trayPoint.y, trayPoint.z, 0.08, 0.28, Math.PI);
      left.anchor.rotation.x = tilt;
    }
  }
  const VIEW = 1;
  let viewLights = false;
  function frame(time: number) {
    if (disposeFlag) return;
    raf = requestAnimationFrame(frame);
    if (warming || inactive || document.hidden || (state.paused && !dirty && !journey)) return;
    const delta = lastTime ? time - lastTime : 0;
    if (!dirty && state.quality === 'eco' && delta > 0 && delta < 31) return;
    const begin = performance.now();
    const dt = Math.min(0.12, Math.max(0.001, delta * 0.001));
    if (journey) {
      lastTime = time;
      dirty = false;
      journey.draw(dt, state.reduce);
      return;
    }
    if (!state.paused && delta > 0) {
      stats.add(delta, R.info.render.calls, R.info.render.triangles, cpuMs);
      if (state.quality === 'auto' || state.quality === 'fast') {
        const scale = budget.sample(delta, !dest && !state.panel && state.held === null, state.quality === 'fast');
        if (scale !== undefined) {
          ratio = scale;
          resize();
        }
      }
    }
    lastTime = time;
    dirty = false;
    if (!state.paused) {
      t += dt;
      if (state.leaving) walkOutside(dt);
      else if (still()) {
        dx = dz = 0;
        sfx.roll(0);
        cam.position.copy(pos);
        cam.rotation.set(pitch, yaw, 0);
        cam.updateMatrixWorld(true);
      } else {
        // Move in small increments on slower devices so the cart can't cross a collision boundary.
        const steps = Math.ceil(dt / 0.05);
        for (let i = 0; i < steps; i++) step(dt / steps);
      }
      if (transfer) {
        const u = Math.min(1, (transfer.elapsed += dt) / 0.345);
        const q = u * u * (3 - 2 * u);
        transfer.mesh.position.lerpVectors(from, to, q);
        transfer.mesh.position.y += Math.sin(q * Math.PI) * 0.122;
        if (u >= 1) transfer = null;
      }
      animateScan(dt);
      world.update(dt, t, pos);
      info.update(dt, t, pos, state.reduce);
      const now = nearby(pos.x, pos.z);
      if (now !== active) {
        active = now;
        o.stop(now);
      }
      if (rollTime > 0) {
        rollTime -= dt;
        for (const r of rolls) {
          if (Math.abs(pos.z - r.tail.parent!.position.z) < 1.4) {
            r.tube.rotation.y += dt * 6;
            r.tail.scale.y = 1 + Math.sin(Math.max(0, rollTime) * 6) * 0.7;
          }
        }
      }
      const printing = state.stage === 'print';
      if (state.station)
        scales[state.station - 1].slip.scale.z = printing
          ? Math.min(1, scales[state.station - 1].slip.scale.z + dt)
          : 1;
      clerk.update(dt, t, pos, state.station === 1 ? 0.5 + Math.sin(t * 3) * 0.22 : 0);
      tills.forEach((a) => a.update(dt, t, pos));
      sfx.tick(dt);
    }
    updateVisibility(state.paused ? 0 : dt);
    // Reuse the shelf photo queue instead of fetching the whole PLU panel
    // when the customer puts the first bag on the self-service scale.
    if (
      nextPhoto < weighted.length &&
      tick % 6 === 0 &&
      !state.panel &&
      (dest === STOPS.t2 || (state.sale.lines.length > 0 && Math.hypot(pos.x - STOPS.t2.x, pos.z - STOPS.t2.z) < 3))
    ) {
      if (P.requestPhoto(weighted[nextPhoto])) nextPhoto++;
    }

    if (++tick % 4 === 0 && !state.paused) {
      const f = cast(mx, my);
      if (f?.key !== hover?.key || f?.close !== hover?.close || f?.back !== hover?.back) {
        hover = f;
        o.focus(f);
      }
    }
    if (state.held !== null) {
      const s = specOf(items[state.held].id);
      const distance = Math.max(0.402, s.h * 1.66, s.w * (cam.aspect < 1 ? 1.88 : 1.46));
      const z = -Math.max(0.355, distance / zoom);
      pickTime = Math.max(0, pickTime - dt);
      heldRoot.position.lerpVectors(origin, v.set(0.018, -0.034, z), 1 - (pickTime / 0.28) ** 2);
      if (isBake(items[state.held].id)) heldRoot.rotation.set(0.34, spin, 0);
      else heldRoot.rotation.set(0.04, spin, s.shape === 'long' ? -0.116 : -0.018);
    }
    hands.clear();
    const { sale, carrier, held } = state;
    const carried =
      carrier === 'hands' &&
      !sale.packed &&
      sale.lines.find((l) => l.uid !== sale.filling && !sale.scanned.includes(l.uid) && l.uid !== state.scaleLine);
    const bag = sale.roll ? emptyBag : sale.filling !== null ? objects.get(sale.filling) : undefined;
    const activeHands = (!state.panel || state.leaving) && !state.paused;
    if (activeHands && bag) {
      const flat = sale.roll === 'flat';
      const halfWidth = sale.roll ? 0.12 : 0.155;
      const reach = Math.min(0.16, Math.max(0.015, cam.aspect * 0.34 - 0.15));
      const center = held !== null || sale.filling !== null ? -reach : -0.024;
      const depth = sale.roll ? -0.545 : -0.575;
      const lip = -0.139 + (state.reduce ? 0 : Math.sin(t * 2.35) * 0.002);
      bag.position.set(center, lip - (sale.roll ? 0.288 : 0.276), depth);
      left.at('pinch', center - halfWidth, lip, depth + (flat ? 0 : 0.01), 0.99, 0.42, 0.23);
      if (held === null && sale.roll)
        right.at('pinch', center + halfWidth, lip - 0.004, depth + (flat ? 0 : 0.014), 0.94, 0.38, 0.18);
    } else if (activeHands && carried) {
      const parcel = objects.get(carried.uid);
      if (parcel) parcel.visible = held === null;
      if (parcel?.visible) {
        const p = parcel.position;
        if (loose(carried.id) && !['red-cabbage', 'pumpkin-mini'].includes(carried.id)) {
          left.at('pinch', p.x + 0.008, p.y + 0.227, p.z + 0.012, 1.03, 0.39, 0.12);
        } else if (isBake(carried.id)) supportTray(carried.id, p, 0, 0, true);
        else right.support(p, specOf(carried.id).h, specOf(carried.id).d, false);
      }
    } else if (activeHands && carrier === 'basket' && basket.visible) {
      const p = basket.position;
      left.at('rail', p.x, p.y + 0.41, p.z, 0.58, 0.2, 0.08);
    } else if (activeHands && held === null && carrier === 'cart' && !parked && Math.abs(turn(yaw, cartYaw)) < 0.75) {
      handleRotation.copy(cam.quaternion).invert().multiply(cart.quaternion);
      for (let side = -1; side <= 1; side += 2) {
        const hand = side < 0 ? left : right;
        const p = handlePoint.set(side * 0.17, CART_HANDLE.y, CART_HANDLE.z);
        cam.worldToLocal(cart.localToWorld(p));
        hand.at('rail', p.x, p.y, p.z, 0.12, 0.055, 0);
        hand.anchor.quaternion.copy(handleRotation);
      }
    }
    if (activeHands && held !== null) {
      const item = items[held],
        s = specOf(item.id),
        height = s.h * heldRoot.children[0].scale.y;
      const bottom = v.copy(heldRoot.position);
      bottom.y -= height * 0.5;
      if (bottom.z > -0.83) {
        if (isBake(item.id))
          supportTray(item.id, heldRoot.position, heldRoot.rotation.x, -height * 0.5 - 0.004, !left.anchor.visible);
        else right.support(bottom, height, s.d, LONG.has(item.id));
      }
    }
    R.info.reset();
    R.clear();
    // First-person view model: everything carried on the camera (hands, basket, bags, the item
    // in hand) is drawn after the store on a cleared depth buffer, so it never cuts into shelves
    // or produce when the player stands close and looks down.
    if (!viewLights) {
      S.traverse((o) => {
        if ((o as THREE.Light).isLight) o.layers.enable(VIEW);
      });
      viewLights = true;
    }
    for (const child of cam.children) child.traverse((o) => o.layers.set(VIEW));
    cam.layers.set(0);
    R.render(S, cam);
    const background = S.background;
    S.background = null;
    cam.layers.set(VIEW);
    R.clearDepth();
    R.render(S, cam);
    S.background = background;
    cam.layers.set(0);
    cpuMs = performance.now() - begin;
    if (cpuMs < 12 || tick % 8 === 0) P.upload(time);
  }
  cam.position.copy(pos);
  cam.rotation.set(pitch, yaw, 0);
  cam.updateMatrixWorld(true);
  raf = requestAnimationFrame(frame);
  return {
    // Warm up common shaders and textures at a tiny scissor while the loading screen is up.
    async prepare() {
      // The item in hand uses a different shader variant from the instanced shelf mesh.
      const sample = targets.get('cucumber')?.[0];
      if (sample) heldRoot.add(model(sample.key));
      for (const id of [
        'tendir',
        'paxlava',
        'sekerbura',
        'qogal',
        'apple',
        'apple-pink-lady',
        'apple-granny-smith',
        'mango',
        'pear',
        'orange',
        'tomato',
        'potato',
      ]) {
        const fruit = targets.get(id)?.[0];
        if (fruit) {
          heldRoot.add(model(fruit.key));
          if (isBake(id)) heldRoot.add(details.bakeryWrap(id));
        }
      }
      heldRoot.visible = cart.visible = emptyBag.visible = true;

      heldRoot.position.set(0, 0, -0.54);
      emptyBag.position.set(-0.22, -0.37, -0.54);
      const start = cam.position.clone(),
        rotation = cam.rotation.clone();
      const views = [
        [11.5, 13.25, 14, 13.1],
        [LANE_OUT, INNER.z1 - 0.6, LANE_OUT, INNER.z1 + 6],
        [9, -12, 9, -15],
        [12, 5, 16, 5],
        // Warm the busiest turns on the first trip: both ends of drinks, the
        // dairy fridge and the near and far levels of the produce trays.
        [3, 8.6, 1, 6.5],
        [-7, 8.5, -5, 6.4],
        [-18, -12, -19.3, -12],
        [-11.86, 9.28, -11.86, 8.32],
        [-10, 9.9, -15.9, 8],
        [15.82, 14.8, 15.82, 12.5],
        [14, 14, 16, 16],
        [-17, 9, -19, 9],
        [4, 16, -1, 13],
        [1, 11, 0, 13],
        [-11.7, 6.35, -11.7, 7.55],
        [-6, 11, -7, 13],
        [-9.4, 10.35, -5.5, 12.9],
      ];
      const priceMaps = new Set<THREE.Texture>();
      for (const { prices } of chunks) {
        prices.traverse((mesh) => {
          if (mesh instanceof THREE.Mesh && mesh.material.map) priceMaps.add(mesh.material.map);
        });
      }
      const maps = Array.from(priceMaps);
      const perView = Math.ceil(maps.length / views.length);
      try {
        let poseIndex = 0;
        for (const [x, z, tx, tz] of views) {
          await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
          if (disposeFlag) return;
          // Draw both floor variants while loading, before either can be selected in play.
          for (let i = 0; i < perView && maps.length; i++) R.initTexture(maps.pop()!);
          P.upload(performance.now());
          world.fastFloor(poseIndex === 1);
          hands.warmup(poseIndex++);
          cam.position.set(x, eye, z);
          cart.position.set(x, 0.43, z - 0.98);
          cam.lookAt(tx, 1.03, tz);
          cam.updateMatrixWorld(true);
          updateVisibility();
          R.setScissor(0, 0, 2, 2);
          R.setScissorTest(true);
          R.clear();
          R.render(S, cam);
          R.setScissorTest(false);
        }
        // Run the actual entry view once at its final resolution while the loading
        // screen is still up. This warms the full-size attachments as well as shaders.
        heldRoot.visible = cart.visible = emptyBag.visible = false;
        hands.clear();
        cam.position.copy(start);
        cam.rotation.copy(rotation);
        cam.updateMatrixWorld(true);
        updateVisibility();
        R.clear();
        R.render(S, cam);
        // Let queued uploads and shader work finish without blocking input via gl.finish().
        if (R.capabilities.isWebGL2) {
          const gl = R.getContext() as WebGL2RenderingContext;
          const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
          if (sync) {
            gl.flush();
            const deadline = performance.now() + 1200;
            while (
              !disposeFlag &&
              performance.now() < deadline &&
              gl.clientWaitSync(sync, 0, 0) === gl.TIMEOUT_EXPIRED
            ) {
              await new Promise<void>((done) => requestAnimationFrame(() => done()));
            }
            gl.deleteSync(sync);
          }
        }
      } finally {
        heldRoot.clear();
        heldRoot.visible = cart.visible = emptyBag.visible = false;
        hands.clear();
        cart.position.set(0, 0.43, 0);
        cam.position.copy(start);
        cam.rotation.copy(rotation);
        world.fastFloor(state.quality === 'fast' || state.quality === 'eco');
        warming = false;
        cam.updateMatrixWorld(true);
        dirty = true;
      }
    },
    update,
    go,
    toggleCart,
    nearCart,
    runScan,
    cancelWalk,
    setStick(x: number, y: number) {
      if (x || y) cancelWalk();
      stick.x = x;
      stick.y = y;
    },
    interact: () => act(),
    enableSound: () => sfx.resume(),
    item: (key: number) => items[key]?.id,
    nearItem(key: number) {
      const a = flat[key];
      return !!a && Math.hypot(pos.x - a.p.x, pos.z - a.p.z) < 1.25;
    },
    lock() {
      sfx.resume();
      wantLock = true;
      relock(false);
    },
    face(stop: Stop) {
      orient(stop === 'info' ? { x: 13.9, y: 1.36, z: 13.81 } : STOPS[stop].look);
      dirty = true;
    },
    pose(): Pose {
      return { x: pos.x, z: pos.z, yaw, pitch };
    },
    beginJourney(trip: Journey) {
      journey = journeyScene(k, models, trip, sfx);
      lastTime = 0;
    },
    reset(p?: Pose) {
      journey?.dispose();
      journey = undefined;
      scanRun = null;
      tills.forEach((t) => {
        t.belt(false);
        t.resetPos();
      });
      clear();
      cancelWalk();
      stats.reset();
      active = null;
      o.stop(null);
      hover = null;
      o.focus(null);
      mx = my = 0;
      setPark(false);
      dx = dz = 0;
      // Old saves can predate the bakery footprint.
      if (p && blocked(p.x, p.z)) p = undefined;
      pos.set(p?.x ?? SPAWN.x, eye, p?.z ?? SPAWN.z);
      yaw = cartYaw = p?.yaw ?? (cam.aspect < 0.88 ? -0.746 : SPAWN.yaw);
      pitch = p?.pitch ?? -0.11;
      cam.position.copy(pos);
      cam.rotation.set(pitch, yaw, 0);
      dirty = true;
    },
    report() {
      return {
        ...stats.report(),
        width: canvas.width,
        height: canvas.height,
        textures: R.info.memory.textures,
        geometries: R.info.memory.geometries,
      };
    },
    dispose() {
      disposeFlag = true;
      cancelAnimationFrame(raf);
      input.abort();
      ro.disconnect();
      window.clearTimeout(sizeTimer);
      unlock();
      journey?.dispose();
      sfx.dispose();
      P.dispose();
      detail.dispose();
      details.dispose();
      const geometries = new Set<THREE.BufferGeometry>(),
        materials = new Set<THREE.Material>(),
        textures = new Set<THREE.Texture>();
      S.traverse((obj) => {
        if (obj instanceof THREE.InstancedMesh) obj.dispose();
        if (obj instanceof THREE.SkinnedMesh) obj.skeleton.boneTexture?.dispose();
        if (obj instanceof THREE.DirectionalLight && obj.shadow.map instanceof THREE.WebGLRenderTarget)
          obj.shadow.map.dispose();
        const m = obj as THREE.Mesh;
        if (m.geometry) geometries.add(m.geometry);
        if (m.material) for (const mat of Array.isArray(m.material) ? m.material : [m.material]) materials.add(mat);
      });
      for (const mat of materials) {
        for (const t of Object.values(mat)) if (t instanceof THREE.Texture) textures.add(t);
        mat.dispose();
      }
      geometries.forEach((g) => g.dispose());
      textures.forEach((t) => t.dispose());
      environment.dispose();
      R.dispose();
    },
  };
}
