/** Sayt hər açılanda maskot təsadüfi seçilir: oğlan və ya qız. Giriş animasiyası və künc maskotu eyni seçimi işlədir. */
export type MascotId = 'oglan' | 'qiz';

export const MASCOTS: Record<MascotId, { sheets: string; eyes: [number, number][]; hello: string }> = {
  oglan: { sheets: '/brand/marti', eyes: [[0.37, 0.17], [0.445, 0.17]], hello: 'Salam! Mən Martiyəm – sizin alış-veriş qoruyucunuz.' },
  qiz: { sheets: '/brand/marti-qiz', eyes: [[0.47, 0.2], [0.55, 0.195]], hello: 'Salam! Mən sizin alış-veriş qoruyucunuzam.' }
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
