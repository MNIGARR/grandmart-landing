/**
 * Mağazanın qabığı: döşəmə, divarlar, asma tavan, LED panellər, giriş qapısı və işıqlandırma.
 * İşıqlandırma: yumşaq yarımkürə + bir kölgəli əsas işıq + iki yan doldurucu + bişmiş (baked) kölgə və parıltı lövhələri.
 */
import * as THREE from 'three';
import { rng, type Kit } from './kit';
import { ceilingTiles, floorShade, floorTiles, softGlow, wallPaint } from './textures';
import { BASKETS, CART_BAY, SERVICE, DOOR, INNER, LAMP_LEN, LAMP_X, LAMP_Z, SOLIDS, STORAGE } from './layout';
import { buildCashier } from './characters';
import { doorStrip, gateSign, hangingSign } from './signs';

export interface Environment {
  update: (dt: number, t: number, player: THREE.Vector3) => void;
  /** giriş qapısı açılanda/bağlananda çağırılır */
  onDoor: (cb: (open: boolean) => void) => void;
}

export function buildEnvironment(k: Kit): Environment {
  const { S } = k;
  const H = INNER.h;
  const W = INNER.x1 - INNER.x0, D = INNER.z1 - INNER.z0;
  const cx = 0, cz = (INNER.z0 + INNER.z1) / 2;

  /* ---------- işıqlandırma ---------- */
  const hemi = new THREE.HemisphereLight(k.srgb('#fff7ec'), k.srgb('#a8a294'), 0.34);
  S.add(hemi);
  const key = new THREE.DirectionalLight(k.srgb('#fff2dc'), 0.4);
  const radius = Math.hypot(W, D, H) / 2;
  key.target.position.set(cx, H / 2, cz);
  key.position.set(3, 15, 7).setLength(radius + 2).add(key.target.position);
  S.add(key, key.target);
  key.castShadow = !k.lite;
  key.shadow.mapSize.set(3072, 3072);
  Object.assign(key.shadow.camera, { left: -radius, right: radius, top: radius, bottom: -radius, near: 1, far: 2 * radius + 3 });
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.02;
  key.shadow.radius = 5;
  // yanlardan yumşaq doldurucu: şaquli rəf üzləri ((±x) tərəfə baxan) qaranlıq qalmasın
  const fillA = new THREE.DirectionalLight(k.srgb('#f7f4ff'), 0.24);
  fillA.position.set(10, 8, 1);
  const fillB = fillA.clone();
  fillB.position.set(-10, 8, 1);
  const fillC = new THREE.DirectionalLight(k.srgb('#fff4e6'), 0.1);
  fillC.position.set(0, 6, 14);
  S.add(fillA, fillB, fillC);
  const daylight = new THREE.PointLight(k.srgb('#cfe6ff'), 0.9, 11, 1.6);
  daylight.position.set((DOOR.x0 + DOOR.x1) / 2, 2.6, INNER.z1 - 1.3);
  S.add(daylight);

  /* ---------- döşəmə ---------- */
  const ft = floorTiles(k, W, D);
  const floorMat = k.lite
    ? new THREE.MeshStandardMaterial({ map: ft.map, roughnessMap: ft.roughMap, bumpMap: ft.bumpMap, bumpScale: 0.6, roughness: 1, metalness: 0, envMap: k.env, envMapIntensity: 0.3 })
    : new THREE.MeshPhysicalMaterial({ map: ft.map, roughnessMap: ft.roughMap, bumpMap: ft.bumpMap, bumpScale: 0.6, roughness: 1, metalness: 0, envMap: k.env, envMapIntensity: 0.4, clearcoat: 0.35, clearcoatRoughness: 0.14 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(cx, 0, cz);
  floor.receiveShadow = true;
  S.add(floor);

  const lamps = LAMP_X.flatMap((x) => LAMP_Z.map((z) => ({ x0: x - 0.2, x1: x + 0.2, z0: z - LAMP_LEN / 2 + 0.2, z1: z + LAMP_LEN / 2 - 0.2 })));
  const area = { x0: INNER.x0, x1: INNER.x1, z0: INNER.z0, z1: INNER.z1 };
  const decals = floorShade(k, area, SOLIDS, lamps);
  const decalGeo = new THREE.PlaneGeometry(W, D);
  const shadeMesh = new THREE.Mesh(decalGeo, new THREE.MeshBasicMaterial({ map: decals.shadeTex, transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  shadeMesh.rotation.x = -Math.PI / 2;
  shadeMesh.position.set(cx, 0.004, cz);
  shadeMesh.renderOrder = 1;
  S.add(shadeMesh);
  const glowMesh = new THREE.Mesh(decalGeo, new THREE.MeshBasicMaterial({ map: decals.glowTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, opacity: 0.1, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
  glowMesh.rotation.x = -Math.PI / 2;
  glowMesh.position.set(cx, 0.006, cz);
  glowMesh.renderOrder = 2;
  S.add(glowMesh);

  /* ---------- tavan ---------- */
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshBasicMaterial({ map: ceilingTiles(k, W, D), color: k.srgb('#e9ebe8') }));
  ceil.rotation.x = Math.PI / 2;
  ceil.position.set(cx, H, cz);
  S.add(ceil);

  // xətti LED panellər (hamısı tək nümunə dəstidir)
  const count = LAMP_X.length * LAMP_Z.length;
  const frameGeo = new THREE.BoxGeometry(0.2, 0.05, LAMP_LEN + 0.06);
  const panelGeo = new THREE.BoxGeometry(0.15, 0.01, LAMP_LEN);
  const frames = new THREE.InstancedMesh(frameGeo, k.mat('#d6d9d6', { roughness: 0.5, metalness: 0.3 }), count);
  const panels = new THREE.InstancedMesh(panelGeo, new THREE.MeshBasicMaterial({ color: k.srgb('#ffffff') }), count);
  const glowPlane = new THREE.PlaneGeometry(0.9, LAMP_LEN + 1.1);
  glowPlane.rotateX(Math.PI / 2);
  const halo = new THREE.InstancedMesh(glowPlane, new THREE.MeshBasicMaterial({ map: softGlow(k, 'rgba(255,248,232,1)', true), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.5, toneMapped: false }), count);
  const mtx = new THREE.Matrix4();
  let n = 0;
  LAMP_X.forEach((x) => LAMP_Z.forEach((z) => {
    mtx.makeTranslation(x, H - 0.025, z); frames.setMatrixAt(n, mtx);
    mtx.makeTranslation(x, H - 0.052, z); panels.setMatrixAt(n, mtx);
    mtx.makeTranslation(x, H - 0.06, z); halo.setMatrixAt(n, mtx);
    n++;
  }));
  frames.frustumCulled = panels.frustumCulled = halo.frustumCulled = false;
  S.add(frames, panels, halo);

  /* ---------- divarlar ---------- */
  const paintTex = wallPaint(k);
  const paint = k.mat('#ffffff', { map: paintTex, roughness: 0.92, env: 0.12 });
  const guard = k.mat('#7a7e85', { roughness: 0.6, env: 0.3 });
  const trim = k.mat('#2b2d31', { roughness: 0.5, metalness: 0.3 });
  const steelM = k.mat('#b8bec0', { metalness: 0.85, roughness: 0.3, env: 0.9 });
  const redM = k.mat('#d71920', { roughness: 0.4, env: 0.5 });
  const goldM = k.mat('#ffd23f', { metalness: 0.45, roughness: 0.3, env: 0.8 });
  const bulkhead = k.mat('#e4e1da', { roughness: 0.85, env: 0.15 });
  const cove = k.basic('#fff0d0', { toneMapped: false });
  const pilasterM = k.mat('#eceae4', { roughness: 0.8, env: 0.2 });

  // hər divar öz yerli koordinatında qurulur: x – divar boyu, +z – otağın içinə
  const wall = (len: number, px: number, pz: number, ry: number, o: { pilasters?: number[]; skipCenter?: [number, number] } = {}) => {
    const g = new THREE.Group();
    g.position.set(px, 0, pz);
    g.rotation.y = ry;
    S.add(g);
    g.updateMatrixWorld(true);
    const sb = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, opts?: Parameters<Kit['sbox']>[8]) => k.sbox(w, h, d, m, x, y, z, g, opts);
    // boyanmış divar (hər iki üzdə UV 2 metrə bir təkrarlanır)
    sb(len, H, 0.2, paint, 0, H / 2, -0.1, { uvm: 2.4, shadow: false });
    sb(len, 0.12, 0.045, trim, 0, 0.06, 0.0225, { shadow: false });
    sb(len, 0.78, 0.03, guard, 0, 0.51, 0.015, { shadow: false });
    sb(len, 0.055, 0.06, steelM, 0, 0.93, 0.03, { shadow: false });
    // brend zolaqları
    sb(len, 0.26, 0.018, redM, 0, 3.55, 0.009, { shadow: false });
    sb(len, 0.035, 0.022, goldM, 0, 3.39, 0.011, { shadow: false });
    // karniz: tünd çıxıntı + gizli LED işığı
    sb(len, 0.3, 0.2, bulkhead, 0, H - 0.15, 0.1, { shadow: false });
    sb(len, 0.025, 0.04, cove, 0, H - 0.32, 0.19, { shadow: false });
    (o.pilasters ?? []).forEach((x) => {
      sb(0.42, H - 0.3, 0.1, pilasterM, x, (H - 0.3) / 2, 0.05, { shadow: false });
      sb(0.42, 1.2, 0.12, steelM, x, 0.6, 0.06, { shadow: false });
      sb(0.34, 0.26, 0.13, redM, x, 3.55, 0.065, { shadow: false });
    });
    k.flush();
  };
  const columns = [-14, -7, 0, 7, 14];
  wall(D, INNER.x0, cz, Math.PI / 2, { pilasters: columns });
  wall(D, INNER.x1, cz, -Math.PI / 2, { pilasters: columns });
  wall(W, cx, INNER.z0, 0, { pilasters: [-16, -10, -4, 3, 10, 16] });
  // Bağlı işçi qapısı
  k.sbox(1.6, 2.45, 0.08, trim, -7, 1.225, INNER.z0 + 0.04);
  for (const x of [-7.38, -6.62]) {
    k.sbox(0.74, 2.36, 0.04, guard, x, 1.18, INNER.z0 + 0.1);
    k.sbox(0.42, 0.52, 0.03, trim, x, 1.65, INNER.z0 + 0.13);
    k.sbox(0.6, 0.08, 0.04, steelM, x, 1.02, INNER.z0 + 0.13);
  }
  k.flush();
  // Anbarın bağlı sərhədləri: vizual divarlar və SOLIDS eyni koordinatları bölüşür.
  k.sbox(0.2, H, STORAGE.z1 - STORAGE.z0, paint, STORAGE.x0 + 0.1, H / 2, (STORAGE.z0 + STORAGE.z1) / 2, S, { uvm: 2.4, shadow: false });
  k.sbox(STORAGE.x1 - STORAGE.x0, H, 0.2, paint, (STORAGE.x0 + STORAGE.x1) / 2, H / 2, STORAGE.z1 - 0.1, S, { uvm: 2.4, shadow: false });
  k.flush();
  // ön divar: giriş boşluğu üçün üç hissəyə bölünür
  {
    const g = new THREE.Group();
    g.position.set(cx, 0, INNER.z1);
    g.rotation.y = Math.PI;
    S.add(g);
    g.updateMatrixWorld(true);
    const sb = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, opts?: Parameters<Kit['sbox']>[8]) => k.sbox(w, h, d, m, x, y, z, g, opts);
    // yerli x: daxildən baxanda sağa doğru artır (rotation π: dünya x əksinədir)
    const lx0 = -DOOR.x1, lx1 = -DOOR.x0; // qapı boşluğu yerli koordinatda
    const seg = (a: number, b: number) => {
      const len = b - a, mid = (a + b) / 2;
      sb(len, H, 0.2, paint, mid, H / 2, -0.1, { uvm: 2.4, shadow: false });
      sb(len, 0.12, 0.045, trim, mid, 0.06, 0.0225, { shadow: false });
      sb(len, 0.78, 0.03, guard, mid, 0.51, 0.015, { shadow: false });
      sb(len, 0.055, 0.06, steelM, mid, 0.93, 0.03, { shadow: false });
      sb(len, 0.26, 0.018, redM, mid, 3.55, 0.009, { shadow: false });
      sb(len, 0.035, 0.022, goldM, mid, 3.39, 0.011, { shadow: false });
    };
    seg(-W / 2, lx0);
    seg(lx1, W / 2);
    // qapının üstü: lintel
    const lm = (lx0 + lx1) / 2, ll = lx1 - lx0;
    sb(ll, H - DOOR.h, 0.2, paint, lm, DOOR.h + (H - DOOR.h) / 2, -0.1, { uvm: 2.4, shadow: false });
    sb(ll, 0.26, 0.018, redM, lm, 3.55, 0.009, { shadow: false });
    sb(W, 0.3, 0.2, bulkhead, 0, H - 0.15, 0.1, { shadow: false });
    sb(W, 0.025, 0.04, cove, 0, H - 0.32, 0.19, { shadow: false });
    // qapı çərçivəsi (paslanmayan polad)
    [lx0, lx1].forEach((x) => sb(0.1, DOOR.h, 0.22, steelM, x, DOOR.h / 2, -0.06, { shadow: false }));
    sb(ll + 0.1, 0.12, 0.24, steelM, lm, DOOR.h, -0.05, { shadow: false });
    // yan sütunlar
    [-16, -10, -4, 2, 6.5, 15.5].forEach((x) => {
      sb(0.42, H - 0.3, 0.1, pilasterM, -x, (H - 0.3) / 2, 0.05, { shadow: false });
      sb(0.42, 1.2, 0.12, steelM, -x, 0.6, 0.06, { shadow: false });
    });
  }

  /* ---------- giriş: açıq hava, sürüşən şüşə qapılar, günəş işığı ---------- */
  const cxd = (DOOR.x0 + DOOR.x1) / 2, dw = DOOR.x1 - DOOR.x0;
  const sky = k.canvasTex(512, 256, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, '#6fa9e0'); gr.addColorStop(0.55, '#bfdcf3'); gr.addColorStop(1, '#e6e4da');
    g.fillStyle = gr; g.fillRect(0, 0, 512, 256);
    const r = rng(5);
    g.fillStyle = 'rgba(255,255,255,.9)';
    for (let i = 0; i < 7; i++) { const x = r() * 512, y = 30 + r() * 80; for (let j = 0; j < 5; j++) { g.beginPath(); g.ellipse(x + j * 18, y + (j % 2) * 6, 34, 14, 0, 0, 7); g.fill(); } }
    g.fillStyle = 'rgba(95,120,140,.75)';
    for (let i = 0; i < 12; i++) { const x = i * 46 - 10, h = 40 + r() * 70; g.fillRect(x, 200 - h, 40, h + 60); }
    g.fillStyle = '#a9aca4'; g.fillRect(0, 214, 512, 42);
  });
  const outside = new THREE.Mesh(new THREE.PlaneGeometry(36, 14), new THREE.MeshBasicMaterial({ map: sky, toneMapped: false }));
  outside.position.set(cxd, 4.4, INNER.z1 + 9);
  outside.rotation.y = Math.PI;
  S.add(outside);
  // çöldə döşəmə (səkisi)
  const walk = new THREE.Mesh(new THREE.PlaneGeometry(20, 9), new THREE.MeshBasicMaterial({ color: k.srgb('#cfcdc6'), toneMapped: false }));
  walk.rotation.x = -Math.PI / 2;
  walk.position.set(cxd, 0.002, INNER.z1 + 4.6);
  S.add(walk);
  // giriş xalçası
  const mat0 = new THREE.Mesh(new THREE.PlaneGeometry(dw + 0.4, 1.6), new THREE.MeshStandardMaterial({
    roughness: 0.95, metalness: 0,
    map: k.canvasTex(256, 128, (g) => {
      g.fillStyle = '#2a2b2e'; g.fillRect(0, 0, 256, 128);
      g.strokeStyle = '#d71920'; g.lineWidth = 6; g.strokeRect(6, 6, 244, 116);
      g.fillStyle = '#ffffff'; g.font = '800 40px "Manrope", system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('XOŞ GƏLDİNİZ', 128, 66, 220);
      for (let i = 0; i < 600; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * 0.05})`; g.fillRect(Math.random() * 256, Math.random() * 128, 2, 2); }
    })
  }));
  mat0.rotation.x = -Math.PI / 2;
  mat0.position.set(cxd, 0.009, INNER.z1 - 1.0);
  S.add(mat0);

  const glassMat = new THREE.MeshStandardMaterial({ color: k.srgb('#cfeaf6'), transparent: true, opacity: 0.22, roughness: 0.04, metalness: 0.1, envMap: k.env, envMapIntensity: 1.4, depthWrite: false });
  const frameMat = k.mat('#c5cacc', { metalness: 0.85, roughness: 0.3, env: 1 });
  const doors: THREE.Group[] = [];
  [-1, 1].forEach((side) => {
    const g = new THREE.Group();
    g.position.set(cxd + side * dw / 4, 0, INNER.z1 - 0.1);
    const pw = dw / 2 - 0.02;
    const pane = new THREE.Mesh(new THREE.BoxGeometry(pw, DOOR.h - 0.12, 0.025), glassMat);
    pane.position.y = (DOOR.h - 0.12) / 2 + 0.02;
    g.add(pane);
    [[0, DOOR.h - 0.1, pw, 0.1], [0, 0.07, pw, 0.1], [-pw / 2 + 0.03, DOOR.h / 2, 0.06, DOOR.h], [pw / 2 - 0.03, DOOR.h / 2, 0.06, DOOR.h]].forEach(([x, y, w, h]) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.05), frameMat);
      m.position.set(x, y, 0);
      g.add(m);
    });
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.7, 10), frameMat);
    handle.position.set(-side * (pw / 2 - 0.12), 1.1, 0.06);
    g.add(handle);
    // şüşədəki rəngli zolaq (içəridən görünür): şərq yarısı giriş, qərb yarısı çıxış
    const strip = doorStrip(k, side > 0 ? 'in' : 'out', pw - 0.16, 0.17);
    strip.position.set(0, 1.12, -0.032);
    strip.rotation.y = Math.PI;
    g.add(strip);
    S.add(g);
    doors.push(g);
  });
  // iki zolağı ayıran sabit orta dirək
  k.sbox(0.1, DOOR.h, 0.14, steelM, cxd, DOOR.h / 2, INNER.z1 - 0.1, undefined, { shadow: false });
  // qapının üstündəki işıqlı panellər: şərq yarısı GİRİŞ (yaşıl), qərb yarısı ÇIXIŞ (qırmızı)
  const half = dw / 2 - 0.12;
  for (const [kind, x] of [['in', cxd + dw / 4], ['out', cxd - dw / 4]] as const) {
    const sign = gateSign(k, kind, half, 0.46);
    sign.position.set(x, DOOR.h + 0.36, INNER.z1 - 0.03);
    sign.rotation.y = Math.PI;
    S.add(sign);
  }

  // günəş işığının döşəməyə düşən sahəsi (additive) və toz zərrələri
  const shaft = new THREE.Mesh(new THREE.PlaneGeometry(dw * 1.5, 7.5), new THREE.MeshBasicMaterial({
    map: k.canvasTex(128, 256, (g) => {
      const gr = g.createLinearGradient(0, 0, 0, 256);
      gr.addColorStop(0, 'rgba(255,238,205,0.95)'); gr.addColorStop(1, 'rgba(255,238,205,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 128, 256);
      const gx = g.createLinearGradient(0, 0, 128, 0);
      gx.addColorStop(0, 'rgba(0,0,0,1)'); gx.addColorStop(0.18, 'rgba(0,0,0,0)'); gx.addColorStop(0.82, 'rgba(0,0,0,0)'); gx.addColorStop(1, 'rgba(0,0,0,1)');
      g.globalCompositeOperation = 'destination-out'; g.fillStyle = gx; g.fillRect(0, 0, 128, 256);
    }, false),
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.38, toneMapped: false
  }));
  shaft.rotation.x = -Math.PI / 2;
  shaft.rotation.z = Math.PI;
  shaft.position.set(cxd, 0.012, INNER.z1 - 3.9);
  shaft.renderOrder = 3;
  S.add(shaft);

  // havadakı toz
  const MOTES = k.lite ? 60 : 160;
  const mp = new Float32Array(MOTES * 3), mseed = new Float32Array(MOTES * 3);
  const mr = rng(77);
  for (let i = 0; i < MOTES; i++) {
    mseed[i * 3] = mr() * 6.28; mseed[i * 3 + 1] = mr() * 6.28; mseed[i * 3 + 2] = 0.3 + mr() * 0.7;
    mp[i * 3] = cxd + (mr() - 0.5) * 4.2; mp[i * 3 + 1] = 0.4 + mr() * 3.2; mp[i * 3 + 2] = INNER.z1 - 0.5 - mr() * 6.5;
  }
  const motesGeo = new THREE.BufferGeometry();
  motesGeo.setAttribute('position', new THREE.BufferAttribute(mp, 3));
  const motes = new THREE.Points(motesGeo, new THREE.PointsMaterial({ size: 0.035, map: softGlow(k), transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, color: k.srgb('#fff4dc'), toneMapped: false }));
  motes.frustumCulled = false;
  S.add(motes);

  k.flush();

  /* ---------- hərəkət ---------- */
  let open = 0;
  let wasOpen = false;
  let doorCb: (o: boolean) => void = () => {};
  const base = { hemi: hemi.intensity, key: key.intensity, shaft: 0.38 };
  return {
    onDoor: (cb) => { doorCb = cb; },
    update(dt, t, p) {
      const near = Math.abs(p.x - cxd) < dw / 2 + 1.6 && p.z > INNER.z1 - 3.4;
      open += ((near ? 1 : 0) - open) * (1 - Math.exp(-dt * 3.2));
      doors[0].position.x = cxd - dw / 4 - open * (dw / 2 - 0.1);
      doors[1].position.x = cxd + dw / 4 + open * (dw / 2 - 0.1);
      if (near !== wasOpen && Math.abs(open - (near ? 0 : 1)) > 0.5) { wasOpen = near; doorCb(near); }
      // yavaş işıq dəyişməsi: buludlar keçir, lampalar "nəfəs alır"
      const cloud = 0.5 + 0.5 * Math.sin(t * 0.21) * Math.sin(t * 0.083 + 1);
      (shaft.material as THREE.MeshBasicMaterial).opacity = base.shaft * (0.55 + cloud * 0.6);
      daylight.intensity = 0.9 * (0.7 + cloud * 0.5);
      hemi.intensity = base.hemi * (1 + Math.sin(t * 0.37) * 0.012);
      // toz
      const a = motesGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < MOTES; i++) {
        const sx = mseed[i * 3], sy = mseed[i * 3 + 1], sp = mseed[i * 3 + 2];
        a.setXYZ(i, mp[i * 3] + Math.sin(t * 0.16 * sp + sx) * 0.5, mp[i * 3 + 1] + Math.sin(t * 0.21 * sp + sy) * 0.22 + ((t * 0.02 * sp) % 1) * 0.0, mp[i * 3 + 2] + Math.cos(t * 0.13 * sp + sx) * 0.4);
      }
      a.needsUpdate = true;
    }
  };
}

/** Giriş zonası: müştəri xidmətləri piştaxtası (işçi ilə), arabalar və üst-üstə yığılmış səbətlər. */
export function buildLobby(k: Kit, cart: THREE.Group) {
  const red = k.mat('#c91722');
  const trim = k.mat('#32343a');
  const cream = k.mat('#ece7da', { roughness: 0.5, env: 0.3 });
  const top = k.mat('#2a2d31', { roughness: 0.22, metalness: 0.3, env: 0.9 });
  const steel = k.mat('#b9c0c3', { metalness: 0.9, roughness: 0.28, env: 1 });
  const gold = k.mat('#ffd23f', { metalness: 0.4, roughness: 0.32, env: 0.8 });
  const white = k.mat('#f4f4f2', { roughness: 0.5, env: 0.3 });

  // Ön üz giriş zolaqlarına (−x) baxır, işçi arxada (şərqdə) dayanır. Yerli +z müştəri tərəfidir.
  const desk = new THREE.Group();
  desk.rotation.y = -Math.PI / 2;
  const dcx = (SERVICE.x0 + SERVICE.x1) / 2, dcz = (SERVICE.z0 + SERVICE.z1) / 2;
  k.add(desk, dcx, 0, dcz);
  desk.updateMatrixWorld(true);
  const width = SERVICE.z1 - SERVICE.z0, depth = SERVICE.x1 - SERVICE.x0;
  const r = depth / 2, straight = width - depth;
  // yumru uclu piştaxta: düz hissə + iki yarımdairə
  const tmp = new THREE.Matrix4();
  const cyl = (radius: number, h: number, m: THREE.Material, x: number, y: number) => {
    const g = new THREE.CylinderGeometry(radius, radius, h, 28);
    k.sgeo(g, m, tmp.makeTranslation(x, y, 0).premultiply(desk.matrixWorld).clone());
    g.dispose();
  };
  k.sbox(straight, 1, depth - 0.1, cream, 0, 0.5, 0, desk);
  k.sbox(straight, 0.07, depth, top, 0, 1.035, 0, desk);
  k.sbox(straight, 0.1, depth - 0.08, trim, 0, 0.05, 0, desk);
  k.sbox(straight, 0.14, 0.02, red, 0, 0.8, depth / 2 - 0.05, desk);
  k.sbox(straight, 0.025, 0.024, gold, 0, 0.68, depth / 2 - 0.05, desk, { shadow: false });
  for (const s of [-1, 1]) {
    cyl(r - 0.05, 1, cream, s * straight / 2, 0.5);
    cyl(r, 0.07, top, s * straight / 2, 1.035);
    cyl(r - 0.04, 0.1, trim, s * straight / 2, 0.05);
  }
  // iş yeri: iki monitor (ekranlar işçiyə baxır), klaviatura, müştəri tərəfində kart terminalı
  for (const x of [-0.6, 0.5]) {
    k.sbox(0.06, 0.28, 0.06, trim, x, 1.2, 0, desk);
    k.sbox(0.54, 0.32, 0.05, trim, x, 1.42, 0, desk);
    k.sbox(0.5, 0.28, 0.01, k.basic('#203955'), x, 1.42, -0.026, desk, { shadow: false });
    k.sbox(0.34, 0.015, 0.12, trim, x, 1.08, -0.22, desk, { shadow: false });
  }
  k.sbox(0.16, 0.04, 0.1, trim, 0, 1.09, 0.24, desk, { rx: -0.35 });
  // asma lövhə: iki üzlü, piştaxtanın üstündə
  hangingSign(k, { text: 'MÜŞTƏRİ XİDMƏTLƏRİ', w: 2.9, h: 0.62, x: dcx, y: 3.25, z: dcz, ry: Math.PI / 2, hangers: [-1.2, 1.2] });
  const logo = new THREE.TextureLoader().load('/brand/megastore-logo.png');
  logo.encoding = THREE.sRGBEncoding;
  const badge = new THREE.Mesh(new THREE.PlaneGeometry(0.43, 0.52), new THREE.MeshBasicMaterial({ map: logo, transparent: true, toneMapped: false }));
  k.add(badge, 0, 0.42, depth / 2 - 0.045, desk);
  // piştaxtanın ucunda broşür dayağı
  const rx = -(width / 2 + 0.32);
  for (const x of [-0.17, 0.17]) k.sbox(0.03, 1.5, 0.03, steel, rx + x, 0.75, 0.15, desk, { shadow: false });
  k.sbox(0.4, 0.04, 0.3, steel, rx, 0.04, 0.15, desk, { shadow: false });
  [0.5, 0.85, 1.2].forEach((y, i) => {
    k.sbox(0.36, 0.015, 0.22, steel, rx, y, 0.15, desk, { shadow: false });
    k.sbox(0.32, 0.2, 0.012, i === 1 ? gold : i === 0 ? red : white, rx, y + 0.12, 0.05, desk, { shadow: false });
  });
  k.flush();

  const worker = buildCashier(k, { role: 'Xidmət', greeting: 'Sizə necə kömək edə bilərəm?', look: 'WorkerM' });
  worker.group.position.set(0.2, 0, -(depth / 2 + 0.55));
  desk.add(worker.group);

  const lanes = 7;
  for (let i = 0; i < lanes; i++) {
    const cx = CART_BAY.x0 + (i + 0.5) * (CART_BAY.x1 - CART_BAY.x0) / lanes;
    for (let j = 0; j < (k.lite ? 1 : 2); j++) {
      const parked = k.add(cart.clone(), cx, 0.26, CART_BAY.z0 + 0.7 + j * 0.46);
      parked.rotation.y = Math.PI;
    }
  }
  for (const side of [CART_BAY.x0, CART_BAY.x1]) {
    k.sbox(0.05, 0.8, 0.05, trim, side, 0.4, CART_BAY.z0);
    k.sbox(0.05, 0.06, 1.8, red, side, 0.8, CART_BAY.z0 + 0.9);
  }
  k.flush();

  // üst-üstə yığılmış qırmızı səbətlər (girişin yanında, arabaların qarşısında)
  const basketM = k.mat('#d71920', { roughness: 0.35, env: 0.6 });
  basketM.side = THREE.DoubleSide;
  const bx = (BASKETS.x0 + BASKETS.x1) / 2;
  const level = new THREE.Matrix4();
  for (const bz of [BASKETS.z0 + 0.32, BASKETS.z1 - 0.32]) {
    for (let i = 0; i < 12; i++) {
      const g = new THREE.CylinderGeometry(0.27, 0.2, 0.2, 4, 1, true);
      g.rotateY(Math.PI / 4);
      g.scale(1.3, 1, 1);
      k.sgeo(g, basketM, level.makeTranslation(bx, 0.11 + i * 0.065, bz));
      g.dispose();
      k.sbox(0.52, 0.018, 0.4, trim, bx, 0.21 + i * 0.065, bz, undefined, { shadow: false });
    }
  }
  k.flush();

  return {
    update(dt: number, t: number, player: THREE.Vector3) { worker.update(dt, t, player, 0); }
  };
}
