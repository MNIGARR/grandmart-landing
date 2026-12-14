/** Küncdəki maskot: kənarda duran maskota toxunanda növbəti ilə əvəzlənir; "Maskotlarımız" bölməsindən də seçilə bilər. */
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
/** show – maskotun öz şousu (kadr dəsti, kadr sayı, sürət): kənarda durana toxunanda əvəzlənmək yerinə onu oynayır */
/** scrollUp – şou toxunuşda yox, səhifə yuxarı sürüşdürüləndə oynayır (toxunuş maskotu adi qaydada əvəzləyir) */
interface MascotShow { file: string; frames: number; fps: number; scrollUp?: boolean }
/** dive – səhifə aşağı sürüşdürüləndə oynayan hərəkət (adi uçuş klipinin yerinə) */
/** strike – düyməyə klikləyəndə hədəfə vurulan effekt: eyes – gözlərdən yaşıl şüa (robot), letter – M hərfləri (oğlan), lightning – ildırım (qız) */
type MascotStrike = 'eyes' | 'letter' | 'lightning';
/** fly – adi uçuş klipinin əvəzinə bu maskotun öz uçuş kadr dəsti (fly-hover.webp; fayl adı dəyişir ki, brauzer köhnə şəkli keşdən verməsin): kadr sayı və sürət */
interface MascotFly { file: string; frames: number; fps: number }
/** idle – fly kimi, adi dayanma klipinin əvəzinə (idle.webp dəstək çatı və oyun üçün qalır) */
/** calm – jestləri (danışma, əla, dönmə) yoxdur: həmişə duruş klipində qalır, yalnız sürüşdürmə hərəkətləri oynayır */
/** noFlip – dönmə (flip) hərəkəti yoxdur: robot yerində "əla" göstərir, qızın və oğlanın köhnə dönmə klipi silinib */
interface Mascot { strike: MascotStrike; noFlip?: boolean; calm?: boolean; idle?: MascotFly; fly?: MascotFly; sheets: string; hello: string; show?: MascotShow; dive?: MascotShow; feet?: [number, number, number, number][]; beam: { clip: 'talk' | 'thumbs'; eyes: [number, number, number, number][] } }

export const MASCOTS: Record<MascotId, Mascot> = {
  oglan: {
    strike: 'letter',
    // /brand faylları brauzerdə bir gün saxlanılır (next.config.ts): kadrlar dəyişəndə qovluğun və ya faylın adı da dəyişməlidir
    sheets: '/brand/kapitan',
    calm: true,
    noFlip: true,
    /** videodan kəsilmiş havada dayanma: qolları çarpaz, plaşı dalğalanır; 48 kadr, 12 kadr/san, irəli-geri */
    idle: { file: 'idle', frames: 48, fps: 12 },
    hello: 'Salam! Mən Kapitan M-əm – ağır səbətləri mənə tapşırın!',
    /** yumruğunu qaldırıb havada uçur, plaşı dalğalanır (10 s, 120 kadr); səhifə yuxarı sürüşdürüləndə oynayır */
    show: { file: 'show-1', frames: 120, fps: 12, scrollUp: true },
    /** sıçrayıb başıaşağı enir (videodakı fırlanma hissəsi çıxarılıb); 58 kadr, 24 kadr/san */
    dive: { file: 'dive', frames: 58, fps: 24 },
    beam: { clip: 'talk', eyes: [[115.5, 62, 134.5, 60], [116, 62.5, 134, 60.5], [116, 63, 134.5, 61.5], [116, 64.5, 134, 62.5], [116, 66, 134.5, 64], [116, 67.5, 134, 65.5], [115.5, 68.5, 134.5, 67.5], [116, 71, 134.5, 68.5]] }
  },
  qiz: {
    strike: 'lightning',
    noFlip: true,
    /** videodan kəsilmiş hava üzməsi: 48 kadr, 24 kadr/san, irəli-geri təkrarlanır */
    fly: { file: 'fly-hover', frames: 48, fps: 24 },
    sheets: '/brand/megaflash',
    calm: true,
    /** videodan kəsilmiş havada dayanma: əllər beldə, saçı dalğalanır; sürüşdürməyəndə görünür; 60 kadr, 12 kadr/san, irəli-geri */
    idle: { file: 'idle', frames: 60, fps: 12 },
    hello: 'Salam! Mən MegaFlasham – yeni təklifləri ilk mən xəbər verirəm.',
    /** ildırımla Megastore loqosunu çəkir */
    show: { file: 'show-2', frames: 120, fps: 12 },
    beam: { clip: 'talk', eyes: [[134, 73, 155, 71.5], [134, 74.5, 155, 72.5], [134, 75, 155, 73], [134, 75, 155, 73], [134, 71.5, 155, 69.5], [134, 70, 155, 68], [133.5, 65.5, 155, 63.5], [133, 62.5, 155.5, 60.5]] }
  },
  robot: {
    strike: 'eyes',
    noFlip: true,
    sheets: '/brand/robot',
    hello: 'Salam! Mən MegaDostam – sizin alış-veriş köməkçinizəm.',
    /** motosiklətə çevrilir, fara yanır, sonra yenə robot olur (92 kadr: 61 irəli + 31 geri) */
    show: { file: 'show-1', frames: 92, fps: 12 },
    /** uçuş klipinin hər kadrında ayaqaltıların yeri: [arxa x, arxa y, ön x, ön y] – alov buradan çıxır */
    feet: [[110, 333, 163, 344], [108, 332, 158, 344], [108, 332, 158, 344], [108, 332, 158, 344], [108, 332, 154, 342], [108, 332, 154, 342],
      [108, 331, 151, 341], [108, 331, 151, 341], [108, 331, 151, 341], [107, 328, 152, 340], [107, 328, 152, 340], [104, 324, 151, 340],
      [104, 324, 151, 340], [104, 324, 151, 340], [98, 321, 147, 339], [98, 321, 147, 339], [98, 321, 147, 339], [89, 319, 142, 340],
      [89, 319, 142, 340], [83, 317, 137, 341], [83, 317, 137, 341], [83, 317, 137, 341], [78, 316, 136, 341]],
    beam: { clip: 'talk', eyes: [[128.4, 69, 173.2, 68.6], [128.4, 69, 173.2, 68.6], [128.7, 70.1, 172.8, 69.9], [128, 71.3, 172.4, 71.9], [127.8, 72.5, 172.2, 73.8], [128, 74.4, 172.2, 75.4], [128.4, 76.1, 172.5, 77.3], [128.3, 77.3, 173, 78.5]] }
  }
};

let chosen: MascotId | null = null;

/** Müvəqqəti: false olanda küncdə həmişə oğlan maskot olur. Təsadüfi seçimi qaytarmaq üçün true edin. ?maskot=qiz / ?maskot=robot yoxlama üçün yenə işləyir. */
const RANDOM_START = false;

/** Yalnız brauzerdə (effekt və hadisələrdə) çağırılır. Yoxlama üçün: ?maskot=oglan, ?maskot=qiz, ?maskot=robot */
export function getMascot(): MascotId {
  if (!chosen) {
    const forced = new URLSearchParams(window.location.search).get('maskot');
    chosen = ORDER.find((id) => id === forced) ?? (RANDOM_START ? ORDER[Math.floor(Math.random() * ORDER.length)] : ORDER[0]);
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
