/* =========================================================================
   Grandmart – virtual mağaza (three.js)
   Scroll irəlilədikcə kamera rəflər arasında gəzir. Məhsul klikləndikdə / sürüşdürüldükdə
   3D arabaya düşür və saytın real səbətinə əlavə olunur.
   İstifadə: GMVirtual.start({ stage, canvas, track, stops, getProduct, onAdd, onStop, reduced })
   ========================================================================= */
(function () {
  'use strict';
  const T = window.THREE;
  const START_Z = 2, MIN_Z = -55;

  function start(o) {
    const { stage, canvas, track } = o;
    const R = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    R.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    const S = new T.Scene();
    S.background = new T.Color(0x07100d);
    S.fog = new T.Fog(0x07100d, 10, 46);
    const cam = new T.PerspectiveCamera(62, 1, 0.1, 100);
    cam.rotation.order = 'YXZ'; cam.position.set(0, 1.7, START_Z); S.add(cam);
    S.add(new T.HemisphereLight(0xdfffee, 0x14231d, 0.95));
    const pl = new T.PointLight(0xfff2d6, 1.1, 22, 1.6); pl.position.set(0, 2.6, -2); cam.add(pl);

    /* ---- köməkçilər ---- */
    const M = (c, x) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.5, metalness: 0.05 }, x));
    const mesh = (g, m, x = 0, y = 0, z = 0) => { const q = new T.Mesh(g, m); q.position.set(x, y, z); return q; };
    const box = (w, h, d, m, x, y, z) => mesh(new T.BoxGeometry(w, h, d), m, x, y, z);
    const cyl = (a, b, h, m, x, y, z) => mesh(new T.CylinderGeometry(a, b, h, 24), m, x, y, z);
    const sph = (r, m, x, y, z) => mesh(new T.SphereGeometry(r, 24, 18), m, x, y, z);
    function tex(w, h, fn) {
      const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h);
      const t = new T.CanvasTexture(c); t.anisotropy = 8; return t;
    }
    const FONT = '"Manrope", system-ui, "Segoe UI", sans-serif';

    /* ---- döşəmə, tavan, işıqlar ---- */
    const ft = tex(128, 128, (g, w, h) => { g.fillStyle = '#16241f'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffffff0a'; g.fillRect(0, 0, w / 2, h / 2); g.strokeStyle = '#33604f'; g.lineWidth = 3; g.strokeRect(0, 0, w, h); });
    ft.wrapS = ft.wrapT = T.RepeatWrapping; ft.repeat.set(4, 36);
    const fl = mesh(new T.PlaneGeometry(8.2, 72), M(0xffffff, { map: ft, metalness: 0.55, roughness: 0.28 }), 0, 0, -32); fl.rotation.x = -Math.PI / 2; S.add(fl);
    const ce = mesh(new T.PlaneGeometry(8.2, 72), M(0x101c18), 0, 4.2, -32); ce.rotation.x = Math.PI / 2; S.add(ce);
    const ml = new T.MeshBasicMaterial({ color: 0xfffbe8 });
    for (let z = 0; z > -66; z -= 5) [-1.7, 1.7].forEach(x => S.add(box(0.35, 0.05, 2.6, ml, x, 4.17, z)));

    /* ---- rəflər ---- */
    const TOP = [0.3, 1.3, 2.3];
    const mB = M(0x20332c), mE = M(0xff8a1f, { emissive: 0xff8a1f, emissiveIntensity: 0.6 }), mU = M(0x2b4a3f, { metalness: 0.5 });
    [-1, 1].forEach(s => {
      S.add(box(0.1, 3.5, 66, M(0x172721), s * 4.05, 1.75, -32));
      TOP.forEach(t => { S.add(box(1, 0.1, 60, mB, s * 3.55, t - 0.05, -32)); S.add(box(0.04, 0.07, 60, mE, s * 3.05, t - 0.05, -32)); });
      S.add(box(1.1, 0.12, 60, mB, s * 3.55, 3.4, -32));
      for (let z = -2; z >= -62; z -= 6) S.add(box(0.08, 3.4, 0.08, mU, s * 3.05, 1.7, z));
    });

    /* ---- məhsulların yerləşməsi (hər dayanacaq üçün) ---- */
    const LV = [1, 1, 2, 2, 1];
    const PR = [];
    o.stops.forEach((st, si) => {
      (st.ids || []).forEach((id, i) => {
        PR.push({ id, model: o.getProduct(id).model || id, side: i % 2 ? -1 : 1, z: st.z - 4 - i * 1.15, l: LV[i % LV.length], stop: si });
      });
    });

    /* ---- dolğu qutuları ---- */
    const F = [];
    [-1, 1].forEach(s => TOP.forEach((t, l) => {
      for (let z = -3; z > -62; z -= 0.55) if (Math.random() < 0.82 && !PR.some(p => p.side === s && p.l === l && Math.abs(p.z - z) < 0.8)) F.push([s, t, z]);
    }));
    const im = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), M(0xffffff, { roughness: 0.6 }), F.length);
    const pal = [0xe74c3c, 0x2ecc71, 0xf1c40f, 0x3498db, 0xecf0f1, 0xe67e22, 0x9b59b6, 0x1abc9c], D = new T.Object3D();
    F.forEach((f, i) => {
      const h = 0.3 + Math.random() * 0.25;
      D.position.set(f[0] * 3.5, f[1] + h / 2, f[2]); D.scale.set(0.45, h, 0.3 + Math.random() * 0.1); D.updateMatrix();
      im.setMatrixAt(i, D.matrix); im.setColorAt(i, new T.Color(pal[i % 8]).multiplyScalar(0.7));
    });
    S.add(im);

    /* ---- lövhələr ---- */
    function sign(t, x, y, z, w, h, c) {
      let fs;
      const m = mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tex(1024, Math.round(1024 * h / w), (g, W, H) => {
        g.fillStyle = c; g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; fs = H * 0.52;
        g.font = '700 ' + fs + 'px ' + FONT; while (g.measureText(t).width > W * 0.9) g.font = '700 ' + (fs -= 4) + 'px ' + FONT;
        g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, W / 2, H / 2 + 3);
      }) }), x, y, z);
      S.add(m);
    }
    o.stops.forEach(st => { if (st.sign) sign(st.sign, 0, 3.8, st.z - 9, 6, 0.8, st.signColor || '#1e8f4e'); });
    sign('GRANDMART', 0, 2.3, -66, 8, 2, '#12261e');
    [-2.4, 2.4].forEach(x => { S.add(box(1.8, 1, 3, M(0x263a33), x, 0.5, -61)); S.add(box(1.8, 0.06, 3.02, mE, x, 1.02, -61)); });

    /* ---- məhsul modelləri ---- */
    function lab(t, bg, fg, w, h, z, y) {
      const L = t.split('\n');
      return mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ roughness: 0.6, map: tex(256, Math.round(256 * h / w), (g, W, H) => {
        g.fillStyle = bg; g.fillRect(0, 0, W, H); g.fillStyle = fg; g.font = '800 ' + H * (L.length > 1 ? 0.3 : 0.4) + 'px ' + FONT;
        g.textAlign = 'center'; g.textBaseline = 'middle'; L.forEach((s, i) => g.fillText(s, W / 2, H * (i + 0.5) / L.length));
      }) }), 0, y, z);
    }
    function build(t) {
      const g = new T.Group(), A = x => g.add(x);
      const rep = (m, r, pos) => pos.forEach(p => A(sph(r, m, p[0], r + p[1], p[2])));
      const heap = [[-0.11, 0, 0.04], [0.11, 0, 0.04], [0, 0, -0.1], [0, 0.17, 0]];
      if (t === 'apple') rep(M(0xd7263d, { roughness: 0.3 }), 0.1, heap);
      else if (t === 'orange') rep(M(0xff9f1c, { roughness: 0.8 }), 0.1, heap);
      else if (t === 'tomato') { rep(M(0xe63b2e, { roughness: 0.3 }), 0.095, heap); A(cyl(0.03, 0.03, 0.02, M(0x2d8a3e), 0, 0.4, 0)); }
      else if (t === 'milk') { A(box(0.26, 0.34, 0.18, M(0xffffff), 0, 0.17, 0)); A(box(0.26, 0.08, 0.18, M(0x2f7de1), 0, 0.38, 0)); A(cyl(0.03, 0.03, 0.04, M(0x2f7de1), 0.07, 0.44, 0)); A(lab('SÜD\n3.2%', '#2f7de1', '#fff', 0.2, 0.24, 0.092, 0.19)); }
      else if (t === 'juice') { A(box(0.22, 0.36, 0.16, M(0xff8a1f), 0, 0.18, 0)); A(box(0.22, 0.04, 0.16, M(0xfff3c4), 0, 0.38, 0)); A(lab('ŞİRƏ\n100%', '#ffd166', '#c2410c', 0.18, 0.22, 0.082, 0.18)); }
      else if (t === 'rice') { A(box(0.26, 0.36, 0.1, M(0xf2e6c9), 0, 0.18, 0)); A(lab('DÜYÜ\nBASMATİ', '#c9a227', '#2b1608', 0.22, 0.26, 0.052, 0.2)); }
      else if (t === 'pasta') { A(box(0.2, 0.34, 0.07, M(0xffc233), 0, 0.17, 0)); A(lab('MAKARON', '#e8590c', '#fff', 0.17, 0.24, 0.037, 0.18)); }
      else if (t === 'chocolate') { A(box(0.22, 0.3, 0.04, M(0x5a2d12), 0, 0.15, 0)); A(lab('ŞOKOLAD', '#7a3b17', '#fff', 0.18, 0.24, 0.022, 0.15)); }
      else if (t === 'coffee') { A(cyl(0.1, 0.1, 0.28, M(0x4a2c1a), 0, 0.14, 0)); A(cyl(0.105, 0.105, 0.04, M(0x111111), 0, 0.3, 0)); A(lab('QƏHVƏ', '#c9a227', '#2b1608', 0.15, 0.12, 0.101, 0.14)); }
      else if (t === 'honey') { A(cyl(0.09, 0.09, 0.15, M(0xe9a007, { transparent: true, opacity: 0.92, roughness: 0.1 }), 0, 0.075, 0)); A(cyl(0.095, 0.095, 0.03, M(0xd4af37, { metalness: 0.6 }), 0, 0.165, 0)); A(lab('BAL', '#fff3c4', '#9a5b00', 0.12, 0.08, 0.092, 0.08)); }
      else if (t === 'tea') { A(box(0.18, 0.26, 0.1, M(0x1f7a4d), 0, 0.13, 0)); A(lab('ÇAY', '#f1e3b4', '#1f7a4d', 0.15, 0.16, 0.052, 0.14)); }
      else if (t === 'water') { A(cyl(0.06, 0.06, 0.28, M(0x9fd8ff, { transparent: true, opacity: 0.7, roughness: 0.05 }), 0, 0.14, 0)); A(cyl(0.025, 0.04, 0.06, M(0x9fd8ff, { transparent: true, opacity: 0.7 }), 0, 0.31, 0)); A(cyl(0.028, 0.028, 0.03, M(0x1d6fd8), 0, 0.355, 0)); A(lab('SU', '#1d6fd8', '#fff', 0.1, 0.1, 0.062, 0.12)); }
      else A(box(0.2, 0.28, 0.12, M(0x2ecc71), 0, 0.14, 0));
      return g;
    }
    const hit = [], prods = [];
    PR.forEach(p => {
      const g = build(p.model); g.scale.setScalar(1.55); g.position.set(p.side * 3.55, TOP[p.l], p.z);
      p.by = g.position.y; p.br = -p.side * Math.PI / 3; g.rotation.y = p.br; p.g = g; S.add(g);
      // hover zamanı məhsul yuxarı qalxır – sabit, görünməyən toxunuş sahəsi titrəməni aradan qaldırır
      const proxy = new T.Mesh(new T.BoxGeometry(0.62, 0.8, 0.6), new T.MeshBasicMaterial({ visible: false }));
      proxy.position.set(p.side * 3.55, TOP[p.l] + 0.38, p.z); proxy.userData.pi = prods.length; S.add(proxy); hit.push(proxy);
      prods.push(p);
    });

    /* ---- 3D araba ---- */
    const cart = new T.Group(); cam.add(cart); cart.position.set(0, -0.72, -1.9); cart.rotation.x = 0.3;
    const mw = M(0xdde6e2, { metalness: 0.7, roughness: 0.35, transparent: true, opacity: 0.5 }), mr = M(0xe63946, { metalness: 0.3 });
    cart.add(box(0.9, 0.03, 0.55, mr, 0, 0, 0));
    [[0, 0.14, 0.275, 0.9, 0.28, 0.02], [0, 0.14, -0.275, 0.9, 0.28, 0.02], [0.45, 0.14, 0, 0.02, 0.28, 0.55], [-0.45, 0.14, 0, 0.02, 0.28, 0.55]].forEach(a => cart.add(box(a[3], a[4], a[5], mw, a[0], a[1], a[2])));
    [[0, 0.28, 0.275, 0.92, 0.03, 0.03], [0, 0.28, -0.275, 0.92, 0.03, 0.03], [0.45, 0.28, 0, 0.03, 0.03, 0.58], [-0.45, 0.28, 0, 0.03, 0.03, 0.58], [0, 0.48, 0.36, 0.9, 0.03, 0.03]].forEach(a => cart.add(box(a[3], a[4], a[5], mr, a[0], a[1], a[2])));
    [-0.42, 0.42].forEach(x => cart.add(box(0.03, 0.22, 0.03, mr, x, 0.38, 0.32)));
    const kept = []; let shake = 0;

    /* ---- naviqasiya (scroll) ---- */
    const reduced = () => !!(o.reduced && o.reduced());
    const clamp01 = v => Math.max(0, Math.min(1, v));
    const stickyTop = () => parseFloat(getComputedStyle(stage).top) || 0;
    function progress() {
      const r = track.getBoundingClientRect();
      const total = Math.max(1, r.height - stage.offsetHeight);
      return clamp01((stickyTop() - r.top) / total);
    }
    const zOfProgress = p => START_Z + p * (MIN_Z - START_Z);
    const progressOfZ = z => (START_Z - z) / (START_Z - MIN_Z);
    function scrollToStop(i) {
      const st = o.stops[i]; if (!st) return;
      const r = track.getBoundingClientRect();
      const total = Math.max(1, r.height - stage.offsetHeight);
      const top = window.scrollY + r.top - stickyTop() + progressOfZ(st.z) * total;
      window.scrollTo({ top, behavior: reduced() ? 'auto' : 'smooth' });
    }

    /* ---- siçan / toxunuş ---- */
    const mouse = new T.Vector2(0, 0), rc = new T.Raycaster();
    let over = false, hov = null, px = 0, py = 0, drag = null, active = false, curStop = -1;
    const fly = [], ret = [], tmp = new T.Vector3();
    const tip = o.tip;
    const rect = () => canvas.getBoundingClientRect();
    function setMouse(e) {
      const r = rect(); px = e.clientX - r.left; py = e.clientY - r.top;
      mouse.set(px / r.width * 2 - 1, -(py / r.height) * 2 + 1);
    }
    const inZone = () => mouse.y < -0.2 && Math.abs(mouse.x) < 0.45;
    function pick() {
      rc.setFromCamera(mouse, cam);
      const h = rc.intersectObjects(hit, false)[0];
      hov = h && h.distance < 24 ? prods[h.object.userData.pi] : null;
    }
    function sendFly(m, p) { m.userData = { t: 0, from: m.position.clone(), p }; fly.push(m); }
    function addProduct(p, fromWorld) {
      const m = p.g.clone(true); (fromWorld || p.g).getWorldPosition(m.position); m.position.y += 0.25; S.add(m); sendFly(m, p);
    }
    canvas.addEventListener('pointermove', e => { over = true; setMouse(e); if (drag && !drag.moved && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 10) { drag.moved = true; const m = drag.p.g.clone(true); drag.p.g.getWorldPosition(m.position); S.add(m); drag.m = m; } });
    canvas.addEventListener('pointerleave', () => { over = false; if (!drag) hov = null; });
    canvas.addEventListener('pointerdown', e => {
      setMouse(e); pick();
      if (e.pointerType === 'mouse' && e.button === 0 && hov) { drag = { p: hov, sx: e.clientX, sy: e.clientY, moved: false, m: null }; canvas.setPointerCapture(e.pointerId); }
      else if (e.pointerType !== 'mouse' && hov) { drag = { p: hov, sx: e.clientX, sy: e.clientY, moved: false, m: null, touch: true }; }
    });
    function release(e) {
      const d = drag; drag = null; if (!d) return;
      if (d.touch && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) > 12) return; // scroll idi, klik deyil
      if (!d.moved) addProduct(d.p);
      else if (d.m) { if (inZone()) sendFly(d.m, d.p); else { d.m.userData = { back: 0, from: d.m.position.clone(), p: d.p }; ret.push(d.m); } }
    }
    canvas.addEventListener('pointerup', release);
    canvas.addEventListener('pointercancel', () => { const d = drag; drag = null; if (d && d.m) { d.m.userData = { back: 0, from: d.m.position.clone(), p: d.p }; ret.push(d.m); } });
    canvas.addEventListener('contextmenu', e => e.preventDefault());

    /* ---- ölçü ---- */
    function resize() {
      const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return;
      R.setSize(w, h, false); cam.aspect = w / h; cam.fov = cam.aspect < 1 ? 80 : 62; cam.updateProjectionMatrix();
    }
    const ro = new ResizeObserver(resize); ro.observe(stage); resize();

    /* ---- dövr ---- */
    const clk = new T.Clock(); let Tm = 0, raf = 0, tz = START_Z;
    function setStop(i) { if (i !== curStop) { curStop = i; o.onStop && o.onStop(i); } }
    function frame() {
      raf = active ? requestAnimationFrame(frame) : 0;
      const dt = Math.min(clk.getDelta(), 0.05), k = 1 - Math.exp(-dt * 3.5); Tm += dt;
      const p = progress(); tz = zOfProgress(p);
      cam.position.z = reduced() ? tz : cam.position.z + (tz - cam.position.z) * (1 - Math.exp(-dt * 4));
      let yaw = 0, best = 0, bd = 1e9;
      o.stops.forEach((s, i) => { yaw += (s.yaw || 0) * Math.max(0, 1 - Math.abs(cam.position.z - s.z) / 7); if (Math.abs(tz - s.z) < bd) { bd = Math.abs(tz - s.z); best = i; } });
      setStop(best); o.onProgress && o.onProgress(p);
      const mx = over ? mouse.x : 0, my = over ? mouse.y : 0;
      const tY = yaw - mx * 0.07, tX = my * 0.04;
      cam.rotation.y += (tY - cam.rotation.y) * k; cam.rotation.x += (tX - cam.rotation.x) * k;
      cam.position.x += (mx * 0.3 - cam.position.x) * k; cam.position.y += (1.7 + my * 0.1 - cam.position.y) * k;
      if (drag) hov = drag.p; else if (over) pick(); else hov = null;
      canvas.style.cursor = hov ? (drag && drag.moved ? 'grabbing' : 'grab') : 'default';
      prods.forEach(q => { const h = q === hov; q.g.position.y += ((q.by + (h ? 0.22 : 0)) - q.g.position.y) * 0.15; q.g.rotation.y = h && !reduced() ? q.g.rotation.y + 0.05 : q.g.rotation.y + (q.br - q.g.rotation.y) * 0.12; });
      if (hov && tip) {
        const info = o.getProduct(hov.id);
        o.fillTip(tip, info, drag && drag.m ? (inZone() ? 'drop' : 'move') : 'idle');
        const r = rect(); tip.style.left = Math.min(px + 16, r.width - 200) + 'px'; tip.style.top = Math.min(py + 16, r.height - 96) + 'px'; tip.classList.add('on');
      } else if (tip) tip.classList.remove('on');
      cam.updateMatrixWorld(true);
      if (drag && drag.m) { rc.setFromCamera(mouse, cam); rc.ray.at(2.6, tmp); drag.m.position.lerp(tmp, 0.4); drag.m.rotation.y += dt * 3; }
      const zs = 1 + (drag && drag.m && inZone() ? 0.14 : 0); cart.scale.setScalar(cart.scale.x + (zs - cart.scale.x) * 0.2);
      for (let i = ret.length - 1; i >= 0; i--) { const m = ret[i], u = m.userData; u.back += dt / 0.35; const t = Math.min(u.back, 1); u.p.g.getWorldPosition(tmp); m.position.lerpVectors(u.from, tmp, t); if (t >= 1) { S.remove(m); ret.splice(i, 1); } }
      for (let i = fly.length - 1; i >= 0; i--) {
        const m = fly[i], u = m.userData; u.t += dt / (reduced() ? 0.12 : 0.9); const t = Math.min(u.t, 1), e = t * t * (3 - 2 * t);
        cart.getWorldPosition(tmp); tmp.y += 0.25; m.position.lerpVectors(u.from, tmp, e); m.position.y += Math.sin(Math.PI * t) * 1.6;
        m.rotation.y += dt * 9; m.rotation.x += dt * 3; m.scale.setScalar(1.55 * (1 - 0.65 * e));
        if (t >= 1) {
          fly.splice(i, 1); cart.attach(m); m.position.set((Math.random() - 0.5) * 0.55, 0.14 + Math.random() * 0.06, (Math.random() - 0.5) * 0.25);
          m.rotation.set(0, Math.random() * 6, 0); m.scale.setScalar(0.5); kept.push(m); if (kept.length > 9) cart.remove(kept.shift());
          if (!reduced()) shake = 1; o.onAdd && o.onAdd(u.p.id);
        }
      }
      shake *= 0.92; cart.position.x = Math.sin(Tm * 45) * 0.03 * shake; cart.rotation.z = Math.sin(Tm * 38) * 0.04 * shake;
      R.render(S, cam);
    }

    return {
      setActive(v) { v = !!v; if (v === active) return; active = v; if (v) { clk.getDelta(); resize(); if (!raf) raf = requestAnimationFrame(frame); } },
      add(id) { const p = prods.find(q => q.id === id); if (p) addProduct(p); },
      goTo: scrollToStop,
      renderOnce() { frame(); },
      clearCart() { kept.splice(0).forEach(m => cart.remove(m)); }
    };
  }
  window.GMVirtual = { start };
})();
