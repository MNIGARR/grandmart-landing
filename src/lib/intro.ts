/**
 * Video yüklənməmiş istifadəçi səhifəni aşağı sürüşdürüb: giriş gizlənir, küncdəki maskot "gözləyin" deyir (WAIT);
 * video hazır olanda maskot aşağı uçur (READY) və video aşağıdan yuxarı çəkilib açılır; yüklənmə alınmasa – CANCEL.
 */
export const INTRO_WAIT = 'intro:wait';
export const INTRO_READY = 'intro:ready';
export const INTRO_CANCEL = 'intro:cancel';
/** maskot aşağı uçandan neçə ms sonra video yuxarı çəkilir (mascot.css-dəki .is-diving ilə uyğun) */
export const PULL_DELAY = 650;
