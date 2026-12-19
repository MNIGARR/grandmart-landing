import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

/**
 * Meyvə-tərəvəzin real modelləri (`public/models/produce.glb`).
 * Hər node-un adı məhsulun id-sidir; model altda mərkəzlənib, ölçüsü oyunun miqyasındadır (metr).
 * Alma və banan Poly Haven fotoskanlarıdır (CC0), qalanları Blender-də qurulub, tekstura bişirilib.
 */
export const PRODUCE_URL = '/models/produce.glb';

export interface ProduceModel {
  geometry: THREE.BufferGeometry;
  material: THREE.MeshStandardMaterial;
  /** modelin ölçüsü: en (x), hündürlük (y), dərinlik (z) */
  size: THREE.Vector3;
}

export type ProduceModels = Map<string, ProduceModel>;

/** Yüklənməsə `null` qaytarır: oyun köhnə prosedur modellərlə davam edir. */
export async function loadProduce(): Promise<ProduceModels | null> {
  try {
    const gltf = await new GLTFLoader().loadAsync(PRODUCE_URL);
    const out: ProduceModels = new Map();
    gltf.scene.updateMatrixWorld(true);
    gltf.scene.traverse((node) => {
      const mesh = node as THREE.Mesh;
      if (!mesh.isMesh) return;
      // id node-un adıdır; çox primitivli olsa mesh valideynin adını daşıyır
      const id = mesh.name && !/^mesh_?\d*$/i.test(mesh.name) ? mesh.name : mesh.parent?.name ?? '';
      if (!id || out.has(id)) return;
      const geometry = mesh.geometry.clone().applyMatrix4(mesh.matrixWorld);
      geometry.computeBoundingBox();
      const size = geometry.boundingBox!.getSize(new THREE.Vector3());
      out.set(id, { geometry, material: mesh.material as THREE.MeshStandardMaterial, size });
    });
    return out.size ? out : null;
  } catch {
    return null;
  }
}
