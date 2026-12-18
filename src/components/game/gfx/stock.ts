import * as THREE from 'three';
import { shelfRect } from './layout';
import type { Kit } from './kit';
import type { createProducts } from './products';
import type { ShelfChunk, StockItem } from './shelves';

/** r128 hər instansiyanın yerini nəzərə almır. Görünüşü rəf üzü üzrə yoxlayırıq. */
export function displayStock(k: Kit, chunks: ShelfChunk[], products: ReturnType<typeof createProducts>) {
  const frustum = new THREE.Frustum();
  const projection = new THREE.Matrix4();
  const tint = new THREE.Color();
  const matrix = new THREE.Matrix4();
  const hidden = new THREE.Matrix4().makeScale(0, 0, 0);
  const farGeo = new THREE.BoxGeometry(1, 1, 1);
  const farMat = k.mat('#ffffff');
  const bindings = new Map<THREE.Object3D, Map<string, (slot: number, on: boolean) => void>>();
  const hits: THREE.Mesh[] = [];

  const localCamera = new THREE.Vector3();
  const sections = chunks.map(({ face, group: targetGroup, hits, placed }) => {
    const rect = shelfRect(face);
    const bounds = new THREE.Box3(new THREE.Vector3(rect.x0, 0, rect.z0), new THREE.Vector3(rect.x1, 3, rect.z1));
    const close = new THREE.Group();
    const far = new THREE.InstancedMesh(farGeo, farMat, hits.length);
    far.frustumCulled = false;
    k.S.add(close, far);
    let offset = 0;
    const batches = new Map<string, (slot: number, on: boolean) => void>();
    const photoTargets: { id: string; bounds: THREE.Box3 }[] = [];
    placed.forEach((list, id) => {
      const { group, spec } = products.prototype(id);
      const base = offset;
      const box = new THREE.Box3();
      const shape = new THREE.Matrix4().makeScale(spec.w, spec.h, spec.d).setPosition(0, spec.h / 2, 0);
      const color = k.srgb(spec.color);
      list.forEach(({ m, shade }, i) => {
        box.expandByPoint(new THREE.Vector3().setFromMatrixPosition(m));
        far.setMatrixAt(base + i, matrix.multiplyMatrices(m, shape));
        far.setColorAt(base + i, tint.copy(color).multiplyScalar(shade));
      });
      photoTargets.push({ id, bounds: box.expandByScalar(0.45) });
      offset += list.length;
      const parts = (group.children as THREE.Mesh[]).map(child => {
        child.updateMatrix();
        const mesh = new THREE.InstancedMesh(child.geometry, child.material, list.length);
        mesh.frustumCulled = false;
        mesh.receiveShadow = true;
        list.forEach(({ m, shade }, i) => {
          mesh.setMatrixAt(i, matrix.multiplyMatrices(m, child.matrix));
          mesh.setColorAt(i, tint.setScalar(shade));
        });
        close.add(mesh);
        return { mesh, local: child.matrix };
      });
      batches.set(id, (slot, on) => {
        const world = list[slot].m;
        for (const { mesh, local } of parts) {
          mesh.setMatrixAt(slot, on ? matrix.multiplyMatrices(world, local) : hidden);
          mesh.instanceMatrix.needsUpdate = true;
        }
        far.setMatrixAt(base + slot, on ? matrix.multiplyMatrices(world, shape) : hidden);
        far.instanceMatrix.needsUpdate = true;
      });
    });
    bindings.set(targetGroup, batches);
    const inverse = targetGroup.matrixWorld.clone().invert();
    return { bounds, close, far, hits, photoTargets, inverse };
  });

  function update(cam: THREE.Camera, reach: number) {
    frustum.setFromProjectionMatrix(projection.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    hits.length = 0;
    for (const section of sections) {
      const { bounds, close, far, photoTargets } = section;
      const distance = bounds.distanceToPoint(cam.position);
      const visible = frustum.intersectsBox(bounds);
      close.visible = visible && distance < (k.lite ? 7 : 11);
      far.visible = visible && !close.visible;
      if (!close.visible || localCamera.copy(cam.position).applyMatrix4(section.inverse).z <= 0) continue;
      if (distance <= reach + 2) hits.push(...section.hits);
      for (const target of photoTargets) {
        if (target.bounds.distanceToPoint(cam.position) < (k.lite ? 4 : 7) && frustum.intersectsBox(target.bounds)) {
          products.requestPhoto(target.id);
        }
      }
    }
  }

  function setVisible(item: StockItem, on: boolean) {
    if (item.hit.visible === on) return;
    bindings.get(item.hit.parent!)?.get(item.id)?.(item.slot, on);
    item.hit.visible = on;
  }
  return { update, hits, setVisible };
}
