/**
 * Səhifə çevrilmə səsi: səs faylı yoxdur, Web Audio ilə hər dəfə təzə yaradılır.
 * Kağız səsi = (1) bandpass süzgəcdən keçən ağ küy – tezliyi sürüşərək "xış" verir,
 * (2) kağızın xırtıltısı – bir neçə çox qısa, təsadüfi küy partlayışı, (3) səhifə düşəndə yumşaq "pat".
 */
const KEY = 'comics-sound';

let ctx: AudioContext | null = null;
let noise: AudioBuffer | null = null;

export const soundEnabled = () => {
  try { return localStorage.getItem(KEY) !== 'off'; } catch { return true; }
};
export const setSoundEnabled = (on: boolean) => {
  try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch { /* yaddaş bağlıdır: yalnız bu açılış üçün */ }
};

const context = () => {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  return ctx;
};

/** Telefonlarda (iOS) səs yalnız toxunuşun içində açılır: istifadəçi toxunanda çağırılır, sonrakı səslər taymerdən də işləyir */
export const unlockSound = () => {
  const c = context();
  if (c && c.state === 'suspended') void c.resume();
};

const noiseBuffer = (c: AudioContext) => {
  if (noise) return noise;
  noise = c.createBuffer(1, c.sampleRate, c.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return noise;
};

/** dir: 1 – irəli (səhifə çevrilir), -1 – geri */
export function playPageTurn(dir: 1 | -1 = 1) {
  if (!soundEnabled()) return;
  const c = context();
  if (!c) return;
  if (c.state === 'suspended') void c.resume();
  const buf = noiseBuffer(c);
  const t = c.currentTime + 0.01;
  const out = c.createGain();
  out.gain.value = 0.55;
  out.connect(c.destination);

  // (1) xış: tezlik 900 → 4200 Hz (geri çevirəndə tərsinə)
  const swish = c.createBufferSource();
  swish.buffer = buf;
  const band = c.createBiquadFilter();
  band.type = 'bandpass';
  band.Q.value = 0.8;
  const [from, to] = dir === 1 ? [900, 4200] : [4200, 900];
  band.frequency.setValueAtTime(from, t);
  band.frequency.exponentialRampToValueAtTime(to, t + 0.3);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(0.9, t + 0.07);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
  swish.connect(band).connect(g).connect(out);
  swish.start(t, Math.random() * 0.5, 0.5);

  // (2) kağız xırtıltısı: qısa yüksək tezlikli partlayışlar
  for (let k = 0; k < 7; k++) {
    const at = t + 0.02 + Math.random() * 0.3;
    const s = c.createBufferSource();
    s.buffer = buf;
    const hp = c.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 2500 + Math.random() * 2500;
    const gg = c.createGain();
    const peak = 0.12 + Math.random() * 0.22;
    gg.gain.setValueAtTime(0.0001, at);
    gg.gain.linearRampToValueAtTime(peak, at + 0.003);
    gg.gain.exponentialRampToValueAtTime(0.0001, at + 0.008 + Math.random() * 0.012);
    s.connect(hp).connect(gg).connect(out);
    s.start(at, Math.random() * 0.8, 0.04);
  }

  // (3) səhifə yerinə düşəndə yumşaq "pat" (geri çevirəndə əvvəldə)
  const at = dir === 1 ? t + 0.3 : t + 0.02;
  const flap = c.createBufferSource();
  flap.buffer = buf;
  const lp = c.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 520;
  const fg = c.createGain();
  fg.gain.setValueAtTime(0.0001, at);
  fg.gain.linearRampToValueAtTime(0.55, at + 0.006);
  fg.gain.exponentialRampToValueAtTime(0.0001, at + 0.11);
  flap.connect(lp).connect(fg).connect(out);
  flap.start(at, Math.random() * 0.5, 0.15);
}
