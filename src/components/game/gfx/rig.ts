/**
 * Skeletli insan modeli (game_engine rig) üçün köməkçi: klonlayır və sümükləri prosedur fırladır.
 * Model +z-yə baxır, +x – personajın sol tərəfidir (Blender-dəki `_l` sümükləri).
 */
import * as THREE from 'three';
import { SkeletonUtils } from 'three/examples/jsm/utils/SkeletonUtils.js';
import type { Kit } from './kit';

export interface Joint {
  bone: THREE.Object3D;
  /** sümüyün rest-pozadakı yeri (model fəzası) */
  at: THREE.Vector3;
  rest: THREE.Quaternion;
  ax: [THREE.Vector3, THREE.Vector3, THREE.Vector3];
}

/** Modelin klonunu `g` qrupuna qoyur; `g` bu anda mənşədə və valideynsiz olmalıdır. */
export function rigModel(k: Kit, g: THREE.Group, src: THREE.Object3D) {
  const model = SkeletonUtils.clone(src) as THREE.Object3D;
  model.position.set(0, 0, 0);
  model.rotation.set(0, 0, 0);
  g.add(model);
  model.traverse((node) => {
    const mat = (node as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
    if (!mat || mat.envMap) return;
    // materiallar klonlar arasında paylaşılır: bir dəfə kifayətdir
    mat.envMap = k.env;
    mat.envMapIntensity = 0.3;
    mat.needsUpdate = true;
  });
  g.updateMatrixWorld(true);

  const pq = new THREE.Quaternion();
  /** hər hərəkət valideynin rest-fəzasındakı ox ətrafında rest-pozaya əlavə olunur */
  const joint = (name: string): Joint | null => {
    const bone = model.getObjectByName(name);
    if (!bone || !bone.parent) return null;
    bone.parent.getWorldQuaternion(pq).invert();
    const axis = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).applyQuaternion(pq).normalize();
    return {
      bone, at: bone.getWorldPosition(new THREE.Vector3()), rest: bone.quaternion.clone(),
      ax: [axis(1, 0, 0), axis(0, 1, 0), axis(0, 0, 1)]
    };
  };
  return { model, joint };
}

const qa = new THREE.Quaternion();
/** sümüyü rest-pozaya qaytarır və model fəzasının oxları ətrafında fırladır: əvvəl z, sonra x (əyilmə), sonra y (dönmə) */
export function pose(j: Joint | null, x: number, y = 0, z = 0) {
  if (!j) return;
  j.bone.quaternion.copy(j.rest);
  if (z) j.bone.quaternion.premultiply(qa.setFromAxisAngle(j.ax[2], z));
  if (x) j.bone.quaternion.premultiply(qa.setFromAxisAngle(j.ax[0], x));
  if (y) j.bone.quaternion.premultiply(qa.setFromAxisAngle(j.ax[1], y));
}
