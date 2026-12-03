#!/usr/bin/env node
/**
 * Loqonu animasiya qatlarına bölən alət (asılılıqsız, yalnız Node.js).
 *
 *   node tools/split-logo.mjs
 *   node tools/split-logo.mjs --src=assets/grandmart-logo.png --out=assets/logo-layers
 *
 * Nə edir:
 *  1. PNG-ni oxuyur (8/16 bit, RGB/RGBA/palitra/boz, interlace-siz).
 *  2. Fonu (şəffaf və ya ağ/düz rəng) ayırır, fon rəngini "geri qarışdırır" (color-to-alpha),
 *     beləcə qatlar istənilən fonda (tünd tema daxil) təmiz görünür.
 *  3. Boş sətir zolağına görə çiçəyi (yuxarı) və yazını (aşağı) ayırır.
 *  4. Çiçək piksellərini hue üzrə 4 klasterə bölür: yaşıl, narıncı, çəhrayı, firuzəyi.
 *  5. Kiçik "qırıntı" komponentləri silir və onları qonşu ləçəyə qaytarır –
 *     qatlarda yazıdan və ya qonşu ləçəkdən qalıq piksel qalmır, birləşmədə isə dəlik olmur.
 *  6. 4 ləçəyin birləşdiyi nöqtəni (transform-origin) hesablayır.
 *  7. Qatları eyni ölçüdə (kəsilmiş) şəffaf PNG kimi və logo-data.js manifestini yazır.
 *
 * Əlavə parametrlər:
 *   --split-y=123          çiçək/yazı sərhədini əl ilə ver (piksel, orijinal şəkildə)
 *   --origin=50,88         transform-origin-i faizlə əl ilə ver
 *   --global=GM_LOGO       manifestdəki qlobal dəyişən adı (multi-tenant üçün)
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const args = Object.fromEntries(process.argv.slice(2).map(a => {
  const m = a.match(/^--([^=]+)=?(.*)$/);
  return m ? [m[1], m[2] === '' ? true : m[2]] : [a, true];
}));
const SRC = args.src || 'assets/grandmart-logo.png';
const OUT = args.out || 'assets/logo-layers';
const GLOBAL = args.global || 'GM_LOGO';
const PETALS = [
  { name: 'green', hue: 120 },
  { name: 'orange', hue: 30 },
  { name: 'pink', hue: 330 },
  { name: 'turquoise', hue: 180 },
];

/* ---------------- PNG oxuma / yazma ---------------- */
const CRC_TABLE = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

export function decodePNG(buf) {
  const SIG = [137, 80, 78, 71, 13, 10, 26, 10];
  SIG.forEach((b, i) => { if (buf[i] !== b) throw new Error('PNG faylı deyil: ' + SRC); });
  let pos = 8, width, height, bitDepth, colorType, interlace, palette = null, trns = null;
  const idat = [];
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos);
    const type = buf.toString('ascii', pos + 4, pos + 8);
    const data = buf.subarray(pos + 8, pos + 8 + len);
    if (type === 'IHDR') {
      width = data.readUInt32BE(0); height = data.readUInt32BE(4);
      bitDepth = data[8]; colorType = data[9]; interlace = data[12];
    } else if (type === 'PLTE') palette = data;
    else if (type === 'tRNS') trns = data;
    else if (type === 'IDAT') idat.push(data);
    else if (type === 'IEND') break;
    pos += 12 + len;
  }
  if (interlace) throw new Error('Interlace edilmiş PNG dəstəklənmir – faylı adi PNG kimi yenidən saxlayın.');
  const channels = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[colorType];
  if (!channels) throw new Error('Naməlum PNG rəng tipi: ' + colorType);
  const bitsPP = channels * bitDepth;
  const bpp = Math.max(1, bitsPP >> 3);
  const stride = Math.ceil((width * bitsPP) / 8);
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const px = Buffer.alloc(stride * height);
  let prev = Buffer.alloc(stride);
  for (let y = 0; y < height; y++) {
    const f = raw[y * (stride + 1)];
    const line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    const cur = px.subarray(y * stride, (y + 1) * stride);
    for (let i = 0; i < stride; i++) {
      const a = i >= bpp ? cur[i - bpp] : 0, b = prev[i], c = i >= bpp ? prev[i - bpp] : 0;
      let v = line[i];
      if (f === 1) v += a;
      else if (f === 2) v += b;
      else if (f === 3) v += (a + b) >> 1;
      else if (f === 4) {
        const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
        v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      }
      cur[i] = v & 0xff;
    }
    prev = cur;
  }
  const out = new Uint8ClampedArray(width * height * 4);
  const sample = (y, idx) => {
    // idx – nümunə indeksi sətirdə
    if (bitDepth === 8) return px[y * stride + idx];
    if (bitDepth === 16) return px[y * stride + idx * 2];
    const perByte = 8 / bitDepth, byte = px[y * stride + Math.floor(idx / perByte)];
    const shift = 8 - bitDepth * ((idx % perByte) + 1);
    const v = (byte >> shift) & ((1 << bitDepth) - 1);
    return colorType === 3 ? v : Math.round((v * 255) / ((1 << bitDepth) - 1));
  };
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const o = (y * width + x) * 4, s = x * channels;
      let r, g, b, a = 255;
      if (colorType === 0) { r = g = b = sample(y, s); if (trns && bitDepth <= 8 && r === trns[1]) a = 0; }
      else if (colorType === 2) { r = sample(y, s); g = sample(y, s + 1); b = sample(y, s + 2); }
      else if (colorType === 3) {
        const i = sample(y, x);
        r = palette[i * 3]; g = palette[i * 3 + 1]; b = palette[i * 3 + 2];
        a = trns && i < trns.length ? trns[i] : 255;
      } else if (colorType === 4) { r = g = b = sample(y, s); a = sample(y, s + 1); }
      else { r = sample(y, s); g = sample(y, s + 1); b = sample(y, s + 2); a = sample(y, s + 3); }
      out[o] = r; out[o + 1] = g; out[o + 2] = b; out[o + 3] = a;
    }
  }
  return { width, height, data: out };
}

export function encodePNG({ width, height, data }) {
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0;
    Buffer.from(data.buffer, data.byteOffset + y * stride, stride).copy(raw, y * (stride + 1) + 1);
  }
  const chunk = (type, body) => {
    const len = Buffer.alloc(4); len.writeUInt32BE(body.length);
    const tb = Buffer.concat([Buffer.from(type, 'ascii'), body]);
    const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(tb));
    return Buffer.concat([len, tb, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0); ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

/* ---------------- köməkçilər ---------------- */
function rgbToHsv(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  let h = 0;
  if (d) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60; if (h < 0) h += 360;
  }
  return [h, max ? d / max : 0, max];
}
const hueDist = (a, b) => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; };

function components(mask, w, h) {
  // 8-qonşuluq komponentləri; label massivi və ölçüləri qaytarır
  const lab = new Int32Array(w * h).fill(-1), sizes = [];
  const stack = new Int32Array(w * h);
  for (let i = 0; i < w * h; i++) {
    if (!mask[i] || lab[i] >= 0) continue;
    const id = sizes.length; let sp = 0, n = 0;
    stack[sp++] = i; lab[i] = id;
    while (sp) {
      const p = stack[--sp]; n++;
      const x = p % w, y = (p / w) | 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const q = ny * w + nx;
        if (mask[q] && lab[q] < 0) { lab[q] = id; stack[sp++] = q; }
      }
    }
    sizes.push(n);
  }
  return { lab, sizes };
}

/* ---------------- əsas iş ---------------- */
function main() {
  if (!fs.existsSync(SRC)) {
    console.error(`Loqo tapılmadı: ${SRC}\nRəsmi loqonu bu ünvana qoyun və skripti yenidən işlədin.`);
    process.exit(1);
  }
  const img = decodePNG(fs.readFileSync(SRC));
  const { width: W, height: H, data } = img;
  const N = W * H;

  // 1) Fon: künclər şəffafdırsa – şəffaf fon, deyilsə – künclərin orta rəngi
  const corners = [0, W - 1, (H - 1) * W, H * W - 1].map(i => [data[i * 4], data[i * 4 + 1], data[i * 4 + 2], data[i * 4 + 3]]);
  const transparentBg = corners.every(c => c[3] < 16);
  const bg = transparentBg ? null : [0, 1, 2].map(k => Math.round(corners.reduce((s, c) => s + c[k], 0) / 4));

  // 2) Hər piksel üçün "mürəkkəb" rəngi və alfa (fon geri qarışdırılır)
  const R = new Float32Array(N), G = new Float32Array(N), B = new Float32Array(N), A = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const r = data[i * 4], g = data[i * 4 + 1], b = data[i * 4 + 2], a0 = data[i * 4 + 3] / 255;
    if (transparentBg) { R[i] = r; G[i] = g; B[i] = b; A[i] = a0; continue; }
    const c = [r, g, b];
    let a = 0;
    for (let k = 0; k < 3; k++) {
      const d = c[k] - bg[k];
      const span = d < 0 ? bg[k] : 255 - bg[k];
      if (span > 0) a = Math.max(a, Math.abs(d) / span);
    }
    a = Math.min(1, a) * a0;
    if (a > 0.002) {
      R[i] = Math.max(0, Math.min(255, bg[0] + (r - bg[0]) / a));
      G[i] = Math.max(0, Math.min(255, bg[1] + (g - bg[1]) / a));
      B[i] = Math.max(0, Math.min(255, bg[2] + (b - bg[2]) / a));
    }
    A[i] = a < 0.02 ? 0 : a;
  }
  const fg = new Uint8Array(N);
  for (let i = 0; i < N; i++) fg[i] = A[i] > 0.12 ? 1 : 0;
  // Səs-küy / sıxılma qırıntıları: kiçik komponentləri at
  { const { lab, sizes } = components(fg, W, H); const min = Math.max(40, N * 0.0003);
    for (let i = 0; i < N; i++) if (fg[i] && sizes[lab[i]] < min) { fg[i] = 0; A[i] = 0; } }

  // 3) Çiçək / yazı sərhədi – ən böyük boş sətir zolağı
  const rowHas = new Uint8Array(H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (fg[y * W + x]) { rowHas[y] = 1; break; }
  const first = rowHas.indexOf(1), last = rowHas.lastIndexOf(1);
  if (first < 0) throw new Error('Şəkildə görünən piksel tapılmadı.');
  let splitY = args['split-y'] ? Number(args['split-y']) : -1;
  if (splitY < 0) {
    let best = 0;
    for (let y = first; y <= last; y++) {
      if (rowHas[y]) continue;
      let e = y; while (e <= last && !rowHas[e]) e++;
      if (e - y > best) { best = e - y; splitY = Math.round((y + e) / 2); }
      y = e;
    }
    if (splitY < 0) throw new Error('Çiçək ilə yazı arasında boş zolaq tapılmadı. --split-y=<piksel> ilə sərhədi əl ilə verin.');
  }

  // 4) Çiçək pikselləri hue üzrə klasterləşdirilir (k-means, dairəvi hue)
  const hue = new Float32Array(N), sat = new Float32Array(N);
  for (let i = 0; i < N; i++) { const [h, s] = rgbToHsv(R[i], G[i], B[i]); hue[i] = h; sat[i] = s; }
  const flower = [];
  for (let y = 0; y < splitY; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (fg[i]) flower.push(i); }
  const centers = PETALS.map(p => p.hue);
  for (let it = 0; it < 15; it++) {
    const sx = [0, 0, 0, 0], sy = [0, 0, 0, 0];
    for (const i of flower) {
      if (sat[i] < 0.25) continue;
      let k = 0, bd = 999;
      centers.forEach((c, j) => { const d = hueDist(hue[i], c); if (d < bd) { bd = d; k = j; } });
      const w = A[i] * sat[i], rad = (hue[i] * Math.PI) / 180;
      sx[k] += Math.cos(rad) * w; sy[k] += Math.sin(rad) * w;
    }
    centers.forEach((c, j) => {
      if (sx[j] || sy[j]) { let h = (Math.atan2(sy[j], sx[j]) * 180) / Math.PI; if (h < 0) h += 360; centers[j] = h; }
    });
  }
  const label = new Int8Array(N).fill(-1); // -1: fon/yazı, 0..3: ləçək, 9: hələ təyin olunmayıb
  for (const i of flower) {
    if (sat[i] < 0.15) { label[i] = 9; continue; }
    let k = 0, bd = 999;
    centers.forEach((c, j) => { const d = hueDist(hue[i], c); if (d < bd) { bd = d; k = j; } });
    label[i] = k;
  }

  // 5) Qırıntıların təmizlənməsi: hər ləçəkdə kiçik komponentlər "təyin olunmamış" olur
  for (let k = 0; k < 4; k++) {
    const mask = new Uint8Array(N);
    for (const i of flower) if (label[i] === k) mask[i] = 1;
    const { lab, sizes } = components(mask, W, H);
    if (!sizes.length) continue;
    const total = sizes.reduce((s, n) => s + n, 0);
    const minSize = Math.max(24, total * 0.03);
    for (const i of flower) if (label[i] === k && sizes[lab[i]] < minSize) label[i] = 9;
  }
  // Təyin olunmamış pikselləri qonşuların əksəriyyətinə görə ləçəyə qaytar
  for (let pass = 0; pass < 200; pass++) {
    let changed = 0, left = 0;
    const next = label.slice();
    for (const i of flower) {
      if (label[i] !== 9) continue;
      const x = i % W, y = (i / W) | 0, votes = [0, 0, 0, 0];
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= splitY) continue;
        const l = label[ny * W + nx];
        if (l >= 0 && l < 4) votes[l]++;
      }
      const m = Math.max(...votes);
      if (m > 0) { next[i] = votes.indexOf(m); changed++; } else left++;
    }
    label.set(next);
    if (!changed || !left) break;
  }

  // Klaster → ad (yaşıl, narıncı, çəhrayı, firuzəyi)
  const used = new Set(), mapping = new Array(4);
  PETALS.forEach((p, pi) => {
    let bk = -1, bd = 999;
    centers.forEach((c, k) => { if (!used.has(k) && hueDist(c, p.hue) < bd) { bd = hueDist(c, p.hue); bk = k; } });
    used.add(bk); mapping[pi] = bk;
  });

  // 6) Kəsmə qutusu
  let x0 = W, y0 = H, x1 = 0, y1 = 0;
  for (let i = 0; i < N; i++) if (fg[i]) { const x = i % W, y = (i / W) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const pad = 2;
  x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad); x1 = Math.min(W - 1, x1 + pad); y1 = Math.min(H - 1, y1 + pad);
  const CW = x1 - x0 + 1, CH = y1 - y0 + 1;

  const layerImage = pick => {
    const out = new Uint8ClampedArray(CW * CH * 4);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const i = y * W + x;
      if (!pick(i, y)) continue;
      const o = ((y - y0) * CW + (x - x0)) * 4;
      out[o] = R[i]; out[o + 1] = G[i]; out[o + 2] = B[i]; out[o + 3] = Math.round(A[i] * 255);
    }
    return { width: CW, height: CH, data: out };
  };

  // 7) Transform-origin: bütün ləçəklərə ən yaxın (bərabərlikdə ən aşağı) nöqtə
  let origin;
  if (args.origin) {
    const [ox, oy] = String(args.origin).split(',').map(Number);
    origin = { x: ox, y: oy };
  } else {
    const step = Math.max(1, Math.floor(Math.max(W, splitY) / 220));
    const gw = Math.ceil(W / step), gh = Math.ceil(splitY / step);
    const dists = mapping.map(k => {
      const d = new Int32Array(gw * gh).fill(1e9), q = [];
      for (const i of flower) if (label[i] === k) {
        const g = ((((i / W) | 0) / step) | 0) * gw + (((i % W) / step) | 0);
        if (d[g]) { d[g] = 0; q.push(g); }
      }
      for (let h = 0; h < q.length; h++) {
        const g = q[h], gx = g % gw, gy = (g / gw) | 0;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const nx = gx + dx, ny = gy + dy;
          if (nx < 0 || ny < 0 || nx >= gw || ny >= gh) continue;
          const n = ny * gw + nx;
          if (d[n] > d[g] + 1) { d[n] = d[g] + 1; q.push(n); }
        }
      }
      return d;
    });
    let best = 1e9, bx = 0, by = 0;
    for (let gy = 0; gy < gh; gy++) for (let gx = 0; gx < gw; gx++) {
      const g = gy * gw + gx, s = Math.max(...dists.map(d => d[g]));
      if (s < best || (s === best && gy >= by)) { best = s; bx = gx; by = gy; }
    }
    const px = bx * step + step / 2, py = by * step + step / 2;
    origin = { x: +(((px - x0) / CW) * 100).toFixed(2), y: +(((py - y0) / CH) * 100).toFixed(2) };
  }

  // 8) Yazma
  fs.mkdirSync(OUT, { recursive: true });
  const rel = f => path.posix.join(OUT.split(path.sep).join('/'), f);
  const layers = [];
  const stats = [];
  PETALS.forEach((p, pi) => {
    const k = mapping[pi];
    let count = 0;
    const im = layerImage((i, y) => { const ok = y < splitY && label[i] === k; if (ok) count++; return ok; });
    const file = `petal-${p.name}.png`;
    fs.writeFileSync(path.join(OUT, file), encodePNG(im));
    layers.push({ name: p.name, src: rel(file) });
    stats.push(`${p.name.padEnd(10)} hue≈${centers[k].toFixed(0).padStart(3)}°  piksel: ${count}`);
  });
  const textImg = layerImage((i, y) => y >= splitY && fg[i]);
  fs.writeFileSync(path.join(OUT, 'wordmark.png'), encodePNG(textImg));

  // Yoxlama üçün önizləmə: hər qat ayrıca, yan-yana, damalı fonda
  const cells = [...PETALS.map((p, pi) => layerImage((i, y) => y < splitY && label[i] === mapping[pi])), textImg];
  const PW = CW * cells.length + 10 * (cells.length - 1);
  const prev = new Uint8ClampedArray(PW * CH * 4);
  for (let y = 0; y < CH; y++) for (let x = 0; x < PW; x++) {
    const o = (y * PW + x) * 4, chk = ((x >> 3) + (y >> 3)) & 1 ? 235 : 205;
    prev[o] = prev[o + 1] = prev[o + 2] = chk; prev[o + 3] = 255;
  }
  cells.forEach((c, ci) => {
    for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) {
      const s = (y * CW + x) * 4, o = (y * PW + ci * (CW + 10) + x) * 4, a = c.data[s + 3] / 255;
      for (let k = 0; k < 3; k++) prev[o + k] = prev[o + k] * (1 - a) + c.data[s + k] * a;
    }
  });
  fs.writeFileSync(path.join(OUT, '_preview.png'), encodePNG({ width: PW, height: CH, data: prev }));

  const manifest = {
    source: SRC.split(path.sep).join('/'),
    width: CW, height: CH,
    origin,
    layers,
    wordmark: { src: rel('wordmark.png') },
  };
  fs.writeFileSync(path.join(OUT, 'logo-data.js'),
    `/* Avtomatik yaradılıb: node tools/split-logo.mjs – əl ilə dəyişməyin. */\nwindow.${GLOBAL} = ${JSON.stringify(manifest, null, 2)};\n`);

  console.log(`Mənbə: ${SRC} (${W}×${H}, fon: ${transparentBg ? 'şəffaf' : 'rgb(' + bg.join(',') + ')'})`);
  console.log(`Çiçək/yazı sərhədi: y=${splitY}px, kəsilmiş ölçü: ${CW}×${CH}`);
  stats.forEach(s => console.log('  ' + s));
  console.log(`transform-origin: ${origin.x}% ${origin.y}%`);
  console.log(`Yazıldı: ${OUT}/ (petal-*.png, wordmark.png, logo-data.js, _preview.png)`);
}

if (import.meta.url === `file://${process.argv[1].replace(/\\/g, '/')}` || process.argv[1]?.endsWith('split-logo.mjs')) {
  try { main(); } catch (e) { console.error('Xəta: ' + e.message); process.exit(1); }
}
