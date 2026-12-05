/** Sayt hər açılışda təsadüfi maskotla (və onun giriş videosu ilə) açılır; kənarda duran maskota toxunanda növbəti ilə əvəzlənir. */
export type MascotId = 'oglan' | 'qiz' | 'robot';
const ORDER: MascotId[] = ['oglan', 'qiz', 'robot'];

/**
 * beam – klikdə oynanan hərəkət (gözlər açıq olmalıdır) və həmin klipin hər 2-ci kadrında
 * göz bəbəklərinin yeri: [sol x, sol y, sağ x, sağ y], 320x360 kadr daxilində.
 */
interface Mascot { sheets: string; hello: string; beam: { clip: 'talk' | 'thumbs'; eyes: [number, number, number, number][] } }

export const MASCOTS: Record<MascotId, Mascot> = {
  oglan: {
    sheets: '/brand/oglan',
    hello: 'Salam! Mən Martiyəm – sizin alış-veriş qoruyucunuz.',
    beam: { clip: 'talk', eyes: [[115.5, 62, 134.5, 60], [116, 62.5, 134, 60.5], [116, 63, 134.5, 61.5], [116, 64.5, 134, 62.5], [116, 66, 134.5, 64], [116, 67.5, 134, 65.5], [115.5, 68.5, 134.5, 67.5], [116, 71, 134.5, 68.5]] }
  },
  qiz: {
    sheets: '/brand/marti-qiz',
    hello: 'Salam! Mən sizin alış-veriş qoruyucunuzam.',
    beam: { clip: 'talk', eyes: [[134, 73, 155, 71.5], [134, 74.5, 155, 72.5], [134, 75, 155, 73], [134, 75, 155, 73], [134, 71.5, 155, 69.5], [134, 70, 155, 68], [133.5, 65.5, 155, 63.5], [133, 62.5, 155.5, 60.5]] }
  },
  robot: {
    sheets: '/brand/robot',
    hello: 'Salam! Mən Megastore robotuyam – sizin alış-veriş köməkçinizəm.',
    beam: { clip: 'talk', eyes: [[150, 84.5, 172, 69.5], [149.5, 84.5, 172.5, 69.5], [149.5, 86.5, 172, 70.5], [149.5, 88, 172, 72.5], [149.5, 90.5, 172, 74.5], [149, 92, 172, 76.5], [149.5, 94, 172, 78], [149.5, 95.5, 172, 79.5]] }
  }
};

let chosen: MascotId | null = null;

/** Yalnız brauzerdə (effekt və hadisələrdə) çağırılır. Yoxlama üçün: ?maskot=oglan, ?maskot=qiz, ?maskot=robot */
export function getMascot(): MascotId {
  if (!chosen) {
    const forced = new URLSearchParams(window.location.search).get('maskot');
    chosen = ORDER.find((id) => id === forced) ?? ORDER[Math.floor(Math.random() * ORDER.length)];
  }
  return chosen;
}

export function nextMascot(): MascotId {
  return ORDER[(ORDER.indexOf(getMascot()) + 1) % ORDER.length];
}

/** Maskotu növbəti ilə əvəz edir (kənarda duran maskota toxunanda) */
export function swapMascot(): MascotId {
  chosen = nextMascot();
  return chosen;
}
