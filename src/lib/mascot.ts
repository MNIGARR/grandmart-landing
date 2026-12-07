/** Sayt hər açılışda təsadüfi maskotla (və onun giriş videosu ilə) açılır; kənarda duran maskota toxunanda növbəti ilə əvəzlənir. */
export type MascotId = 'oglan' | 'qiz' | 'robot';
export const ORDER: MascotId[] = ['oglan', 'qiz', 'robot'];
/** "Maskotlarımız" bölməsi küncdəki maskotu seçir (detail: MascotId) */
export const MASCOT_PICK = 'mascot:pick';
/** küncdəki maskot dəyişdi (detail: MascotId) – bölmə hansının seçildiyini göstərir */
export const MASCOT_CHANGE = 'mascot:change';

/**
 * beam – klikdə oynanan hərəkət (gözlər açıq olmalıdır) və həmin klipin hər 2-ci kadrında
 * göz bəbəklərinin yeri: [sol x, sol y, sağ x, sağ y], 320x360 kadr daxilində.
 */
interface Mascot { sheets: string; hello: string; beam: { clip: 'talk' | 'thumbs'; eyes: [number, number, number, number][] } }

export const MASCOTS: Record<MascotId, Mascot> = {
  oglan: {
    sheets: '/brand/oglan',
    hello: 'Salam! Mən Kapitan M-əm – sizin alış-veriş qoruyucunuz.',
    beam: { clip: 'talk', eyes: [[115.5, 62, 134.5, 60], [116, 62.5, 134, 60.5], [116, 63, 134.5, 61.5], [116, 64.5, 134, 62.5], [116, 66, 134.5, 64], [116, 67.5, 134, 65.5], [115.5, 68.5, 134.5, 67.5], [116, 71, 134.5, 68.5]] }
  },
  qiz: {
    sheets: '/brand/marti-qiz',
    hello: 'Salam! Mən Flash M-əm – yeni təklifləri ilk mən xəbər verirəm.',
    beam: { clip: 'talk', eyes: [[134, 73, 155, 71.5], [134, 74.5, 155, 72.5], [134, 75, 155, 73], [134, 75, 155, 73], [134, 71.5, 155, 69.5], [134, 70, 155, 68], [133.5, 65.5, 155, 63.5], [133, 62.5, 155.5, 60.5]] }
  },
  robot: {
    sheets: '/brand/robot',
    hello: 'Salam! Mən Megatronam – sizin alış-veriş köməkçinizəm.',
    beam: { clip: 'talk', eyes: [[128.4, 69, 173.2, 68.6], [128.4, 69, 173.2, 68.6], [128.7, 70.1, 172.8, 69.9], [128, 71.3, 172.4, 71.9], [127.8, 72.5, 172.2, 73.8], [128, 74.4, 172.2, 75.4], [128.4, 76.1, 172.5, 77.3], [128.3, 77.3, 173, 78.5]] }
  }
};

let chosen: MascotId | null = null;

/** Müvəqqəti: false olanda sayt həmişə oğlan maskotla (və onun yeni videosu ilə) açılır. Təsadüfi seçimi qaytarmaq üçün true edin. ?maskot=qiz / ?maskot=robot yoxlama üçün yenə işləyir. */
const RANDOM_START = false;

/** Telefonda qızın portret videosu ilə açılış: hazırda söndürülüb (telefon da kompüter kimi təsadüfi maskot və üfüqi videolarla açılır). Yenidən yandırmaq üçün true edin. */
const PHONE_PORTRAIT_INTRO = false;
export function phoneVideo(): boolean {
  return PHONE_PORTRAIT_INTRO && window.matchMedia('(max-width: 640px)').matches && !new URLSearchParams(window.location.search).get('maskot');
}

/** Yalnız brauzerdə (effekt və hadisələrdə) çağırılır. Yoxlama üçün: ?maskot=oglan, ?maskot=qiz, ?maskot=robot */
export function getMascot(): MascotId {
  if (!chosen) {
    const forced = new URLSearchParams(window.location.search).get('maskot');
    chosen = ORDER.find((id) => id === forced) ?? (phoneVideo() ? 'qiz' : RANDOM_START ? ORDER[Math.floor(Math.random() * ORDER.length)] : ORDER[0]);
  }
  return chosen;
}

export function nextMascot(): MascotId {
  return ORDER[(ORDER.indexOf(getMascot()) + 1) % ORDER.length];
}

/** Maskotu növbəti ilə (və ya verilmiş maskotla) əvəz edir */
export function swapMascot(to: MascotId = nextMascot()): MascotId {
  chosen = to;
  window.dispatchEvent(new CustomEvent(MASCOT_CHANGE, { detail: chosen }));
  return chosen;
}
