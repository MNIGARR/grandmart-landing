import QRCode from 'qrcode';
import { heroDir, type FlyerBranch, type FlyerBrand, type FlyerCampaign } from '@/data/flyer';
import { fileUrl } from './files';
import { dateRange, discount, money, prettyName } from './format';

/* Kanvasda çəkilən şəkillər: QR kartları (yüklə), endirim flayerinin A4 səhifələri (PDF üçün) */

/** next/font şriftin adını dəyişir ("__Manrope_…") – kanvas üçün səhifədəki real şrift siyahısı götürülür */
const fontFamily = () => getComputedStyle(document.body).fontFamily || 'Manrope, system-ui, sans-serif';

export const qrDataUrl = (text: string, dark = '#111111', width = 512) =>
  QRCode.toDataURL(text, { width, margin: 1, errorCorrectionLevel: 'M', color: { dark, light: '#ffffff' } });

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Şəkli qutuya sığışdırıb ortada çəkir (object-fit: contain) */
function drawContain(ctx: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, w: number, h: number) {
  const k = Math.min(w / img.width, h / img.height);
  const iw = img.width * k;
  const ih = img.height * k;
  ctx.drawImage(img, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih);
}

export interface QrCardOptions {
  qr: string;
  logo?: string;
  title: string;
  subtitle?: string;
  code?: string;
  color: string;
  lines?: string[];
  footer?: string;
}

/** Rəngli başlıq + QR + kod + siyahı – "Şəkil kimi yüklə" üçün PNG */
export async function qrCard(o: QrCardOptions): Promise<string> {
  await document.fonts?.ready;
  const font = fontFamily();
  const W = 900;
  const lines = o.lines ?? [];
  const H = 1180 + lines.length * 38 + (lines.length ? 40 : 0);
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = o.color;
  ctx.fillRect(0, 0, W, 190);
  const logo = o.logo ? await loadImage(o.logo) : null;
  if (logo) {
    ctx.fillStyle = '#fff';
    roundRect(ctx, 50, 40, 110, 110, 28);
    ctx.fill();
    ctx.drawImage(logo, 58, 48, 94, 94);
  }
  const tx = logo ? 190 : 50;
  ctx.fillStyle = '#fff';
  ctx.font = `800 46px ${font}`;
  ctx.fillText(o.title, tx, 100);
  if (o.subtitle) {
    ctx.font = `600 28px ${font}`;
    ctx.globalAlpha = 0.9;
    ctx.fillText(o.subtitle, tx, 145);
    ctx.globalAlpha = 1;
  }
  const qr = await loadImage(o.qr);
  if (qr) ctx.drawImage(qr, 150, 250, 600, 600);
  ctx.textAlign = 'center';
  if (o.code) {
    ctx.fillStyle = '#111';
    ctx.font = `800 44px ${font}`;
    ctx.fillText(o.code, W / 2, 920);
  }
  let y = 980;
  if (lines.length) {
    ctx.textAlign = 'left';
    ctx.font = `500 26px ${font}`;
    ctx.fillStyle = '#333';
    for (const l of lines) { ctx.fillText(l, 70, y); y += 38; }
    y += 20;
    ctx.textAlign = 'center';
  }
  if (o.footer) {
    ctx.fillStyle = '#666';
    ctx.font = `500 26px ${font}`;
    ctx.fillText(o.footer, W / 2, Math.max(y + 40, H - 80));
  }
  return c.toDataURL('image/png');
}

/** data: və ya blob: ünvanını fayl kimi yükləyir */
export function downloadUrl(url: string, filename: string) {
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
}

function wrap(ctx: CanvasRenderingContext2D, text: string, width: number, maxLines: number): string[] {
  const out: string[] = [];
  let line = '';
  for (const w of text.split(' ')) {
    const next = line ? `${line} ${w}` : w;
    if (ctx.measureText(next).width > width && line) { out.push(line); line = w; } else line = next;
  }
  if (line) out.push(line);
  if (out.length > maxLines) {
    out.length = maxLines;
    out[maxLines - 1] = `${out[maxLines - 1].replace(/\s*\S*$/, '')}…`;
  }
  return out;
}

const PAGE_W = 1240;
const PAGE_H = 1754;
const PER_PAGE = 12;

/** Endirim flayerinin A4 səhifələri: brend başlığı, 3 sütunlu məhsul şəbəkəsi, QR-lı alt hissə */
export async function renderFlyerPages(brand: FlyerBrand, branch: FlyerBranch, campaign: FlyerCampaign, qrText: string, scale = 1.6): Promise<HTMLCanvasElement[]> {
  await document.fonts?.ready;
  const font = fontFamily();
  const t = brand.theme;
  const items = [...campaign.products].sort((a, b) => discount(b) - discount(a));
  const top = items.reduce((m, p) => Math.max(m, discount(p)), 0);
  const [logo, hero, qr] = await Promise.all([
    loadImage(brand.logo),
    loadImage(`${heroDir(brand)}full.webp`),
    qrDataUrl(qrText, '#101828', 600).then(loadImage)
  ]);
  const photos = await Promise.all(items.map(async (p) => {
    const src = (p.imageKey ? await fileUrl(p.imageKey).catch(() => null) : null) ?? p.image;
    return src ? loadImage(src) : null;
  }));
  const pages = Math.max(1, Math.ceil(items.length / PER_PAGE));
  const out: HTMLCanvasElement[] = [];

  for (let page = 0; page < pages; page++) {
    const c = document.createElement('canvas');
    c.width = Math.round(PAGE_W * scale);
    c.height = Math.round(PAGE_H * scale);
    const ctx = c.getContext('2d')!;
    ctx.scale(scale, scale);
    ctx.imageSmoothingQuality = 'high';
    ctx.fillStyle = t.soft;
    ctx.fillRect(0, 0, PAGE_W, PAGE_H);

    // başlıq: brend rəngi, bulanıq dairələr, loqo, ad, filial, tarix, kampaniya adı, maskot
    const HEAD = 400;
    ctx.fillStyle = t.primary;
    ctx.fillRect(0, 0, PAGE_W, HEAD);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, PAGE_W, HEAD);
    ctx.clip();
    ctx.globalAlpha = 0.16;
    t.deco.forEach((col, i) => {
      ctx.fillStyle = col.toLowerCase() === t.primary.toLowerCase() ? '#ffffff' : col;
      ctx.beginPath();
      ctx.arc(PAGE_W - 120 - i * 160, 60 + (i % 2) * 260, 220 - i * 25, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
    ctx.fillStyle = '#ffffff';
    roundRect(ctx, 60, 56, 112, 112, 28);
    ctx.fill();
    if (logo) drawContain(ctx, logo, 70, 66, 92, 92);
    ctx.fillStyle = t.primaryInk;
    ctx.font = `800 38px ${font}`;
    ctx.fillText(brand.name, 196, 104);
    ctx.globalAlpha = 0.85;
    ctx.font = `600 26px ${font}`;
    ctx.fillText(`${branch.name} filialı · ${dateRange(campaign.startDate, campaign.endDate)}`, 196, 146);
    ctx.globalAlpha = 1;
    ctx.font = `800 84px ${font}`;
    const [first, ...rest] = campaign.title.split(' ');
    ctx.fillText(first, 60, 268);
    if (rest.length) ctx.fillText(rest.join(' '), 110, 352);
    if (hero) drawContain(ctx, hero, PAGE_W - 470, 30, 420, 350);
    if (page === 0) {
      const y = HEAD - 34;
      ctx.fillStyle = '#ffffff';
      roundRect(ctx, 60, y, 360, 68, 34);
      ctx.fill();
      ctx.fillStyle = t.accent;
      roundRect(ctx, 68, y + 8, 130, 52, 26);
      ctx.fill();
      ctx.fillStyle = t.accentInk;
      ctx.font = `800 32px ${font}`;
      ctx.textAlign = 'center';
      ctx.fillText(`-${top}%`, 133, y + 45);
      ctx.textAlign = 'left';
      ctx.fillStyle = '#101828';
      ctx.font = `700 28px ${font}`;
      ctx.fillText('-dək endirim', 214, y + 44);
    }

    // məhsul kartları
    const FOOT = 230;
    const PAD = 56;
    const GAP = 24;
    const COLS = 3;
    const gridTop = HEAD + 70;
    const list = items.slice(page * PER_PAGE, page * PER_PAGE + PER_PAGE);
    const rows = Math.max(1, Math.ceil(list.length / COLS));
    const cw = (PAGE_W - PAD * 2 - GAP * (COLS - 1)) / COLS;
    const ch = Math.min(300, (PAGE_H - FOOT - gridTop - 30 - GAP * (rows - 1)) / rows);
    list.forEach((p, i) => {
      const x = PAD + (i % COLS) * (cw + GAP);
      const y = gridTop + Math.floor(i / COLS) * (ch + GAP);
      ctx.fillStyle = '#ffffff';
      roundRect(ctx, x, y, cw, ch, 24);
      ctx.fill();
      const ph = Math.min(ch - 24, cw * 0.44);
      const photo = photos[page * PER_PAGE + i];
      if (photo) drawContain(ctx, photo, x + 12, y + (ch - ph) / 2, ph, ph);
      const tx = x + 12 + ph + 14;
      const tw = cw - (tx - x) - 14;
      ctx.fillStyle = t.accent;
      roundRect(ctx, tx, y + 18, 84, 36, 12);
      ctx.fill();
      ctx.fillStyle = t.accentInk;
      ctx.font = `800 21px ${font}`;
      ctx.textAlign = 'center';
      ctx.fillText(`-${discount(p)}%`, tx + 42, y + 43);
      ctx.textAlign = 'left';
      ctx.fillStyle = '#101828';
      ctx.font = `700 19px ${font}`;
      wrap(ctx, prettyName(p.name), tw, 3).forEach((l, k) => ctx.fillText(l, tx, y + 82 + k * 24));
      const old = money(p.oldPrice);
      ctx.fillStyle = '#98a2b3';
      ctx.font = `600 18px ${font}`;
      ctx.fillText(old, tx, y + ch - 58);
      ctx.fillRect(tx, y + ch - 64, ctx.measureText(old).width, 2);
      ctx.fillStyle = t.dark;
      ctx.font = `800 34px ${font}`;
      ctx.fillText(money(p.newPrice), tx, y + ch - 22);
    });

    // alt hissə: çağırış, ünvan, QR
    const fy = PAGE_H - FOOT;
    ctx.fillStyle = t.dark;
    ctx.fillRect(0, fy, PAGE_W, FOOT);
    ctx.fillStyle = '#ffffff';
    roundRect(ctx, PAGE_W - PAD - 170, fy + 30, 170, 170, 18);
    ctx.fill();
    if (qr) ctx.drawImage(qr, PAGE_W - PAD - 160, fy + 40, 150, 150);
    ctx.fillStyle = '#ffffff';
    ctx.font = `800 40px ${font}`;
    ctx.fillText('Bütün endirimlər telefonda', PAD, fy + 82);
    ctx.globalAlpha = 0.8;
    ctx.font = `600 25px ${font}`;
    ctx.fillText('QR kodu skan et · səbətə at · kassada oxut', PAD, fy + 128);
    ctx.fillText(`${brand.name} ${branch.name} · ${branch.address}, ${branch.city}`, PAD, fy + 170);
    if (pages > 1) ctx.fillText(`${page + 1} / ${pages}`, PAD, fy + 208);
    ctx.globalAlpha = 1;
    out.push(c);
  }
  return out;
}
