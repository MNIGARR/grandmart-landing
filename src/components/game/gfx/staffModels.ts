import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';

/**
 * Mağaza işçilərinin real modelləri (`public/models/staff.glb`).
 * Blender + MPFB (MakeHuman, CC0 asset-lər) ilə qurulub: skeletli (game_engine rig), forma – qırmızı polo,
 * tünd şalvar. Rest-poza qollar aşağı salınmış təbii duruşdur; hərəkətlər (baxış, nəfəs, skan, salam)
 * oyunda sümüklər üzərindən prosedur verilir. Meşlər Draco ilə sıxılıb (`public/draco/`).
 */
export const STAFF_URL = '/models/staff.glb';
/** alıcılar: eyni skelet, gündəlik geyim (`scripts/shopper-models.py`) */
export const SHOPPERS_URL = '/models/shoppers.glb';

/** personajlar: hər kassaya ayrıca sima */
export type StaffLook = 'CashierF' | 'CashierF2' | 'CashierM' | 'WorkerM';

/** ad → personajın kök obyekti (armatur); klonlanaraq istifadə olunur */
export type StaffModels = Map<string, THREE.Object3D>;

/** Yüklənməsə `null`: kassirlər köhnə prosedur personajla qurulur. */
export const loadStaff = () => loadCharacters(STAFF_URL);
/** Yüklənməsə `null`: oyun alıcılarsız davam edir. */
export const loadShoppers = () => loadCharacters(SHOPPERS_URL);

async function loadCharacters(url: string): Promise<StaffModels | null> {
  const draco = new DRACOLoader();
  draco.setDecoderPath('/draco/');
  draco.setDecoderConfig({ type: 'wasm' });
  try {
    const loader = new GLTFLoader();
    loader.setDRACOLoader(draco);
    const gltf = await loader.loadAsync(url);
    const out: StaffModels = new Map();
    gltf.scene.children.forEach((root) => {
      let skinned = false;
      root.traverse((node) => {
        // bütün personajların sümükləri eyni adlıdır, GLTFLoader isə təkrarlara "_1", "_2" artırır: əsl ad qaytarılır
        if ((node as THREE.Bone).isBone) node.name = node.name.replace(/_[1-9]\d*$/, '');
        const mesh = node as THREE.SkinnedMesh;
        if (!mesh.isMesh) return;
        skinned ||= !!mesh.isSkinnedMesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        const mat = mesh.material as THREE.MeshStandardMaterial;
        const thin = /eyebrow|eyelash/i.test(mesh.name);
        const hair = /hair|ponytail|short0|long0|bob|bun/i.test(mesh.name);
        if (hair) {
          // saç: sıralama xətası olmasın deyə şəffaflıq əvəzinə alfa-kəsik
          mat.transparent = false;
          mat.alphaTest = 0.45;
          mat.depthWrite = true;
          mat.side = THREE.DoubleSide;
        } else if (thin) {
          mat.transparent = true;
          mat.depthWrite = false;
          mesh.renderOrder = 2;
        }
      });
      if (skinned) out.set(root.name, root);
    });
    return out.size ? out : null;
  } catch {
    return null;
  } finally {
    draco.dispose();
  }
}
