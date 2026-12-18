/**
 * Oyun səsləri: fayl yoxdur, hamısı Web Audio ilə sintez olunur (məhsul götürmək, arabaya atmaq, barkod,
 * addım, təkər səsi, qapı, mağaza anonsu). Saytın ümumi səs seçimi (söndürmə) nəzərə alınır.
 */
import { soundEnabled } from '@/lib/pageSound';

export interface Sfx {
  resume: () => void;
  pick: () => void;
  drop: () => void;
  put: () => void;
  beep: () => void;
  door: (open: boolean) => void;
  win: () => void;
  step: (power: number) => void;
  /** təkərlərin səsi: 0..1 (hərəkət sürəti) */
  roll: (level: number) => void;
  /** vaxtaşırı mağaza anonsu (qısa "ding-dong") */
  tick: (dt: number) => void;
  dispose: () => void;
}

export function createSfx(): Sfx {
  let ctx: AudioContext | null = null;
  let noise: AudioBuffer | null = null;
  let master: GainNode | null = null;
  let rollGain: GainNode | null = null;
  let hum: GainNode | null = null;
  let announce = 38;

  const ac = () => {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.9;
      master.connect(ctx.destination);
      // ağ küy tamponu
      noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      // davamlı səslər: təkər və mağaza uğultusu
      const loop = (freq: number, q: number, type: BiquadFilterType) => {
        const src = ctx!.createBufferSource();
        src.buffer = noise;
        src.loop = true;
        const f = ctx!.createBiquadFilter();
        f.type = type; f.frequency.value = freq; f.Q.value = q;
        const g = ctx!.createGain();
        g.gain.value = 0;
        src.connect(f).connect(g).connect(master!);
        src.start();
        return g;
      };
      rollGain = loop(520, 0.9, 'bandpass');
      hum = loop(160, 0.5, 'lowpass');
      hum.gain.value = 0.02;
    } catch { ctx = null; }
    return ctx;
  };
  const ready = () => {
    if (!soundEnabled()) return null;
    const c = ac();
    if (!c || !master) return null;
    if (c.state === 'suspended') void c.resume();
    return c;
  };
  const tone = (type: OscillatorType, f0: number, f1: number, dur: number, gain: number, delay = 0) => {
    const c = ready();
    if (!c || !master) return;
    const t = c.currentTime + delay;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(master);
    o.start(t); o.stop(t + dur + 0.02);
  };
  const burst = (freq: number, q: number, dur: number, gain: number, type: BiquadFilterType = 'bandpass', sweep = 0) => {
    const c = ready();
    if (!c || !master || !noise) return;
    const t = c.currentTime;
    const s = c.createBufferSource();
    s.buffer = noise;
    const f = c.createBiquadFilter();
    f.type = type; f.frequency.setValueAtTime(freq, t); if (sweep) f.frequency.exponentialRampToValueAtTime(sweep, t + dur); f.Q.value = q;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(master);
    s.start(t, Math.random()); s.stop(t + dur + 0.02);
  };

  return {
    resume() { ready(); },
    pick() { tone('sine', 520, 820, 0.09, 0.07); burst(2600, 1, 0.03, 0.03); },
    drop() { tone('sine', 150, 62, 0.16, 0.16); burst(3200, 6, 0.2, 0.035); tone('triangle', 1900, 1400, 0.18, 0.012, 0.01); },
    put() { tone('sine', 420, 300, 0.08, 0.06); burst(1400, 1, 0.04, 0.025); },
    beep() { tone('square', 1900, 1900, 0.09, 0.045); },
    door(open) { burst(open ? 380 : 900, 1.2, 0.55, 0.05, 'bandpass', open ? 1100 : 320); },
    win() { [523, 659, 784, 1046].forEach((f, i) => tone('sine', f, f, 0.32, 0.07, i * 0.11)); },
    step(power) { burst(260, 0.7, 0.06, 0.04 * Math.min(1, power), 'lowpass'); },
    roll(level) {
      if (!ctx || !rollGain) return;
      rollGain.gain.setTargetAtTime(soundEnabled() ? Math.min(1, level) * 0.045 : 0, ctx.currentTime, 0.12);
      if (hum) hum.gain.setTargetAtTime(soundEnabled() ? 0.02 : 0, ctx.currentTime, 0.4);
    },
    tick(dt) {
      announce -= dt;
      if (announce > 0) return;
      announce = 55 + Math.random() * 40;
      tone('sine', 880, 880, 0.5, 0.03); tone('sine', 659, 659, 0.7, 0.03, 0.42);
    },
    dispose() { void ctx?.close(); ctx = null; }
  };
}
