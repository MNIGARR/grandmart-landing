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
/** strike – düyməyə klikləyəndə hədəfə vurulan effekt: eyes – gözlərdən sarı şüa (robot), letter – M hərfləri (oğlan), lightning – ildırım (qız) */
type MascotStrike = 'eyes' | 'letter' | 'lightning';
/** fly – adi uçuş klipinin əvəzinə bu maskotun öz uçuş kadr dəsti (fly-hover.webp; fayl adı dəyişir ki, brauzer köhnə şəkli keşdən verməsin): kadr sayı və sürət */
interface MascotFly { file: string; frames: number; fps: number }
/** idle – fly kimi, adi dayanma klipinin əvəzinə (idle.webp dəstək çatı və oyun üçün qalır) */
/** calm – jestləri (danışma, əla, dönmə) yoxdur: həmişə duruş klipində qalır, yalnız sürüşdürmə hərəkətləri oynayır */
/** noFlip – dönmə (flip) hərəkəti yoxdur: robot yerində "əla" göstərir, qızın və oğlanın köhnə dönmə klipi silinib */
/** chest – sinədəki M nişanının yeri duruş (idle) klipinin hər 2-ci kadrında, 320x360 kadr daxilində: M hərfi oradan atılır */
interface Mascot { chest?: [number, number][]; strike: MascotStrike; noFlip?: boolean; calm?: boolean; idle?: MascotFly; fly?: MascotFly; sheets: string; hello: string; show?: MascotShow; dive?: MascotShow; beam: { clip: 'idle' | 'talk' | 'thumbs'; eyes: [number, number, number, number][] } }

export const MASCOTS: Record<MascotId, Mascot> = {
  oglan: {
    strike: 'letter',
    // /brand faylları brauzerdə bir gün saxlanılır (next.config.ts): kadrlar dəyişəndə qovluğun və ya faylın adı da dəyişməlidir
    sheets: '/brand/kapitan',
    calm: true,
    noFlip: true,
    /** videodan kəsilmiş havada dayanma: qolları çarpaz, plaşı dalğalanır; 48 kadr, 12 kadr/san, irəli-geri */
    idle: { file: 'idle', frames: 48, fps: 12 },
    chest: [
      [108, 104.5], [108.5, 105], [109, 106], [110.5, 106.5], [111, 107], [111.5, 107.5],
      [111.5, 107.5], [111.5, 107.5], [111, 107], [110, 106.5], [109, 106], [108, 105],
      [107.5, 104.5], [107.5, 104], [107.5, 104], [107.5, 104], [107.5, 104.5], [108, 104.5],
      [108.5, 105], [109.5, 105.5], [110.5, 106.5], [111, 107], [111.5, 107.5], [111.5, 107.5]
    ],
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
    /** sinəsindəki sarı ildırım nişanının mərkəzi: idle klipinin hər 2-ci kadrında (30 ölçü); ildırım oradan çıxır */
    chest: [
      [174.6, 119.3], [174.5, 114.5], [174.2, 111], [174.2, 107.7], [174.2, 105.8], [173.9, 106],
      [174.1, 108.3], [174.1, 110.9], [174.4, 114.1], [174.4, 117.2], [174.3, 120.2], [174.4, 121.9],
      [174.4, 122], [174.4, 121.2], [174.6, 117.7], [174.3, 114], [174.4, 110.5], [174.3, 107.6],
      [174.4, 106.1], [174.2, 105.1], [174.4, 105.8], [174.3, 108.3], [174.2, 110.8], [174.5, 113.9],
      [174.6, 117.7], [174.5, 120.3], [174.6, 121.5], [174.7, 122.8], [174.6, 121.1], [174.7, 117.2]
    ],
    hello: 'Salam! Mən MegaFlasham – yeni təklifləri ilk mən xəbər verirəm.',
    /** ildırımla Megastore loqosunu çəkir */
    show: { file: 'show-2', frames: 120, fps: 12 },
    beam: { clip: 'talk', eyes: [[134, 73, 155, 71.5], [134, 74.5, 155, 72.5], [134, 75, 155, 73], [134, 75, 155, 73], [134, 71.5, 155, 69.5], [134, 70, 155, 68], [133.5, 65.5, 155, 63.5], [133, 62.5, 155.5, 60.5]] }
  },
  robot: {
    strike: 'eyes',
    noFlip: true,
    sheets: '/brand/robot',
    calm: true,
    /** videodan kəsilmiş havada dayanma: ayaqlarının altından alov püskürür; 60 kadr, 12 kadr/san, irəli-geri */
    idle: { file: 'hover', frames: 60, fps: 12 },
    /** uçuşda da eyni klip: robot onsuz da havadadır, sürüşdürəndə hərəkət dəyişmir */
    fly: { file: 'hover', frames: 60, fps: 12 },
    hello: 'Salam! Mən MegaDostam – sizin alış-veriş köməkçinizəm.',
    /** motosiklətə çevrilir, fara yanır, sonra yenə robot olur (92 kadr: 61 irəli + 31 geri) */
    show: { file: 'show-1', frames: 92, fps: 12 },
    beam: { clip: 'idle', eyes: [
      [142.5, 55.6, 179.5, 55.6], [142.5, 56.2, 179.5, 56.2], [142.6, 55.7, 179.6, 55.7], [142.6, 54.2, 179.6, 54.2], [142.5, 51.7, 179.7, 51.6], [142.3, 48.6, 179.8, 48.5],
      [142.3, 44.2, 179.7, 44.1], [142.5, 40.8, 179.7, 40.7], [142.3, 37.7, 179.6, 37.5], [142.5, 35.1, 179.5, 35.1], [142.8, 33.9, 179, 34], [143, 33.4, 178.7, 33.5],
      [142.7, 34.1, 179, 34.1], [142.4, 35.6, 179.6, 35.4], [142.3, 38.4, 179.6, 38.2], [142.4, 41.7, 179.6, 41.5], [142.3, 45.3, 179.6, 45.1], [142.3, 48.7, 179.7, 48.5],
      [142.4, 51.8, 179.8, 51.7], [142.4, 53.1, 179.7, 53], [142.4, 52.9, 179.6, 52.8], [142.5, 51.2, 179.6, 51.2], [142.4, 48.4, 179.7, 48.4], [142.4, 44.7, 179.7, 44.6],
      [142.4, 39.5, 179.6, 39.5], [142.4, 36.3, 179.7, 36.2], [142.6, 34.4, 179.6, 34.4], [142.6, 34.4, 179.4, 34.3], [142.4, 35.9, 179.7, 35.9], [142.4, 39.3, 179.7, 39.2]] }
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
