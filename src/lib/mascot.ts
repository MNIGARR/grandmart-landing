/** Sayt hər açılanda maskot təsadüfi seçilir: oğlan və ya qız. Giriş animasiyası və künc maskotu eyni seçimi işlədir. */
export type MascotId = 'oglan' | 'qiz';

/**
 * beam – klikdə oynanan hərəkət (gözlər açıq olmalıdır) və həmin klipin hər 2-ci kadrında
 * göz bəbəklərinin yeri: [sol x, sol y, sağ x, sağ y], 320x360 kadr daxilində.
 */
interface Mascot { sheets: string; hello: string; beam: { clip: 'talk' | 'thumbs'; eyes: [number, number, number, number][] } }

export const MASCOTS: Record<MascotId, Mascot> = {
  oglan: {
    sheets: '/brand/marti',
    hello: 'Salam! Mən Martiyəm – sizin alış-veriş qoruyucunuz.',
    beam: { clip: 'talk', eyes: [[121, 52, 139, 51], [126, 52, 146, 51], [135, 53, 155, 52], [142, 56, 162, 55], [145, 60, 164, 59], [141, 59, 161, 59], [136, 63, 157, 63], [136, 63, 157, 64]] }
  },
  qiz: {
    sheets: '/brand/marti-qiz',
    hello: 'Salam! Mən sizin alış-veriş qoruyucunuzam.',
    beam: { clip: 'thumbs', eyes: [[162.5, 55, 182, 59], [163.5, 55, 182, 60], [163, 55, 182, 60], [162.5, 55, 182, 60], [162, 56, 182, 60.5], [162.5, 55.5, 181.5, 60], [161, 55, 181, 60], [161, 56, 181, 60.5]] }
  }
};

let chosen: MascotId | null = null;

/** Yalnız brauzerdə (effekt və hadisələrdə) çağırılır. Yoxlama üçün: ?maskot=qiz və ya ?maskot=oglan */
export function getMascot(): MascotId {
  if (!chosen) {
    const forced = new URLSearchParams(window.location.search).get('maskot');
    chosen = forced === 'qiz' || forced === 'oglan' ? forced : Math.random() < 0.5 ? 'oglan' : 'qiz';
  }
  return chosen;
}

/** Maskotu digəri ilə əvəz edir (kənarda duran maskota toxunanda) */
export function swapMascot(): MascotId {
  chosen = getMascot() === 'qiz' ? 'oglan' : 'qiz';
  return chosen;
}
