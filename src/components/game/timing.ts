export function monitor() {
  const samples = new Float32Array(7200);
  const work = new Float32Array(samples.length);
  let windowStart = 0,
    windowCount = 0,
    windowMs = 0,
    lowest = Infinity;
  let size = 0,
    cur = 0,
    stalls = 0,
    peak = 0,
    badAt = '',
    stage = 'Giriş',
    calls = 0,
    tris = 0;
  return {
    mark(label: string) {
      stage = label;
    },
    add(dt: number, c: number, t: number, cpuMs = 0) {
      if (dt <= 0) return;
      // Count frames in a sliding second, including the fraction of the
      // oldest interval that belongs to this second. Never clamp real stalls.
      if (windowCount === samples.length) {
        windowMs -= samples[windowStart];
        windowStart = (windowStart + 1) % samples.length;
        windowCount--;
      }
      samples[cur] = dt;
      windowCount++;
      windowMs += samples[cur];
      while (windowCount > 1 && windowMs - samples[windowStart] >= 1000) {
        windowMs -= samples[windowStart];
        windowStart = (windowStart + 1) % samples.length;
        windowCount--;
      }
      if (windowMs >= 999.999) {
        lowest = Math.min(lowest, windowCount - Math.max(0, windowMs - 1000) / samples[windowStart]);
      }
      work[cur] = cpuMs;
      cur = (cur + 1) % samples.length;
      size = Math.min(samples.length, size + 1);
      if (dt > 50) stalls++;
      if (dt > peak) {
        peak = dt;
        badAt = stage;
      }
      calls = c;
      tris = t;
    },
    reset() {
      size = cur = stalls = peak = 0;
      windowStart = windowCount = windowMs = 0;
      lowest = Infinity;
      badAt = '';
    },
    report() {
      const times = samples.slice(0, size).sort();
      const cpu = work.slice(0, size).sort();
      const p = (n: number) => Math.round((times[Math.max(0, Math.ceil(size * n) - 1)] ?? 0) * 10) / 10;
      return {
        frames: size,
        lowest: Number.isFinite(lowest) ? Math.round(lowest * 10) / 10 : null,
        fps: Math.round((1000 * size) / (times.reduce((s, t) => s + t, 0) || 1)),
        p95: p(0.95),
        cpu95: Math.round((cpu[Math.ceil(size * 0.95) - 1] ?? 0) * 10) / 10,
        p99: p(0.99),
        peak: Math.round(peak),
        badAt,
        stalls,
        calls,
        tris,
      };
    },
  };
}

// Keep short bursts (asset upload, window resize) out of the feedback loop.
// Use the raw intervals in monitor() so that stalls are still reported in full.
export function frameBudget() {
  let samples = 0,
    elapsed = 0,
    late = 0,
    headroom = 0;
  let level = 0;
  const ratios = [1, 0.87, 0.74, 0.62];
  function clear() {
    samples = elapsed = late = headroom = 0;
  }
  return {
    reset() {
      clear();
      level = 0;
    },
    sample(ms: number, allowIncrease: boolean, fast = false) {
      samples++;
      elapsed += Math.min(ms, 64);
      const target = fast ? 17.8 : 20;
      if (ms > target) late++;
      if (elapsed < 750 || samples < 12) return;
      const avg = elapsed / samples;
      const struggling = avg > target && late >= samples * 0.28;
      headroom = avg < (fast ? 14 : 17.5) && late <= samples * 0.06 ? headroom + 1 : 0;
      samples = elapsed = late = 0;
      if (struggling && level < ratios.length - 1) {
        level = Math.min(ratios.length - 1, level + (avg > 34 ? 2 : 1));
      } else if (allowIncrease && headroom >= 12 && level > 0) {
        level--;
        headroom = 0;
      } else return;
      return ratios[level];
    },
  };
}
