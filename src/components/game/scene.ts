/**
 * Oyunun 3D mağazası (three.js): birinci şəxsdən gəzinti, rəflərdən məhsul götürmək.
 * React tərəfi yalnız HUD-u idarə edir; səhnə `onPick`, `onHover`, `onZone` ilə xəbər verir.
 *
 * Bu fayl oyun məntiqidir (hərəkət, götürmək, araba, kassa). Görünüşün hissələri `gfx/` qovluğundadır:
 * kit (alətlər), environment (otaq və işıq), shelves + products (rəflər və qablaşdırma), cart (araba),
 * checkout + characters (kassa və personajlar), scale (meyvə-tərəvəz tərəzisi), sfx (səslər).
 */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { createKit } from './gfx/kit';
import { buildEnvironment, buildLobby } from './gfx/environment';
import { SHELF_FACES } from '@/data/game';
import { buildShelves } from './gfx/shelves';
import { displayStock } from './gfx/stock';
import { buildTill, BELT } from './gfx/checkout';
import { createProducts, specOf } from './gfx/products';
import type { ProduceModels } from './gfx/produceModels';
import type { StaffModels } from './gfx/staffModels';
import { BOUNDS, SOLIDS, SPAWN, PAD, PLAYER_RADIUS, LANES, TILL_X, SCALE_PAD } from './gfx/layout';
import { buildBag, buildScale, labelTexture, type BagModel, type LabelInfo } from './gfx/scale';
import { buildWayfinding } from './gfx/wayfinding';
import { buildShoppers } from './gfx/shoppers';
import { buildCart, CartPack, type CartItem } from './gfx/cart';
import { createSfx } from './gfx/sfx';
import { softGlow } from './gfx/textures';

const EYE = 1.6;
const REACH = 3.4;
/** Siçanla baxış (brauzer FPS oyunlarındakı kimi): 1 piksel hərəkət = bu qədər radian, gecikməsiz */
const MOUSE = 0.0022;
const PITCH = 1.2;
const WALK = 4.4;
const clampPitch = (v: number) => Math.max(-PITCH, Math.min(PITCH, v));
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

export type Move = 'forward' | 'back' | 'left' | 'right' | 'turnLeft' | 'turnRight';

/** tərəzidə çəkiləcək kisə: arabadakı ədədlər (`keys`) və çap olunacaq etiket */
export interface WeighBag extends LabelInfo { id: string; keys: number[] }
/** kassada oxunan bir sətir: tək məhsul və ya etiketli kisə (bir barkod) */
export interface ScanLine { id: string; keys: number[]; name: string; price: string; label?: LabelInfo }

interface GameOptions {
  canvas: HTMLCanvasElement;
  /** meyvə-tərəvəzin real modelləri; yoxdursa prosedur modellər qurulur */
  produce?: ProduceModels | null;
  /** işçilərin (kassirlər, xidmət) real modelləri; yoxdursa prosedur personajlar */
  staff?: StaffModels | null;
  /** marketdə gəzən alıcıların modelləri; yoxdursa alıcı olmur */
  shoppers?: StaffModels | null;
  info: (id: string) => { name: string; price: string };
  /** Məhsul götürüldü. `key` – rəfdəki konkret ədəd (geri qaytarmaq üçün) */
  onPick: (id: string, key: number) => void;
  onTooFar: () => void;
  onHover: (id: string | null, x: number, y: number) => void;
  onZone: (atCheckout: boolean) => void;
  onCheckoutClick: () => void;
  /** oyunçu tərəzinin qarşısındakı yaşıl zonaya girdi / çıxdı */
  onScaleZone: (atScale: boolean) => void;
  /** tərəzi masasına klik */
  onScaleClick: () => void;
  /** siçan oyuna kilidləndi / buraxıldı (Esc) */
  onLock: (locked: boolean) => void;
  /** siçan kilidini oyunçu özü açdı (Esc, başqa pəncərəyə keçid): oyun dayandırılmalıdır */
  onEscape: () => void;
  /** məhsul rəfdən çıxıb gözün qarşısına gəldi (baxış kartı); null – baxış bitdi */
  onInspect: (id: string | null, key: number) => void;
  /** Backspace / sağ klik: arabadakı sonuncu məhsulu rəfə qaytarmaq istəyi */
  onUndo: () => void;
}

export interface GameController {
  /** siçanı oyuna kilidləyir – yalnız istifadəçinin klikindən çağırılmalıdır */
  lock: () => void;
  setMove: (m: Move, on: boolean) => void;
  /** ekran cövstikası: x – sağa/sola, y – irəli/geri, hər biri -1..1 */
  setStick: (x: number, y: number) => void;
  putBack: (key: number) => void;
  /** baxılan məhsulu arabaya atır / rəfə qaytarır */
  confirm: () => void;
  release: () => void;
  /** arabadakı məhsulları lentə qoyur, kassir barkodlarını sətir-sətir oxudur; bitəndə onDone */
  checkout: (lines: ScanLine[], onScan: (line: number) => void, onDone: () => void) => void;
  /** işçi kisələri bir-bir tərəziyə qoyur, etiket çap edib yapışdırır və arabaya qaytarır */
  weigh: (bags: WeighBag[], onLabel: (bag: number) => void, onDone: () => void) => void;
  /** oxunmuş məhsulları arabaya qaytarır (ödəniş baş tutmayanda) */
  unscan: () => void;
  /** ödəniş nəticəsi: kassir cavab verir, səs çalınır */
  celebrate: (ok: boolean) => void;
  reset: () => void;
  /** yoxlama üçün: oyunçunu verilmiş yerə qoyur (x, z, baxış bucağı, əyilmə) */
  teleport: (x: number, z: number, yaw?: number, pitch?: number) => void;
  /** keepHeld – fasilədə gözün qarşısındakı məhsul rəfə qaytarılmır */
  setPaused: (paused: boolean, keepHeld?: boolean) => void;
  dispose: () => void;
}

export function createGame(o: GameOptions): GameController {
  const { canvas } = o;
  // telefonda yüngül rejim: kölgəsiz, hamarlamasız və daha az piksellə
  const lite = window.matchMedia('(pointer: coarse)').matches;
  const R = new THREE.WebGLRenderer({ canvas, antialias: !lite, powerPreference: 'high-performance' });
  R.setPixelRatio(Math.min(window.devicePixelRatio || 1, lite ? 1.15 : 1.6));
  // düzgün rəng: teksturalar sRGB, çıxış sRGB, kinematik ton xəritəsi (ACES)
  R.outputEncoding = THREE.sRGBEncoding;
  R.toneMapping = THREE.ACESFilmicToneMapping;
  R.toneMappingExposure = 0.95;
  R.shadowMap.enabled = !lite;
  R.shadowMap.type = THREE.PCFSoftShadowMap;
  R.shadowMap.autoUpdate = false; // Kölgə xəritəsi ilk kadrda hazırlanır.
  R.autoClear = false; // iki keçid: dünya, sonra əldəki araba və məhsul
  const S = new THREE.Scene();
  S.background = new THREE.Color(0x1b1c1e);
  /** "əl" qatı: araba və əldəki məhsul ayrıca çəkilir (divara/rəfə girib kəsilmir) */
  const O = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(66, 1, 0.05, 80);
  cam.rotation.order = 'YXZ';

  // yumşaq otaq işığı: parlaq səthlərdə real əksolunma
  const pmrem = new THREE.PMREMGenerator(R);
  const environment = pmrem.fromScene(new RoomEnvironment(), 0.04);
  pmrem.dispose();
  const kit = createKit(R, S, environment.texture, lite);
  kit.staff = o.staff ?? null;
  const sfx = createSfx();
  const world = buildEnvironment(kit);
  world.onDoor((open) => sfx.door(open));

  /* ---------- məhsul modelləri və rəflər ---------- */
  const P = createProducts(kit, (id) => o.info(id).name, o.produce ?? null);
  const prototype = (id: string) => P.prototype(id).group;
  const { items, chunks } = buildShelves(kit, SHELF_FACES, {
    info: o.info, jitter: P.jitter, onProducePhoto: P.onProducePhoto
  });
  const stock = displayStock(kit, chunks, P);
  const hits = stock.hits;
  const setVisible = (index: number, on: boolean) => {
    if (items[index]) stock.setVisible(items[index], on);
  };
  // 3 kassa: ortadakı (2) oynanır, qalan ikisi kassirli bəzəkdir
  const till = buildTill(kit, { x: TILL_X, n: LANES.indexOf(TILL_X) + 1 });
  const sideTills = LANES.filter((x) => x !== TILL_X).map((x) => buildTill(kit, { x, n: LANES.indexOf(x) + 1, playable: false }));
  const scale = buildScale(kit);
  buildWayfinding(kit);
  kit.flush();
  kit.shadowDirty();

  /* ---------- əl qatı: işıq, araba ---------- */
  O.add(new THREE.HemisphereLight(kit.srgb('#fffaf2'), kit.srgb('#8f8a80'), 0.5));
  const handKey = new THREE.DirectionalLight(kit.srgb('#fff2dc'), 0.6);
  handKey.position.set(0.5, 2, 1);
  O.add(handKey, handKey.target);
  const handFill = new THREE.DirectionalLight(kit.srgb('#dfe8ff'), 0.25);
  handFill.position.set(-1, 0.3, 0.5);
  O.add(handFill);
  const rig = new THREE.Group();
  O.add(rig);
  const cartG = new THREE.Group();
  rig.add(cartG);
  const cart = buildCart(kit);
  cartG.add(cart);
  const lobby = buildLobby(kit, cart);
  const shoppers = buildShoppers(kit, o.shoppers ?? null, cart, prototype);
  const cartBase = { s: 0.9, y: -0.64, z: -1.0, tilt: 0.42 };
  let cartBump = 0; // məhsul düşəndə araba azca yırğalanır
  const pack = new CartPack();

  // əl qatının məhsul modelləri: ayrıca (klon) materiallar, yalnız bu qatda işləyir
  const overlayCache = new Map<string, THREE.Group>();
  const overlayProto = (id: string) => {
    let g = overlayCache.get(id);
    if (!g) {
      g = prototype(id).clone();
      g.traverse((n) => {
        const m = n as THREE.Mesh;
        if (!m.isMesh) return;
        const one = (x: THREE.Material) => x.clone();
        m.material = Array.isArray(m.material) ? m.material.map(one) : one(m.material);
        m.castShadow = false;
      });
      overlayCache.set(id, g);
    }
    return g;
  };

  /* ---------- sparklar: məhsul arabaya düşəndə ---------- */
  const SP = 28;
  const sparkTex = softGlow(kit, 'rgba(255,235,150,1)');
  const sparks = Array.from({ length: SP }, () => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: sparkTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, toneMapped: false }));
    s.scale.setScalar(0.06);
    O.add(s);
    return { s, v: new THREE.Vector3(), life: 0 };
  });
  let sparkAt = 0;
  const burst = (at: THREE.Vector3, n = 10) => {
    for (let i = 0; i < n; i++) {
      const p = sparks[sparkAt++ % SP];
      p.s.position.copy(at);
      p.v.set((Math.random() - 0.5) * 0.9, 0.5 + Math.random() * 0.7, (Math.random() - 0.5) * 0.9);
      p.life = 0.55;
    }
  };

  /* ---------- baxılan məhsulun çərçivəsi ---------- */
  const unit = new THREE.BoxGeometry(1, 1, 1);
  const glowLine = new THREE.LineBasicMaterial({ color: 0xffd23f, transparent: true, depthWrite: false, toneMapped: false });
  const glowFill = new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.2, depthWrite: false, toneMapped: false });
  const glow = new THREE.LineSegments(new THREE.EdgesGeometry(unit), glowLine);
  glow.add(new THREE.Mesh(unit, glowFill));
  glow.visible = false;
  S.add(glow);
  const mark = (index: number) => {
    const hit = index >= 0 ? items[index].hit : null;
    glow.visible = !!hit;
    if (!hit) return;
    hit.matrixWorld.decompose(glow.position, glow.quaternion, glow.scale);
  };

  /* ---------- hərəkət ---------- */
  const solids = SOLIDS;
  const blocked = (x: number, z: number) => solids.some((b) => x > b.x0 - PLAYER_RADIUS && x < b.x1 + PLAYER_RADIUS && z > b.z0 - PLAYER_RADIUS && z < b.z1 + PLAYER_RADIUS);
  const pos = new THREE.Vector3(SPAWN.x, EYE, SPAWN.z);
  let yaw: number = SPAWN.yaw, pitch = -0.08;
  const moves = new Set<Move>();
  const stick = { x: 0, y: 0 };
  const KEYS: Record<string, Move> = { KeyW: 'forward', ArrowUp: 'forward', KeyS: 'back', ArrowDown: 'back', KeyA: 'left', KeyD: 'right', ArrowLeft: 'turnLeft', ArrowRight: 'turnRight', KeyQ: 'turnLeft', KeyE: 'turnRight' };
  let paused = true;
  /** kassa və ya tərəzi işləyir: oyunçu gözləyir */
  const busy = () => !!scan || !!weighing;
  const onKey = (down: boolean) => (e: KeyboardEvent) => {
    if (busy()) return;
    // baxılan məhsul: Enter / Boşluq – arabaya, Backspace – rəfə qaytar
    if (down && !held && !paused && e.code === 'Backspace') { e.preventDefault(); o.onUndo(); return; }
    if (down && held && !paused && (e.code === 'Enter' || e.code === 'Space' || e.code === 'Backspace')) {
      e.preventDefault();
      if (e.code === 'Backspace') release(); else confirm();
      return;
    }
    const m = KEYS[e.code];
    if (!m || (down && paused)) return;
    e.preventDefault();
    if (down) moves.add(m); else moves.delete(m);
  };
  const keyDown = onKey(true), keyUp = onKey(false);
  const clearMoves = () => moves.clear();

  const ray = new THREE.Raycaster();
  const mouse = new THREE.Vector2();
  let drag: { x: number; y: number; moved: boolean; id: number } | null = null;
  let hover: { cx: number; cy: number } | null = null;
  /** siçan kilidi dəstəklənmirsə siçan da barmaq kimi sürüşdürür */
  const noLock = !canvas.requestPointerLock || !window.matchMedia('(pointer: fine)').matches;
  const locked = () => document.pointerLockElement === canvas;
  /** kilidi oyun özü açır (kassa, fasilə): bu, Esc sayılmır */
  let ownExit = false;
  const unlock = () => { if (!locked()) return; ownExit = true; document.exitPointerLock(); };
  const lock = () => {
    sfx.resume();
    if (noLock || locked()) return;
    // xam hərəkət (sistemin sürətləndirməsi olmadan); dəstəklənmirsə adi kilid
    const plain = () => Promise.resolve(canvas.requestPointerLock()).catch(() => {});
    try {
      const raw = canvas.requestPointerLock({ unadjustedMovement: true }) as unknown as Promise<void> | undefined;
      raw?.catch((e: DOMException) => { if (e.name === 'NotSupportedError') plain(); });
    } catch { plain(); }
  };
  const lockChange = () => {
    drag = null;
    if (!locked()) { moves.clear(); mark(-1); o.onHover(null, 0, 0); }
    o.onLock(locked());
    if (!locked()) {
      if (!ownExit && !paused) o.onEscape();
      ownExit = false;
    }
  };
  const lockError = () => { if (!document.hasFocus()) return; o.onLock(false); };
  const look = (e: MouseEvent) => {
    if (paused || busy() || !locked()) return;
    // bəzi brauzerlərdə nadir hallarda çox böyük sıçrayış gəlir – kəsilir
    const dx = Math.max(-300, Math.min(300, e.movementX)), dy = Math.max(-300, Math.min(300, e.movementY));
    yaw -= dx * MOUSE;
    pitch = clampPitch(pitch - dy * MOUSE);
  };
  /** klik/toxunuş: göstərilən nöqtədəki məhsulu götürür */
  const take = (clientX: number, clientY: number) => {
    // məhsul gözün qarşısındadırsa, klik onu arabaya atır
    if (held) { confirm(); return; }
    const hit = cast(clientX, clientY);
    if (!hit) return;
    const index = hit.object.userData.index as number;
    if (hit.distance > (index < 0 ? 5 : REACH)) { o.onTooFar(); return; }
    if (index === -2) { unlock(); o.onScaleClick(); return; }
    if (index < 0) { unlock(); o.onCheckoutClick(); return; }
    beginHold(index);
  };
  const center = () => {
    const r = canvas.getBoundingClientRect();
    return { cx: r.left + r.width / 2, cy: r.top + r.height / 2 };
  };
  const cast = (clientX: number, clientY: number) => {
    const r = canvas.getBoundingClientRect();
    mouse.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(mouse, cam);
    ray.far = REACH + 2;
    return ray.intersectObjects(hits.filter(h => h.visible), false)[0];
  };
  const ease = (t: number) => t * t * (3 - 2 * t);
  const detach = (x?: THREE.Object3D) => x?.parent?.remove(x);
  interface Fly {
    arc?: number;
    obj: THREE.Object3D;
    from: THREE.Vector3;
    to: () => THREE.Vector3;
    s0: number;
    s1: number | (() => number);
    q0: THREE.Quaternion;
    q1?: THREE.Quaternion | (() => THREE.Quaternion);
    t: number;
    dur: number;
    done: () => void;
  }
  const flying: Fly[] = [];
  interface Held { index: number; id: string; holder: THREE.Group; t: number; spin: number; base: number }
  let held: Held | null = null;
  const HOLD_AT = new THREE.Vector3(-0.12, -0.02, -0.95);
  /** arabadakı məhsullar: açar – rəfdəki ədədin nömrəsi (həndəsə: yerləşdirmə CartPack-dadır) */
  const inCart = new Set<number>();
  const tmpQ2 = new THREE.Quaternion();
  /** məhsul modelinin sahibi: mərkəzdə dayanan qrup (fırlanma/miqyas oradan) */
  const pieceOf = (id: string) => {
    const holder = new THREE.Group();
    const model = overlayProto(id).clone();
    model.position.y = -specOf(id).h / 2;
    holder.add(model);
    return holder;
  };
  const makeHolder = (id: string, parent: THREE.Object3D) => {
    const holder = pieceOf(id);
    parent.add(holder);
    return holder;
  };
  /** etiket teksturaları barkoda görə saxlanılır: tərəzidə çap olunan etiket kassada da eynidir */
  const labelCache = new Map<string, THREE.CanvasTexture>();
  const labelTex = (l: LabelInfo) => {
    let t = labelCache.get(l.code);
    if (!t) { t = labelTexture(kit, l); labelCache.set(l.code, t); }
    return t;
  };
  const makeBag = (id: string, n: number, label?: LabelInfo) => {
    const bag = buildBag(() => pieceOf(id), specOf(id), n);
    if (label) bag.setLabel(labelTex(label));
    return bag;
  };
  /** arabadakı ədədləri gizlədir / göstərir (kisə tərəziyə və ya lentə gedəndə) */
  const showKeys = (keys: readonly number[], on: boolean) => pack.items.forEach((it) => { if (keys.includes(it.key)) it.obj.visible = on; });

  // Bir dəfə yalnız bir məhsul lentdədir. Rəfdəki nüsxənin açarı skan boyu saxlanılır.
  interface Scan {
    lines: ScanLine[];
    next: number;
    elapsed: number;
    object?: THREE.Group;
    /** etiketli kisə: mənşəyi dibindədir */
    bag?: BagModel;
    onScan: (line: number) => void;
    done: () => void;
  }
  let scan: Scan | null = null;
  let atTill = false;
  const beltStart = new THREE.Vector3(BELT.start, BELT.y, BELT.lane);
  const scanner = new THREE.Vector3(BELT.scanner, BELT.y, BELT.lane);
  const bag = new THREE.Vector3(0.95, 1.32, BELT.lane);
  const scanTarget = till.group.localToWorld(scanner.clone());

  function advanceScan(state: Scan, dt: number) {
    const line = state.lines[state.next];
    const id = line.id;
    if (!state.object) {
      if (line.label) {
        state.bag = makeBag(id, line.keys.length, line.label);
        state.object = state.bag.group;
        till.group.add(state.object);
        // etiket skanerə (kassirə) baxsın
        state.object.rotation.y = Math.PI / 2;
      } else state.object = makeHolder(id, till.group);
      state.object.scale.setScalar(pack.scale);
    }
    const h = state.object;
    const prev = state.elapsed;
    state.elapsed += dt;
    const elapsed = state.elapsed;
    if (elapsed < 0.4) {
      const u = elapsed / 0.4;
      till.group.worldToLocal(cartG.getWorldPosition(h.position));
      h.position.lerp(beltStart, ease(u));
      h.position.y += Math.sin(Math.PI * u) * 0.36;
      h.scale.setScalar(pack.scale + (1 - pack.scale) * u);
    } else if (elapsed < 0.4 + BELT.seconds) {
      h.position.lerpVectors(beltStart, scanner, (elapsed - 0.4) / BELT.seconds);
      h.scale.setScalar(1);
    } else {
      if (prev < 0.4 + BELT.seconds) {
        till.scanned(line.name, line.price);
        sfx.beep();
        state.onScan(state.next);
      }
      const u = clamp((elapsed - (0.52 + BELT.seconds)) / 0.48, 0, 1);
      h.position.lerpVectors(scanner, bag, ease(u));
      h.position.y += Math.sin(Math.PI * u) * 0.24;
      h.scale.setScalar(1 - u * 0.8);
    }
    if (!state.bag) h.position.y += specOf(id).h * h.scale.y / 2;
    if (elapsed < 1 + BELT.seconds) return;
    detach(h);
    state.bag?.dispose();
    state.bag = undefined;
    state.object = undefined;
    state.elapsed = 0;
    state.next++;
    if (state.next === state.lines.length) {
      scan = null;
      till.belt(false);
      state.done();
    }
  }

  /* ---------- tərəzi: işçi kisəni çəkir, etiket çap edib yapışdırır ---------- */
  interface Weigh {
    bags: WeighBag[];
    next: number;
    t: number;
    bag?: BagModel;
    tag?: THREE.Mesh;
    from: THREE.Vector3;
    shown: string;
    onLabel: (bag: number) => void;
    done: () => void;
  }
  let weighing: Weigh | null = null;
  let atScale = false;
  const tagGeo = new THREE.PlaneGeometry(0.1, 0.0625);
  const W_FLY = 0.6, W_READ = 1.45, W_PRINT = 2.0, W_STICK = 2.45, W_BACK = 2.75, W_END = 3.3;
  const cartSpot = () => cartG.localToWorld(new THREE.Vector3(0, 0.3, 0.05));

  function advanceWeigh(w: Weigh, dt: number) {
    const b = w.bags[w.next];
    if (!w.bag) {
      w.bag = makeBag(b.id, b.keys.length);
      S.add(w.bag.group);
      w.from = cartSpot();
      w.t = 0;
      w.shown = '';
      showKeys(b.keys, false);
      sfx.pick();
    }
    const bag = w.bag.group;
    const prev = w.t;
    w.t += dt;
    const t = w.t;
    if (t < W_FLY) {
      // arabadan tərəzinin lövhəsinə
      const u = ease(t / W_FLY);
      bag.position.lerpVectors(w.from, scale.platter, u);
      bag.position.y += Math.sin(Math.PI * u) * 0.35;
      bag.scale.setScalar(pack.scale + (1 - pack.scale) * u);
    } else if (t < W_STICK) {
      bag.position.copy(scale.platter);
      bag.scale.setScalar(1);
      if (prev < W_FLY) sfx.put();
    }
    // ekranda çəki "sayılır", sonra sabitlənir
    if (t >= W_FLY && t < W_PRINT) {
      const u = clamp((t - W_FLY - 0.1) / (W_READ - W_FLY - 0.3), 0, 1);
      const kg = u < 1 ? b.kg * ease(u) + Math.sin(t * 40) * 0.004 * (1 - u) : b.kg;
      const key = kg.toFixed(3);
      if (key !== w.shown) { w.shown = key; scale.display({ name: b.name, kg: Math.max(0, kg), unit: b.unit, total: u < 1 ? '…' : b.total }); }
    }
    // etiket printerdən çıxır və kisəyə yapışdırılır
    if (t >= W_READ && !w.tag && t < W_STICK) {
      w.tag = new THREE.Mesh(tagGeo, new THREE.MeshBasicMaterial({ map: labelTex(b), toneMapped: false, side: THREE.DoubleSide }));
      w.tag.rotation.x = -Math.PI / 2;
      S.add(w.tag);
      scale.printing(true);
      sfx.beep();
    }
    if (w.tag) {
      const out = scale.slot.clone();
      if (t < W_PRINT) {
        out.z += 0.075 * ease(clamp((t - W_READ) / (W_PRINT - W_READ - 0.1), 0, 1));
        w.tag.position.copy(out);
      } else {
        out.z += 0.075;
        const u = ease(clamp((t - W_PRINT) / (W_STICK - W_PRINT), 0, 1));
        const to = bag.localToWorld(w.bag.labelPos.clone());
        w.tag.position.lerpVectors(out, to, u);
        w.tag.position.y += Math.sin(Math.PI * u) * 0.12;
        w.tag.rotation.x = -Math.PI / 2 * (1 - u);
      }
    }
    if (t >= W_STICK && prev < W_STICK) {
      detach(w.tag);
      (w.tag?.material as THREE.Material | undefined)?.dispose();
      w.tag = undefined;
      w.bag.setLabel(labelTex(b));
      scale.printing(false);
      sfx.drop();
      w.onLabel(w.next);
    }
    if (t >= W_BACK) {
      // etiketli kisə arabaya qayıdır
      const u = ease(clamp((t - W_BACK) / (W_END - W_BACK), 0, 1));
      bag.position.lerpVectors(scale.platter, cartSpot(), u);
      bag.position.y += Math.sin(Math.PI * u) * 0.35;
      bag.scale.setScalar(1 + (pack.scale - 1) * u);
    }
    if (t < W_END) return;
    const to = cartSpot();
    w.bag.dispose();
    w.bag = undefined;
    showKeys(b.keys, true);
    cartBump = 1;
    sfx.drop();
    burst(to, 10);
    w.next++;
    if (w.next === w.bags.length) {
      weighing = null;
      scale.display(null);
      scale.worker.say('Etiket kisənin üstündədir. Kassada ödəyə bilərsiniz!');
      w.done();
    }
  }

  function beginHold(index: number) {
    const item = items[index], spec = specOf(item.id);
    setVisible(index, false);
    sfx.pick();
    const holder = makeHolder(item.id, O);
    item.matrix.decompose(holder.position, holder.quaternion, holder.scale);
    holder.position.y += spec.h / 2;
    holder.scale.setScalar(1);
    held = { index, id: item.id, holder, t: 0, spin: 0, base: Math.max(1, Math.min(3, 0.4 / Math.max(spec.w, spec.h, spec.d))) };
    o.onInspect(item.id, index);
  }
  function confirm() {
    if (!held) return;
    const h = held;
    held = null;
    o.onInspect(null, -1);
    inCart.add(h.index);
    o.onPick(h.id, h.index);
    const spec = specOf(h.id);
    const ci: CartItem = { key: h.index, obj: h.holder, w: spec.w, h: spec.h, d: spec.d, lying: !!spec.flat, pos: new THREE.Vector3(), quat: new THREE.Quaternion() };
    pack.add(ci);
    flying.push({
      obj: h.holder, from: h.holder.position.clone(),
      to: () => cartG.localToWorld(ci.pos.clone()),
      s0: h.holder.scale.x, s1: pack.scale, q0: h.holder.quaternion.clone(),
      q1: () => cartG.getWorldQuaternion(tmpQ2).multiply(ci.quat).clone(),
      t: 0, dur: 0.5,
      done: () => {
        if (!inCart.has(h.index)) { detach(h.holder); return; } // uçuş zamanı geri qaytarılıbsa, arabaya düşmür
        cartG.attach(h.holder);
        h.holder.position.copy(ci.pos);
        h.holder.quaternion.copy(ci.quat);
        h.holder.scale.setScalar(pack.scale);
        cartBump = 1;
        sfx.drop();
        burst(cartG.localToWorld(ci.pos.clone()), 12);
      }
    });
  }
  function release() {
    if (!held) return;
    const h = held, item = items[h.index];
    held = null;
    o.onInspect(null, -1);
    sfx.put();
    const to = new THREE.Vector3(), q1 = new THREE.Quaternion();
    item.matrix.decompose(to, q1, new THREE.Vector3());
    to.y += specOf(h.id).h / 2;
    flying.push({ obj: h.holder, from: h.holder.position.clone(), to: () => to, s0: h.holder.scale.x, s1: 1, q0: h.holder.quaternion.clone(), q1, t: 0, dur: 0.4, done: () => { detach(h.holder); setVisible(h.index, true); } });
  }

  const down = (e: PointerEvent) => {
    if (paused || busy()) return;
    if (e.button === 2) { if (held) release(); else o.onUndo(); return; }
    if (e.button !== 0) return;
    if (e.pointerType === 'mouse' && !noLock) {
      // kilidli halda nişangahdakı götürülür; kilid yoxdursa ilk klik oyuna qaytarır
      if (locked()) { const c = center(); take(c.cx, c.cy); } else lock();
      return;
    }
    drag = { x: e.clientX, y: e.clientY, moved: false, id: e.pointerId };
    canvas.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent) => {
    hover = e.pointerType === 'mouse' && noLock ? { cx: e.clientX, cy: e.clientY } : null;
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 7) return;
    drag.moved = true;
    yaw += dx * 0.0045;
    pitch = clampPitch(pitch + dy * 0.0035);
    drag.x = e.clientX; drag.y = e.clientY;
  };
  const up = (e: PointerEvent) => {
    const d = drag;
    drag = null;
    if (d && !d.moved && !paused && !busy()) take(e.clientX, e.clientY);
  };
  const leave = () => { hover = null; mark(-1); o.onHover(null, 0, 0); };
  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', up);
  const cancelDrag = () => { drag = null; };
  canvas.addEventListener('pointercancel', cancelDrag);
  canvas.addEventListener('pointerleave', leave);
  // ekran kənarından sürüşdürmə brauzerin "geri" jestinə çevrilməsin
  const hold = (e: TouchEvent) => e.preventDefault();
  canvas.addEventListener('touchstart', hold, { passive: false });
  const noMenu = (e: Event) => e.preventDefault();
  canvas.addEventListener('contextmenu', noMenu);
  document.addEventListener('pointerlockchange', lockChange);
  document.addEventListener('pointerlockerror', lockError);
  document.addEventListener('mousemove', look);
  window.addEventListener('keydown', keyDown);
  window.addEventListener('keyup', keyUp);
  window.addEventListener('blur', clearMoves);

  let baseFov = 66;
  const resize = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    R.setSize(w, h, false);
    cam.aspect = w / h;
    baseFov = cam.aspect < 1 ? 84 : 66;
    // dar ekranda görüş bucağı geniş olur: araba da kiçik çəkilir
    Object.assign(cartBase, cam.aspect < 1 ? { s: 0.64, y: -0.62, z: -1.0, tilt: 0.45 } : { s: 0.9, y: -0.64, z: -1.0, tilt: 0.42 });
    cam.fov = baseFov;
    cam.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();

  const pace = { f: 0, s: 0 };
  const clock = new THREE.Clock();
  let raf = 0, frames = 0;
  // baxış və hərəkətin hamar təsiri: addım yellənməsi, arabanın ətalətli yırğalanması
  let bobPhase = 0, moveF = 0, lastStep = 0, lagYaw = 0, lagPitch = 0, prevYaw = yaw, prevPitch = pitch;
  const sparkV = new THREE.Vector3();
  function frame() {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;
    if (scan) {
      const target = Math.atan2(pos.x - scanTarget.x, pos.z - scanTarget.z);
      const d = target - yaw;
      const k = 1 - Math.exp(-dt * 7);
      yaw += Math.atan2(Math.sin(d), Math.cos(d)) * k;
      pitch += (-0.23 - pitch) * k;
      advanceScan(scan, dt);
    } else if (weighing) {
      const target = Math.atan2(pos.x - scale.platter.x, pos.z - scale.platter.z);
      const d = target - yaw;
      const k = 1 - Math.exp(-dt * 7);
      yaw += Math.atan2(Math.sin(d), Math.cos(d)) * k;
      pitch += (-0.42 - pitch) * k;
      advanceWeigh(weighing, dt);
    } else if (!paused) {
      yaw += ((moves.has('turnLeft') ? 1 : 0) - (moves.has('turnRight') ? 1 : 0)) * 1.9 * dt;
      let f = (moves.has('forward') ? 1 : 0) - (moves.has('back') ? 1 : 0);
      let s = (moves.has('right') ? 1 : 0) - (moves.has('left') ? 1 : 0);
      let speed = f || s ? WALK / Math.hypot(f, s) : 0;
      if (stick.x || stick.y) { f = stick.y; s = stick.x; speed = WALK; } // analoq: əyilmə qədər sürət
      const k = 1 - Math.exp(-dt * 14);
      pace.f += (f * speed - pace.f) * k;
      pace.s += (s * speed - pace.s) * k;
      if (Math.abs(pace.f) + Math.abs(pace.s) > 0.01) {
        const nx = pos.x + (-Math.sin(yaw) * pace.f + Math.cos(yaw) * pace.s) * dt;
        const nz = pos.z + (-Math.cos(yaw) * pace.f - Math.sin(yaw) * pace.s) * dt;
        const cx = Math.max(-BOUNDS.x, Math.min(BOUNDS.x, nx));
        const cz = Math.max(BOUNDS.zMin, Math.min(BOUNDS.zMax, nz));
        if (!blocked(cx, pos.z) && !shoppers.blocks(cx, pos.z, pos.x, pos.z)) pos.x = cx;
        if (!blocked(pos.x, cz) && !shoppers.blocks(pos.x, cz, pos.x, pos.z)) pos.z = cz;
      }
    }
    // addım yellənməsi: yalnız yeriyəndə, yumşaq və kiçik (başgicəllənməyə yol vermir)
    const sp = Math.hypot(pace.f, pace.s);
    moveF += (clamp(sp / WALK, 0, 1) - moveF) * (1 - Math.exp(-dt * 6));
    bobPhase += sp * dt * 2.4;
    const bobY = Math.sin(bobPhase * 2) * 0.016 * moveF;
    const bobX = Math.sin(bobPhase) * 0.011 * moveF;
    const stepIndex = Math.floor(bobPhase / Math.PI);
    if (stepIndex !== lastStep) { lastStep = stepIndex; if (moveF > 0.25) sfx.step(moveF); }
    sfx.roll(paused ? 0 : moveF);
    sfx.tick(dt);
    cam.position.set(pos.x + Math.cos(yaw) * bobX, pos.y + bobY, pos.z - Math.sin(yaw) * bobX);
    cam.rotation.set(pitch + Math.sin(bobPhase * 2 + 0.6) * 0.0032 * moveF, yaw, Math.sin(bobPhase) * 0.0035 * moveF);
    cam.fov = baseFov + moveF * 1.4;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld(true);
    rig.position.copy(cam.position);
    rig.quaternion.copy(cam.quaternion);
    rig.updateMatrixWorld(true);

    // araba ətalətlə yırğalanır: baxışı çevirəndə bir az geridə qalır
    const dY = Math.atan2(Math.sin(yaw - prevYaw), Math.cos(yaw - prevYaw)), dP = pitch - prevPitch;
    prevYaw = yaw; prevPitch = pitch;
    lagYaw = clamp(lagYaw + dY * 0.5, -0.16, 0.16);
    lagPitch = clamp(lagPitch + dP * 0.4, -0.1, 0.1);
    const decay = Math.exp(-dt * 7);
    lagYaw *= decay; lagPitch *= decay;

    // nişangahın (kilid yoxdursa kursorun) altındakı məhsul işıqlanır
    stock.update(cam, REACH);
    hits.push(till.hit, scale.hit);
    const near = pos.x >= PAD.x0 && pos.x <= PAD.x1 && pos.z >= PAD.z0 && pos.z <= PAD.z1;
    if (near !== atTill) {
      atTill = near;
      o.onZone(near);
      if (near) till.cashier.wave();
    }
    const nearScale = pos.x >= SCALE_PAD.x0 && pos.x <= SCALE_PAD.x1 && pos.z >= SCALE_PAD.z0 && pos.z <= SCALE_PAD.z1;
    if (nearScale !== atScale) {
      atScale = nearScale;
      o.onScaleZone(nearScale);
      if (nearScale) scale.worker.wave();
    }
    const aim = busy() ? null : locked() ? center() : hover;
    if (held) {
      // məhsul gözün qarşısına gəlir, böyüyür və yavaş fırlanır
      held.t = Math.min(1, held.t + dt / 0.5);
      held.spin += dt * 1.1;
      const k = 1 - Math.exp(-dt * 9);
      held.holder.position.lerp(HOLD_AT.clone().applyMatrix4(cam.matrixWorld), k);
      held.holder.scale.setScalar(1 + (held.base - 1) * ease(held.t));
      held.holder.quaternion.slerp(cam.quaternion.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0.18, held.spin, 0))), k);
      if (frames % 2 === 0) { mark(-1); o.onHover(null, 0, 0); }
    } else if (aim && !drag?.moved && !paused && frames % 2 === 0) {
      const hit = cast(aim.cx, aim.cy);
      const index = hit && hit.distance <= REACH ? (hit.object.userData.index as number) : -1;
      mark(index);
      const r = canvas.getBoundingClientRect();
      o.onHover(index >= 0 ? items[index].id : null, aim.cx - r.left, aim.cy - r.top);
      canvas.style.cursor = index >= 0 ? 'pointer' : 'default';
    }
    // seçilmiş məhsulun çərçivəsi yavaşca nəbz vurur
    if (glow.visible) { const pl = 0.55 + Math.sin(t * 7) * 0.25; glowLine.opacity = 0.8 + pl * 0.2; glowFill.opacity = 0.1 + pl * 0.14; }

    cartBump = Math.max(0, cartBump - dt * 3.2);
    const bump = Math.sin(cartBump * Math.PI);
    cartG.scale.setScalar(cartBase.s * (1 + bump * 0.035));
    cartG.position.set(-lagYaw * 0.55 + bobX * 0.6, cartBase.y - bump * 0.03 + bobY * 0.9 + lagPitch * 0.4, cartBase.z);
    cartG.rotation.set(cartBase.tilt + lagPitch * 0.6 + bump * 0.04, lagYaw * 0.8, Math.sin(bobPhase) * 0.013 * moveF - lagYaw * 0.25);
    cartG.updateMatrixWorld(true);
    // səbətdəki məhsullar yeni yerinə yumşaq sürüşür (məhsul çıxarılanda qalanlar yenidən yığılır)
    const kk = 1 - Math.exp(-dt * 12);
    pack.items.forEach((it) => {
      if (it.obj.parent !== cartG) return;
      it.obj.position.lerp(it.pos, kk);
      it.obj.quaternion.slerp(it.quat, kk);
    });

    for (let i = flying.length - 1; i >= 0; i--) {
      const fl = flying[i];
      fl.t += dt / fl.dur;
      const tt = Math.min(fl.t, 1), e = ease(tt);
      const s1 = typeof fl.s1 === 'function' ? fl.s1() : fl.s1;
      fl.obj.position.lerpVectors(fl.from, fl.to(), e);
      fl.obj.position.y += Math.sin(Math.PI * tt) * (fl.arc ?? 0.12);
      fl.obj.scale.setScalar(fl.s0 + (s1 - fl.s0) * e);
      if (fl.q1) fl.obj.quaternion.slerpQuaternions(fl.q0, typeof fl.q1 === 'function' ? fl.q1() : fl.q1, e);
      if (tt >= 1) { flying.splice(i, 1); fl.done(); }
    }
    // sparklar
    sparks.forEach((p) => {
      if (p.life <= 0) { p.s.material.opacity = 0; return; }
      p.life -= dt;
      p.v.y -= 1.6 * dt;
      p.s.position.add(sparkV.copy(p.v).multiplyScalar(dt));
      p.s.material.opacity = clamp(p.life / 0.55, 0, 1) * 0.9;
    });

    world.update(dt, t, pos);
    till.update(dt, t, cam.position);
    // işçinin qolu: ekranda çəki oxunarkən düymələri basır
    const arm = weighing && weighing.t > W_FLY && weighing.t < W_PRINT ? Math.sin(Math.PI * clamp((weighing.t - W_FLY) / (W_PRINT - W_FLY), 0, 1)) : 0;
    scale.update(dt, t, cam.position, arm);
    sideTills.forEach((s) => s.update(dt, t, cam.position));
    lobby.update(dt, t, cam.position);
    shoppers.update(dt, t, cam.position);

    frames++;
    R.clear();
    R.render(S, cam);
    R.clearDepth();
    R.render(O, cam);
  }
  frame();

  const show = (index: number) => setVisible(index, true);
  return {
    lock,
    setStick(x, y) { stick.x = paused ? 0 : x; stick.y = paused ? 0 : y; },
    setMove(m, on) { if (on && !paused) moves.add(m); else moves.delete(m); },
    confirm,
    release,
    putBack(key) {
      if (busy()) return;
      inCart.delete(key);
      const it = pack.remove(key);
      if (!it || it.obj.parent !== cartG) { show(key); return; } // hələ uçuşdadır
      // arabadan rəfdəki öz yerinə geri uçur
      const h = it.obj;
      sfx.put();
      const from = new THREE.Vector3(), q0 = new THREE.Quaternion(), sc = new THREE.Vector3();
      h.updateWorldMatrix(true, false);
      h.matrixWorld.decompose(from, q0, sc);
      O.attach(h);
      h.position.copy(from);
      h.quaternion.copy(q0);
      h.scale.copy(sc);
      const shelf = items[key], to = new THREE.Vector3(), q1 = new THREE.Quaternion();
      shelf.matrix.decompose(to, q1, new THREE.Vector3());
      to.y += specOf(shelf.id).h / 2;
      flying.push({ obj: h, from, to: () => to, s0: sc.x, s1: 1, q0, q1, t: 0, dur: 0.5, done: () => { detach(h); show(key); } });
    },
    checkout(lines, onScan, done) {
      if (busy() || !atTill || !lines.length || held) return;
      moves.clear();
      stick.x = stick.y = pace.f = pace.s = 0;
      drag = null;
      unlock();
      mark(-1);
      o.onHover(null, 0, 0);
      till.resetPos();
      till.belt(true);
      till.cashier.say('Barkodlar oxunur…');
      scan = { lines, next: 0, elapsed: 0, onScan, done };
      pack.items.forEach(item => { item.obj.visible = false; });
    },
    weigh(bags, onLabel, done) {
      if (busy() || !atScale || !bags.length || held) return;
      moves.clear();
      stick.x = stick.y = pace.f = pace.s = 0;
      drag = null;
      unlock();
      mark(-1);
      o.onHover(null, 0, 0);
      scale.worker.say('Çəkirəm…');
      weighing = { bags, next: 0, t: 0, from: new THREE.Vector3(), shown: '', onLabel, done };
    },
    unscan() {
      pack.items.forEach(item => { item.obj.visible = true; });
      till.resetPos();
    },
    celebrate(ok) {
      till.cashier.say(ok ? 'Təşəkkür edirik!' : 'Meyvə-tərəvəzi əvvəlcə tərəzidə çəkdirin.');
      if (ok) { sfx.win(); till.cashier.wave(); } else sfx.put();
    },
    reset() {
      detach(scan?.object);
      scan?.bag?.dispose();
      scan = null;
      till.belt(false);
      till.resetPos();
      if (atTill) o.onZone(false);
      atTill = false;
      if (weighing) { weighing.bag?.dispose(); detach(weighing.tag); weighing = null; }
      scale.display(null);
      scale.printing(false);
      if (atScale) o.onScaleZone(false);
      atScale = false;
      detach(held?.holder);
      held = null;
      flying.splice(0).forEach((fl) => detach(fl.obj));
      pack.items.forEach((x) => detach(x.obj));
      pack.clear();
      inCart.clear();
      items.forEach((_, i) => show(i));
      pos.set(SPAWN.x, EYE, SPAWN.z);
      yaw = prevYaw = SPAWN.yaw;
      pitch = prevPitch = -0.08;
      lagYaw = lagPitch = moveF = pace.f = pace.s = stick.x = stick.y = 0;
      moves.clear();
    },
    teleport(x, z, y = yaw, pt = pitch) { pos.set(x, EYE, z); yaw = y; pitch = pt; },
    setPaused(p, keepHeld) {
      paused = p;
      if (p && held && !keepHeld) { const h = held; held = null; detach(h.holder); setVisible(h.index, true); o.onInspect(null, -1); }
      if (p) { moves.clear(); stick.x = stick.y = 0; drag = null; hover = null; pace.f = pace.s = 0; mark(-1); o.onHover(null, 0, 0); unlock(); } },
    dispose() {
      P.dispose();
      sfx.dispose();
      labelCache.forEach((t) => t.dispose());
      tagGeo.dispose();
      cancelAnimationFrame(raf);
      ro.disconnect();
      document.removeEventListener('pointerlockchange', lockChange);
      document.removeEventListener('pointerlockerror', lockError);
      document.removeEventListener('mousemove', look);
      if (locked()) document.exitPointerLock();
      window.removeEventListener('keydown', keyDown);
      window.removeEventListener('keyup', keyUp);
      window.removeEventListener('blur', clearMoves);
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerup', up);
      canvas.removeEventListener('pointerleave', leave);
      canvas.removeEventListener('pointercancel', cancelDrag);
      canvas.removeEventListener('touchstart', hold);
      canvas.removeEventListener('contextmenu', noMenu);
      const geometries = new Set<THREE.BufferGeometry>();
      const materials = new Set<THREE.Material>();
      const textures = new Set<THREE.Texture>();
      for (const root of [S, O, ...overlayCache.values()]) root.traverse(obj => {
        if (obj instanceof THREE.InstancedMesh) obj.dispose();
        if (obj instanceof THREE.DirectionalLight && obj.shadow.map instanceof THREE.WebGLRenderTarget) {
          obj.shadow.map.dispose();
        }
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) geometries.add(mesh.geometry);
        if (Array.isArray(mesh.material)) mesh.material.forEach(m => materials.add(m));
        else if (mesh.material) materials.add(mesh.material);
      });
      geometries.forEach(g => g.dispose());
      materials.forEach(m => {
        const { map, bumpMap, roughnessMap } = m as THREE.MeshStandardMaterial;
        for (const t of [map, bumpMap, roughnessMap]) if (t) textures.add(t);
        m.dispose();
      });
      textures.forEach(t => t.dispose());
      environment.dispose();
      R.dispose();
    }
  };
}
