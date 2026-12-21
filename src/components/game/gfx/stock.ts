import * as THREE from 'three';
import { shelfRect } from './layout';
import type { createDetailLevels } from './detail';
import type { Kit } from './kit';
import type { createProducts } from './products';
import type { ShelfChunk, StockItem } from './shelves';

/** r128 hər instansiyanın yerini nəzərə almır. Görünüşü rəf üzü üzrə yoxlayırıq. */
export function displayStock(
  k: Kit,
  chunks: ShelfChunk[],
  products: ReturnType<typeof createProducts>,
  detail: ReturnType<typeof createDetailLevels>,
  scans: Map<string, THREE.Mesh>,
) {
  const frustum = new THREE.Frustum();
  const projection = new THREE.Matrix4();
  const tint = new THREE.Color();
  const matrix = new THREE.Matrix4();
  const hidden = new THREE.Matrix4().makeScale(0, 0, 0);
  const farGeo = new THREE.BoxGeometry(1, 1, 1);
  const rounded = new THREE.IcosahedronGeometry(0.5, 0);
  // Far fruit keeps a smooth silhouette and normal gradient with just 20 faces.
  const compact = new Map<THREE.BufferGeometry, THREE.BufferGeometry>();
  for (const [name, mesh] of scans) {
    if (name.endsWith('Shelf')) compact.set(mesh.geometry, detail.simplify(mesh.geometry, name));
  }
  // Use vertex lighting on small shelf copies. Hand-held items keep their original finish.
  const lit = new Map<THREE.Material, THREE.Material>();
  function shelfMaterial(m: THREE.Material) {
    if (!(m instanceof THREE.MeshStandardMaterial) || m.transparent || m.metalness > 0.48) return m;
    const cached = lit.get(m);
    if (cached) return cached;
    const next = new THREE.MeshLambertMaterial({
      color: m.color,
      map: m.map,
      side: m.side,
      vertexColors: m.vertexColors,
      alphaTest: m.alphaTest,
      emissive: m.emissive.clone(),
    });
    next.onBeforeCompile = m.onBeforeCompile;
    next.customProgramCacheKey = () => m.customProgramCacheKey();
    lit.set(m, next);
    return next;
  }
  const farMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
  // A shared atlas keeps distant packs legible without drawing each label separately.
  const cells = new Map<string, number>();
  const atlas = k.canvasTex(1024, 1024, () => {});
  const ctx = (atlas.image as HTMLCanvasElement).getContext('2d')!;
  const printed = new THREE.MeshBasicMaterial({ map: atlas, alphaTest: 0.35, toneMapped: false });
  function cell(id: string, group: THREE.Group, color: string, accent: string, cap: string, bottle: boolean) {
    const cached = cells.get(id);
    if (cached !== undefined) return cached;
    const i = cells.size;
    cells.set(id, i);
    const x = (i % 32) * 32,
      y = Math.floor(i / 32) * 64;
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = color;
    if (bottle) {
      ctx.beginPath();
      ctx.moveTo(10, 6);
      ctx.lineTo(22, 6);
      ctx.lineTo(22, 12);
      ctx.lineTo(31, 21);
      ctx.lineTo(31, 63);
      ctx.lineTo(1, 63);
      ctx.lineTo(1, 21);
      ctx.lineTo(10, 12);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = cap;
      ctx.fillRect(9, 1, 14, 6);
    } else ctx.fillRect(1, 1, 30, 62);
    const label = group.children
      .flatMap((c) => [(c as THREE.Mesh).material].flat())
      .map((m) => (m as THREE.MeshStandardMaterial).map?.image)
      .find((o) => o instanceof HTMLCanvasElement);
    if (label) {
      const w = label.width,
        h = label.height;
      ctx.drawImage(label, bottle ? w / 4 : 0, 0, bottle ? w / 2 : w, h, 1, bottle ? 26 : 2, 30, bottle ? 24 : 60);
    } else {
      ctx.fillStyle = accent;
      ctx.fillRect(1, 19, 30, 10);
      ctx.fillRect(1, 47, 30, 5);
    }
    ctx.globalCompositeOperation = 'source-atop';
    const shade = ctx.createLinearGradient(0, 0, 32, 0);
    shade.addColorStop(0, 'rgba(0,0,0,.23)');
    shade.addColorStop(0.26, 'rgba(255,255,255,.2)');
    shade.addColorStop(0.62, 'rgba(255,255,255,0)');
    shade.addColorStop(1, 'rgba(0,0,0,.24)');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, 32, 64);
    ctx.restore();
    return i;
  }
  const contact = k.canvasTex(64, 64, (g) => {
    const shade = g.createRadialGradient(32, 32, 1, 32, 32, 32);
    shade.addColorStop(0, 'rgba(14,10,5,.88)');
    shade.addColorStop(0.49, 'rgba(14,10,5,.54)');
    shade.addColorStop(1, 'rgba(14,10,5,0)');
    g.fillStyle = shade;
    g.fillRect(0, 0, 64, 64);
  });
  const shadeMat = new THREE.MeshBasicMaterial({ map: contact, transparent: true, depthWrite: false });
  const shadeGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const bindings = new Map<THREE.Object3D, Map<string, (slot: number, on: boolean) => void>>();
  const hits: THREE.Mesh[] = [];

  const localCamera = new THREE.Vector3();
  const sections = chunks.map(({ face, group: targetGroup, hits, placed, prices }) => {
    const rect = shelfRect(face);
    const bounds = new THREE.Box3(new THREE.Vector3(rect.x0, 0, rect.z0), new THREE.Vector3(rect.x1, 3, rect.z1));
    if (face.kind === 'oven') {
      bounds.min.z = rect.z1 - 0.88;
    }
    const close = new THREE.Group();
    const far = new THREE.InstancedMesh(
      ['produce', 'oven'].includes(face.kind) ? rounded : farGeo,
      farMat,
      hits.length,
    );
    far.frustumCulled = false;
    k.S.add(close, far);
    const contacts = ['produce', 'oven'].includes(face.kind)
      ? new THREE.InstancedMesh(shadeGeo, shadeMat, hits.length)
      : null;
    if (contacts) {
      contacts.frustumCulled = false;
      close.add(contacts);
    }
    const labels = ['produce', 'oven'].includes(face.kind) ? null : new THREE.BufferGeometry();
    const vertices = new Float32Array(hits.length * 12);
    const uvs = new Float32Array(hits.length * 8);
    const indices: number[] = [];
    const vertex = new THREE.Vector3();
    const corners = [
      [-0.5, 0],
      [0.5, 0],
      [0.5, 1],
      [-0.5, 1],
    ];
    const views: {
      bounds: THREE.Box3;
      id: string;
      parts: { mesh: THREE.InstancedMesh; full: THREE.BufferGeometry; small: THREE.BufferGeometry }[];
    }[] = [];
    let offset = 0;
    const batches = new Map<string, (slot: number, on: boolean) => void>();

    placed.forEach((list, id) => {
      const { group, spec } = products.prototype(id);
      const base = offset;
      const box = new THREE.Box3();
      const bottle = spec.shape === 'bottle';
      const h = bottle ? spec.h * 0.69 : spec.h;
      const shape = new THREE.Matrix4().makeScale(spec.w, h, spec.d).setPosition(0, h / 2, 0);
      const ix = labels ? cell(id, group, spec.color, spec.accent ?? '#fff', spec.cap ?? '#b42620', bottle) : 0;
      const shadowMatrix = new THREE.Matrix4().makeScale(spec.w * 1.28, 1, spec.d * 1.4).setPosition(0, -0.003, 0);
      const color = k.srgb(spec.color);
      list.forEach(({ m, shade }, i) => {
        if (labels) {
          const n = 4 * (base + i);
          for (let c = 0; c < 4; c++) {
            const [x, y] = corners[c];
            vertex
              .set(x * spec.w, y * spec.h, spec.d * 0.5 + 0.002)
              .applyMatrix4(m)
              .toArray(vertices, 3 * (n + c));
            uvs[2 * (n + c)] = ((ix % 32) + 0.5 + x * 0.965) / 32;
            uvs[2 * (n + c) + 1] = 1 - (Math.floor(ix / 32) + 1 - y) / 16;
          }
          indices.push(n, n + 1, n + 2, n, n + 2, n + 3);
        }
        box.expandByPoint(new THREE.Vector3().setFromMatrixPosition(m));
        if (contacts) contacts.setMatrixAt(base + i, matrix.multiplyMatrices(m, shadowMatrix));
        far.setMatrixAt(base + i, matrix.multiplyMatrices(m, shape));
        far.setColorAt(base + i, tint.copy(color).multiplyScalar(shade));
      });
      box.expandByScalar(0.32);
      offset += list.length;
      const parts = (group.children as THREE.Mesh[]).map((child) => {
        child.updateMatrix();
        const full = products.stockGeometry(child.geometry);
        const small = compact.get(full) ?? products.distantGeometry(full);
        const finish = Array.isArray(child.material)
          ? child.material.map(shelfMaterial)
          : shelfMaterial(child.material);
        const mesh = new THREE.InstancedMesh(full, finish, list.length);
        mesh.frustumCulled = false;
        mesh.receiveShadow = false;
        list.forEach(({ m, shade }, i) => {
          mesh.setMatrixAt(i, matrix.multiplyMatrices(m, child.matrix));
          mesh.setColorAt(i, tint.setScalar(shade));
        });
        close.add(mesh);
        return { mesh, local: child.matrix, full, small };
      });
      views.push({ bounds: box, parts, id });
      batches.set(id, (slot, on) => {
        const world = list[slot].m;
        for (const { mesh, local } of parts) {
          mesh.setMatrixAt(slot, on ? matrix.multiplyMatrices(world, local) : hidden);
          mesh.instanceMatrix.needsUpdate = true;
        }
        far.setMatrixAt(base + slot, on ? matrix.multiplyMatrices(world, shape) : hidden);
        far.instanceMatrix.needsUpdate = true;
        if (contacts) {
          contacts.setMatrixAt(base + slot, on ? matrix.multiplyMatrices(world, shadowMatrix) : hidden);
          contacts.instanceMatrix.needsUpdate = true;
        }
        if (labels) {
          const index = labels.index!;
          const n = (base + slot) * 4;
          const start = (base + slot) * 6;
          index.set(on ? [n, n + 1, n + 2, n, n + 2, n + 3] : [n, n, n, n, n, n], start);
          index.needsUpdate = true;
        }
      });
    });
    bindings.set(targetGroup, batches);
    const inverse = targetGroup.matrixWorld.clone().invert();
    if (labels) {
      labels.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
      labels.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
      labels.setIndex(indices);
      far.add(new THREE.Mesh(labels, printed));
    }
    const produce = face.kind === 'produce';
    // Culling bounds enclose the stock, not the much taller hanging department sign.
    bounds.max.y =
      face.kind === 'oven' ? 1.32 : produce ? 1.36 : face.kind === 'promo' || face.kind === 'freezer' ? 1.68 : 2.48;
    return {
      bounds,
      close,
      far,
      hits,
      prices,
      inverse,
      views,
      oven: face.kind === 'oven',
      low: face.kind === 'produce' || face.kind === 'promo' || face.kind === 'freezer',
      produce,
    };
  });

  // Project the whole target footprint onto an opaque shelf back. Reject only if
  // all four corners, including their upper edges, fall inside one solid panel.
  const panels = chunks
    .filter(({ face }) => face.kind === 'shelf' || face.kind === 'fridge')
    .map(({ face }) => {
      const x = face.facing.endsWith('x');
      return {
        x,
        center: x ? face.z : face.x,
        extent: face.length * 0.5 - 0.06,
        plane: (x ? face.x : face.z) + (face.facing.startsWith('+') ? -1 : 1) * (face.depth / 2 - 0.05),
        top: face.kind === 'shelf' ? 2.25 : 2.54,
      };
    });
  function occluded(eye: THREE.Vector3, { min, max }: THREE.Box3) {
    for (const panel of panels) {
      const u = panel.x ? eye.x : eye.z,
        v = panel.x ? eye.z : eye.x;
      const a = (panel.x ? min.x : min.z) - u,
        b = (panel.x ? max.x : max.z) - u;
      const d = panel.plane - u;
      if (d > 0 ? a <= d + 0.03 : b >= d - 0.03) continue;
      const near = d / (d > 0 ? a : b),
        far = d / (d > 0 ? b : a);
      if (eye.y + (max.y - eye.y) * near > panel.top || eye.y * (1 - near) < 0.15) continue;
      const left = (panel.x ? min.z : min.x) - v,
        right = (panel.x ? max.z : max.x) - v;
      if (
        v + Math.min(left * near, left * far) > panel.center - panel.extent &&
        v + Math.max(right * near, right * far) < panel.center + panel.extent
      )
        return true;
    }
    return false;
  }
  function update(cam: THREE.Camera, reach: number, economy: boolean) {
    frustum.setFromProjectionMatrix(projection.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    hits.length = 0;
    for (const section of sections) {
      const { bounds, close, far } = section;
      const distance = bounds.distanceToPoint(cam.position);
      const front = localCamera.copy(cam.position).applyMatrix4(section.inverse).z > 0;
      const visible =
        (front || section.low) && frustum.intersectsBox(bounds) && (distance < 3 || !occluded(cam.position, bounds));
      section.prices.visible = visible && front && distance < (economy ? 5 : 9);
      close.visible =
        visible &&
        (front || (section.produce && distance < (economy ? 0.85 : 1.58))) &&
        distance <
          (section.oven ? 6.5 : section.produce ? (economy ? 2.1 : 3.12) : economy ? 2.85 : 4.2) +
            (close.visible ? 0.4 : 0);
      far.visible = visible && !close.visible;
      if (!close.visible) continue;
      for (const view of section.views) {
        const draw = frustum.intersectsBox(view.bounds);
        const range = draw ? view.bounds.distanceToPoint(cam.position) : Infinity;
        if (range < (economy ? 2.85 : 4.5)) products.requestPhoto(view.id);
        for (const p of view.parts) {
          p.mesh.visible = draw;
          if (draw) p.mesh.geometry = range > (section.oven ? 2.28 : economy ? 1.08 : 1.58) ? p.small : p.full;
        }
      }
      if (front && distance <= reach + 0.8)
        for (const h of section.hits) {
          if (!h.visible) continue;
          const m = h.matrixWorld.elements;
          const dx = m[12] - cam.position.x,
            dz = m[14] - cam.position.z;
          if (dx * dx + dz * dz < (reach + 0.4) ** 2) hits.push(h);
        }
    }
  }

  function setVisible(item: StockItem, on: boolean) {
    if (item.hit.visible === on) return;
    bindings.get(item.hit.parent!)?.get(item.id)?.(item.slot, on);
    item.hit.visible = on;
  }
  return { update, hits, setVisible, occluded };
}
