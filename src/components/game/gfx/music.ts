// Original 16-bar shop instrumental. The Web Audio clock owns the beat.
const harmony = [
  [41, 57, 60, 64, 67],
  [40, 55, 59, 60, 64],
  [38, 53, 57, 60, 64],
  [43, 53, 57, 59, 62],
  [36, 52, 55, 59, 62],
  [45, 55, 59, 60, 64],
  [38, 53, 57, 60, 65],
  [43, 53, 57, 60, 62],
  [41, 57, 60, 64, 69],
  [40, 55, 59, 62, 67],
  [45, 55, 60, 64, 69],
  [43, 53, 59, 62, 67],
  [41, 57, 60, 64, 67],
  [38, 53, 57, 60, 64],
  [43, 53, 59, 62, 69],
  [36, 52, 55, 59, 64],
];
const melody = [
  [72, 0, 0, 69, 67, 0, 64, 0],
  [67, 0, 0, 0, 0, 64, 67, 0],
  [69, 0, 72, 0, 76, 0, 0, 72],
  [71, 0, 0, 69, 67, 0, 0, 0],
  [64, 0, 67, 0, 71, 72, 0, 0],
  [0, 0, 69, 0, 64, 0, 0, 0],
  [65, 0, 0, 69, 72, 0, 74, 0],
  [67, 0, 0, 0, 0, 0, 0, 0],
  [69, 0, 0, 72, 76, 0, 79, 0],
  [76, 0, 0, 74, 71, 0, 0, 0],
  [72, 0, 0, 69, 67, 0, 64, 0],
  [62, 0, 0, 0, 0, 64, 67, 0],
  [69, 0, 72, 0, 0, 0, 67, 0],
  [65, 0, 0, 64, 62, 0, 0, 0],
  [0, 0, 67, 0, 69, 0, 71, 0],
  [72, 0, 0, 0, 0, 0, 0, 0],
];
export function shopMusic(c: AudioContext, master: GainNode) {
  const volume = c.createGain(),
    tone = c.createBiquadFilter();
  volume.gain.value = 0;
  tone.type = 'lowpass';
  tone.frequency.value = 2550;
  tone.Q.value = 0.32;
  tone.connect(volume).connect(master);
  const keys = c.createPeriodicWave(new Float32Array(6), new Float32Array([0, 1, 0.19, 0.07, 0.036, 0.012]));
  const beat = 60 / 88;
  let index = 0,
    next = 0,
    playing = false;
  function play(note: number, at: number, level: number, length: number, bass = false) {
    const source = c.createOscillator(),
      envelope = c.createGain();
    if (!bass) source.setPeriodicWave(keys);
    source.frequency.value = 440 * 2 ** ((note - 69) / 12);
    const g = envelope.gain;
    g.setValueAtTime(0, at);
    g.linearRampToValueAtTime(level, at + (bass ? 0.033 : 0.019));
    g.exponentialRampToValueAtTime(0.00008, at + length);
    source.connect(envelope).connect(tone);
    source.start(at);
    source.stop(at + length + 0.02);
  }
  function schedule() {
    if (!playing || c.state !== 'running') return;
    if (next < c.currentTime) next = c.currentTime + 0.04;
    while (next < c.currentTime + 0.48) {
      const bar = Math.floor(index / 8) % harmony.length,
        e = index % 8;
      const chord = harmony[bar];
      const at = next + (e % 2 ? 0.024 : 0);
      if (e === 0 || e === 4) play(chord[0] + (e === 4 ? 7 : 0), at, 0.071, beat * 2.6, true);
      if (e === 0 || e === 5)
        for (let j = 1; j < 5; j++) play(chord[j], at + 0.018 * j, e === 0 ? 0.024 : 0.014, beat * (e === 0 ? 4 : 2));
      const note = melody[bar][e];
      if (note) play(note, at + 0.009, 0.038, beat * (e % 2 ? 1.3 : 2.45));
      next += beat / 2;
      index = (index + 1) % (harmony.length * 8);
    }
  }
  let timer: number | undefined;
  return (on: boolean) => {
    if (on === playing) return;
    playing = on;
    volume.gain.setTargetAtTime(on ? 0.38 : 0, c.currentTime, on ? 0.28 : 0.045);
    if (on) {
      next = c.currentTime + 0.05;
      schedule();
      timer = window.setInterval(schedule, 185);
    } else {
      window.clearInterval(timer);
    }
  };
}
