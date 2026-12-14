import type { MascotId } from '@/lib/mascot';

/**
 * "Maskotla şəkil" (kamera rejimi): telefonun kamerasında maskotu masanın, otağın üstünə qoyub şəkil çəkmək və paylaşmaq.
 * Şəkil yalnız istifadəçinin cihazında yaranır, heç yerə göndərilmir. Mətnlər buradan dəyişdirilir.
 */
export type PoseId = 'stand' | 'sit' | 'talk' | 'thumbs';

/**
 * Pozalar: stand – tam boy, yerdə dayanan şəkil (/brand/crew); talk və thumbs – maskotun animasiyalı kadr dəsti
 * (/brand/<maskot>/talk.webp və s., 320×360 kadrlar, MartiPlayer.CELL), kamerada da canlı hərəkət edir.
 * sit – masanın, rəfin kənarında oturan şəkil; yalnız CAMERA_SIT-də şəkli olan maskotda görünür.
 */
export const CAMERA_POSES: { id: PoseId; label: string; frames?: number }[] = [
  { id: 'stand', label: 'Duruş' },
  { id: 'sit', label: 'Oturan' },
  { id: 'talk', label: 'Salam', frames: 15 },
  { id: 'thumbs', label: 'Əla', frames: 15 }
];

/** tam boy şəkillər (şəffaf fon) */
export const CAMERA_STAND: Record<MascotId, string> = {
  oglan: '/brand/crew/oglan-1.webp',
  qiz: '/brand/crew/qiz-1.webp',
  robot: '/brand/crew/robot-1.webp'
};

/** oturan şəkillər (şəffaf fon); hündürlüyü ayaqüstü şəkillə eyni miqyasdadır */
export const CAMERA_SIT: Partial<Record<MascotId, string>> = {
  qiz: '/brand/crew/qiz-oturan.webp'
};

export const CAMERA_TEXT = {
  open: 'Maskotla şəkil çək',
  title: 'Maskotla şəkil',
  promoTitle: 'Qəhrəmanlar sizin otağınızda',
  promoText: 'Kameranı açın, maskotu masanızın və ya rəfinizin üstünə qoyun, şəkil çəkib dostlarınızla paylaşın.',
  gameText: 'Maskotu öz otağınıza gətirin: kamerada yerləşdirin, şəkil çəkib paylaşın.',
  mascot: 'Maskot',
  pose: 'Poza',
  size: 'Ölçü',
  mirror: 'Maskotu çevir',
  switchCam: 'Kameranı dəyiş',
  gallery: 'Qalereyadan şəkil',
  shoot: 'Şəkil çək',
  hint: 'Maskotu barmaqla sürüşdürün · iki barmaqla böyüdün və fırladın',
  hintDesktop: 'Maskotu siçanla sürüşdürün · təkərlə böyüdün · ox düymələri, + / −, Q / E',
  starting: 'Kamera açılır…',
  denied: 'Kameraya icazə verilmədi. Brauzerin ünvan sətrindəki kamera işarəsindən icazə verib yenidən cəhd edin və ya qalereyadan şəkil seçin.',
  nocam: 'Bu cihazda kamera tapılmadı. Qalereyadan şəkil seçib maskotu onun üstünə qoya bilərsiniz.',
  insecure: 'Kamera yalnız təhlükəsiz (https) bağlantıda işləyir. Qalereyadan şəkil seçə bilərsiniz.',
  retry: 'Yenidən cəhd et',
  backToCam: 'Kameraya qayıt',
  privacy: 'Şəkil yalnız sizin cihazınızda yaranır, heç yerə göndərilmir.',
  share: 'Paylaş',
  save: 'Yadda saxla',
  again: 'Yenidən çək',
  shotAlt: (name: string) => `${name} ilə çəkdiyiniz şəkil`,
  shareTitle: 'Megastore qəhrəmanı ilə',
  shareText: (name: string) => `${name} mənim yanımdadır! Megastore qəhrəmanları ilə tanış olun.`,
  fileName: 'megastore-maskot.jpg'
};
