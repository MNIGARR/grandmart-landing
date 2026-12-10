/**
 * Giriş videosunun versiyası: "son" əsas girişdir (ən son video), "yeni" və "kohne" əvvəlki videolardır – müvəqqəti olaraq
 * başlıqdakı "Video" siyahısından seçilir. Seçim girişi əvvəldən açır (başqa səhifədədirsə, ana səhifəyə keçəndə açılır).
 */
export type IntroVersion = 'son' | 'yeni' | 'kohne';

/** başlıqdakı siyahının sırası və adları */
export const INTRO_TABS: { id: IntroVersion; label: string }[] = [
  { id: 'son', label: 'Ən son' },
  { id: 'yeni', label: 'Yeni' },
  { id: 'kohne', label: 'Köhnə' },
];

type State = { version: IntroVersion; run: number };
const INITIAL: State = { version: 'son', run: 0 };
let state = INITIAL;
const listeners = new Set<() => void>();

export const getIntro = () => state;
export const getIntroServer = () => INITIAL;
export const subscribeIntro = (fn: () => void) => {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
};

/** verilən versiyanı əvvəldən oynadır */
export function playIntro(version: IntroVersion) {
  state = { version, run: state.run + 1 };
  listeners.forEach((fn) => fn());
}

/**
 * Video yüklənməmiş istifadəçi səhifəni aşağı sürüşdürüb: giriş gizlənir, küncdəki maskot "gözləyin" deyir (WAIT);
 * video hazır olanda maskot aşağı uçur (READY) və video aşağıdan yuxarı çəkilib açılır; yüklənmə alınmasa – CANCEL.
 */
export const INTRO_WAIT = 'intro:wait';
export const INTRO_READY = 'intro:ready';
export const INTRO_CANCEL = 'intro:cancel';
/** maskot aşağı uçandan neçə ms sonra video yuxarı çəkilir (mascot.css-dəki .is-diving ilə uyğun) */
export const PULL_DELAY = 650;
