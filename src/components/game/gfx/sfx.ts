/**
 * Oyun səsləri: fayl yoxdur, hamısı Web Audio ilə sintez olunur (məhsul götürmək, arabaya atmaq, barkod,
 * addım, təkər səsi, qapı, mağaza anonsu). Saytın ümumi səs seçimi (söndürmə) nəzərə alınır.
 */
import {shopMusic} from './music'
import { soundEnabled } from '@/lib/pageSound';

export interface Sfx {
  resume: () => void;
  ambience:(paused:boolean,music:boolean)=>void;
  pick: () => void;
  rustle:()=>void;
  print:()=>void;
  drop: () => void;
  put: () => void;
  beep: () => void;
  door: (open: boolean) => void;
  win: () => void;
  step: (power: number) => void;
  /** təkərlərin səsi: 0..1 (hərəkət sürəti) */
  roll: (level: number) => void;
  traffic: (level: number, pan: number, leaving: boolean) => void;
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
  let tyres: GainNode | undefined, engines: GainNode | undefined;
  let stereo: StereoPannerNode | undefined;
  let streetLevel = 0, outside = false;
  let announce = 38;
  let rollTarget = 0;
  // The audio context still starts on a user gesture. Prepare the two-second
  // noise buffer during loading so the first step doesn't synthesize 96k samples.
  let samples: Float32Array<ArrayBuffer> | undefined = new Float32Array(96000);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  let paused=true, music=true, enabled=soundEnabled()
  let melody:ReturnType<typeof shopMusic>|undefined
  const sync=()=>{
    enabled=soundEnabled()
    melody?.(music&&!paused&&enabled&&!document.hidden&&!outside)
    if(ctx && (paused || !enabled || document.hidden)) {
      tyres?.gain.setTargetAtTime(0,ctx.currentTime,.06)
      engines?.gain.setTargetAtTime(0,ctx.currentTime,.06)
      streetLevel=0
    }
    if(hum&&ctx)hum.gain.setTargetAtTime(enabled&&!paused?.02:0,ctx.currentTime,.1)
  }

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
      noise = ctx.createBuffer(1, 96000, 48000);
      if (samples) noise.copyToChannel(samples, 0);
      samples = undefined;
      // davamlı səslər: təkər və mağaza uğultusu
      const loop = (freq: number, q: number, type: BiquadFilterType, output:AudioNode = master!) => {
        const src = ctx!.createBufferSource();
        src.buffer = noise;
        src.loop = true;
        const f = ctx!.createBiquadFilter();
        f.type = type; f.frequency.value = freq; f.Q.value = q;
        const g = ctx!.createGain();
        g.gain.value = 0;
        src.connect(f).connect(g).connect(output);
        src.start();
        return g;
      };
      rollGain = loop(520, 0.9, 'bandpass');
      hum = loop(160, 0.5, 'lowpass');
      if(ctx.createStereoPanner){
        stereo=ctx.createStereoPanner();
        stereo.connect(master);
      }
      tyres=loop(740,.67,'bandpass',stereo);
      engines=loop(116,.95,'lowpass',stereo);
      melody=shopMusic(ctx,master)
      sync()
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
    resume() { ready();sync() },
    ambience(p,m){paused=p;music=m;sync()},
    rustle(){burst(4200,.55,.35,.053,'bandpass',1200);burst(1700,.87,.17,.032)},
    print(){burst(950,2,.64,.04,'bandpass',1200);tone('triangle',520,392,.57,.025);burst(3300,.78,.12,.035)},
    pick() { tone('sine', 520, 820, 0.09, 0.07); burst(2600, 1, 0.03, 0.03); },
    drop() { tone('sine', 150, 62, 0.16, 0.16); burst(3200, 6, 0.2, 0.035); tone('triangle', 1900, 1400, 0.18, 0.012, 0.01); },
    put() { tone('sine', 420, 300, 0.08, 0.06); burst(1400, 1, 0.04, 0.025); },
    beep() { tone('square', 1900, 1900, 0.09, 0.045); },
    door(open) { burst(open ? 380 : 900, 1.2, 0.55, 0.05, 'bandpass', open ? 1100 : 320); },
    win() { [523, 659, 784, 1046].forEach((f, i) => tone('sine', f, f, 0.32, 0.07, i * 0.11)); },
    step(power) { burst(260, 0.7, 0.06, 0.04 * Math.min(1, power), 'lowpass'); },
    roll(level) {
      if (!ctx || !rollGain) return;
      const target = enabled && !paused ? Math.min(1, level) * 0.045 : 0;
      if (target === rollTarget || (target > 0 && Math.abs(target - rollTarget) < 0.0002)) return;
      rollTarget = target;
      rollGain.gain.setTargetAtTime(target, ctx.currentTime, 0.12);
    },
    traffic(level,pan,leaving) {
      if(!ctx || !tyres || !engines) return;
      if(outside!==leaving) { outside=leaving; sync() }
      const volume=enabled && !paused && !document.hidden ? Math.min(.78,level) : 0;
      if(!volume && !streetLevel) return;
      streetLevel=volume;
      const t=ctx.currentTime;
      tyres.gain.setTargetAtTime(volume*.12,t,.085);
      engines.gain.setTargetAtTime(volume*.52,t,.12);
      stereo?.pan.setTargetAtTime(pan,t,.1);
    },
    tick(dt) {
      announce -= dt;
      if (announce > 0) return;
      announce = 55 + Math.random() * 40;
      tone('sine', 880, 880, 0.5, 0.03); tone('sine', 659, 659, 0.7, 0.03, 0.42);
    },
    dispose() { melody?.(false);void ctx?.close(); ctx = null; }
  };
}
