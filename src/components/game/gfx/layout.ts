/** Mağazanın ümumi ölçüləri və toqquşma sahələri: səhnənin hər hissəsi eyni rəqəmlərdən istifadə edir. */
import { CHECKOUT, SCALE_DESK, SHELF_FACES, type ShelfFace } from '@/data/game';
import type { Rect } from './textures';

/** divarların daxili üzü */
export const INNER = { x0: -20, x1: 20, z0: -17.5, z1: 17.5, h: 4.2 } as const;
export const BOUNDS = { x: INNER.x1 - 0.4, zMin: INNER.z0 + 0.4, zMax: INNER.z1 - 0.4 };
export const STORAGE = { x0: 12, x1: INNER.x1, z0: INNER.z0, z1: -11.8 } as const;
export const TILL_X = CHECKOUT.x;
/** ödəniş zonası (sarı pad): oynanan kassanın müştəri tərəfində (şərq), lentin başlanğıcında (cənub ucu) */
export const PAD = { x0: TILL_X + 0.65, x1: TILL_X + 1.6, z0: CHECKOUT.z, z1: CHECKOUT.z + 1.6 };
/** giriş qapısının eni (x oxunda) */
export const DOOR = { x0: 9, x1: 12.7, h: 2.75 };
/** qapı iki zolaqdır: şərq yarısı giriş (GİRİŞ), qərb yarısı çıxış (ÇIXIŞ, kassalara yaxın) */
export const DOOR_MID = (DOOR.x0 + DOOR.x1) / 2;
export const LANE_IN = (DOOR_MID + DOOR.x1) / 2;
export const LANE_OUT = (DOOR.x0 + DOOR_MID) / 2;
/** oyunçu giriş zolağından başlayır */
export const SPAWN = { x: LANE_IN, z: INNER.z1 - 2, yaw: 0 };
/** giriş və çıxış zolaqlarını ayıran paslanmayan polad məhəccər */
export const DIVIDER = { x0: DOOR_MID - 0.1, x1: DOOR_MID + 0.1, z0: 12.8, z1: 15.4 };
/** kassalar (x mərkəzləri): 1 və 3 kassirli bəzək, 2 oynanan. Pitch 3,4 m: piştaxta 1,1 + kassir zolağı 0,5 + müştərinin dayanacağı yer 1,3 */
export const LANES = [TILL_X - 3.4, TILL_X, TILL_X + 3.4] as const;

export function shelfRect({ x, z, length, depth, facing }: ShelfFace): Rect {
  const alongX = facing.endsWith('z');
  const dx = (alongX ? length : depth) / 2;
  const dz = (alongX ? depth : length) / 2;
  return { x0: x - dx, x1: x + dx, z0: z - dz, z1: z + dz };
}

/** tərəzi masası, arxasında (şimalda) dayanan işçi və alıcının dayandığı yaşıl zona (cənubda) */
export const SCALE = {
  x0: SCALE_DESK.x - SCALE_DESK.width / 2, x1: SCALE_DESK.x + SCALE_DESK.width / 2,
  z0: SCALE_DESK.z - SCALE_DESK.depth / 2, z1: SCALE_DESK.z + SCALE_DESK.depth / 2
};
export const SCALE_WORKER = { x0: SCALE_DESK.x - 0.4, x1: SCALE_DESK.x + 0.4, z0: SCALE.z0 - 0.85, z1: SCALE.z0 };
export const SCALE_PAD = { x0: SCALE.x0 - 0.15, x1: SCALE.x1 + 0.15, z0: SCALE.z1 + 0.1, z1: SCALE.z1 + 1.3 };

export const SERVICE = { x0: 13.5, x1: 14.4, z0: 11.7, z1: 14.5 };
export const CART_BAY = { x0: 13.5, x1: 19.5, z0: 15.6, z1: 17.35 };
export const BASKETS = { x0: 12.9, x1: 13.45, z0: 16, z1: 17.35 };
export const PLAYER_RADIUS = 0.28;
export const SOLIDS: Rect[] = [
  STORAGE, SERVICE, CART_BAY, BASKETS, SCALE, SCALE_WORKER,
  ...SHELF_FACES.map(shelfRect),
  DIVIDER,
  // hər kassa: piştaxta + qərb tərəfində dayanan kassir (müştəri şərq tərəfdə, piştaxtanın qarşısındadır)
  ...LANES.flatMap((x) => [
    { x0: x - 0.55, x1: x + 0.55, z0: CHECKOUT.z - CHECKOUT.length / 2, z1: CHECKOUT.z + CHECKOUT.length / 2 },
    { x0: x - 1.07, x1: x - 0.57, z0: CHECKOUT.z - 0.65, z1: CHECKOUT.z - 0.05 }
  ])
];

/** tavan lampalarının cərgələri: x mövqeləri (xətti LED panellər), z boyu hər 3.4 m-də bir */
export const LAMP_X = [-18, -14, -10, -6, -2, 2, 6, 10, 14, 18];
export const LAMP_Z = Array.from({ length: 10 }, (_, i) => (i - 4.5) * 3.4);
export const LAMP_LEN = 2.4;
