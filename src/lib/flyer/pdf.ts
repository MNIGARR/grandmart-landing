/*
 * Kanvas səhifələrindən A4 PDF: hər səhifə bir JPEG şəkildir (PDF-in DCTDecode filtri JPEG-i olduğu kimi qəbul edir).
 * Bunun üçün ayrıca PDF kitabxanası lazım deyil – fayl quruluşu sadədir: obyektlər, xref cədvəli, trailer.
 */

const A4_W = 595.28;
const A4_H = 841.89;
const enc = new TextEncoder();

function jpegBytes(c: HTMLCanvasElement, quality = 0.88): Promise<Uint8Array<ArrayBuffer>> {
  return new Promise((resolve, reject) =>
    c.toBlob((b) => (b ? b.arrayBuffer().then((a) => resolve(new Uint8Array(a)), reject) : reject(new Error('toBlob'))), 'image/jpeg', quality)
  );
}

/** PDF mətn sətri UTF-16BE hex kimi – Azərbaycan hərfləri olduğu kimi qalır */
function pdfText(s: string): string {
  let hex = 'FEFF';
  for (const ch of s) {
    const cp = ch.codePointAt(0)!;
    const units = cp > 0xffff ? [0xd800 + ((cp - 0x10000) >> 10), 0xdc00 + ((cp - 0x10000) & 0x3ff)] : [cp];
    for (const u of units) hex += u.toString(16).padStart(4, '0').toUpperCase();
  }
  return `<${hex}>`;
}

export async function canvasesToPdf(pages: HTMLCanvasElement[], title: string): Promise<Blob> {
  const images = await Promise.all(pages.map((p) => jpegBytes(p)));
  const chunks: Uint8Array<ArrayBuffer>[] = [];
  const offsets: number[] = [];
  let pos = 0;
  const put = (d: string | Uint8Array<ArrayBuffer>) => {
    const b = typeof d === 'string' ? enc.encode(d) : d;
    chunks.push(b);
    pos += b.length;
  };
  const obj = (n: number, body: string, stream?: Uint8Array<ArrayBuffer>) => {
    offsets[n] = pos;
    put(`${n} 0 obj\n${body}\n`);
    if (stream) {
      put('stream\n');
      put(stream);
      put('\nendstream\n');
    }
    put('endobj\n');
  };

  // başlıq + ikilik fayl olduğunu bildirən şərh sətri
  put('%PDF-1.4\n');
  put(new Uint8Array([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));

  // 1 – kataloq, 2 – səhifələr, 3 – məlumat; hər səhifə üçün: səhifə, məzmun, şəkil
  const pageObj = (i: number) => 4 + i * 3;
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
  obj(2, `<< /Type /Pages /Kids [${pages.map((_, i) => `${pageObj(i)} 0 R`).join(' ')}] /Count ${pages.length} >>`);
  obj(3, `<< /Title ${pdfText(title)} /Producer (Reqemsal jurnal) >>`);
  pages.forEach((c, i) => {
    const p = pageObj(i);
    const draw = enc.encode(`q ${A4_W} 0 0 ${A4_H} 0 0 cm /Im0 Do Q`);
    obj(p, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${A4_W} ${A4_H}] /Resources << /XObject << /Im0 ${p + 2} 0 R >> >> /Contents ${p + 1} 0 R >>`);
    obj(p + 1, `<< /Length ${draw.length} >>`, draw);
    obj(p + 2, `<< /Type /XObject /Subtype /Image /Width ${c.width} /Height ${c.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${images[i].length} >>`, images[i]);
  });

  const count = 4 + pages.length * 3;
  const xref = pos;
  let table = `xref\n0 ${count}\n0000000000 65535 f \n`;
  for (let n = 1; n < count; n++) table += `${String(offsets[n]).padStart(10, '0')} 00000 n \n`;
  put(table);
  put(`trailer\n<< /Size ${count} /Root 1 0 R /Info 3 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  return new Blob(chunks, { type: 'application/pdf' });
}

const LATIN: Record<string, string> = { Ə: 'E', ə: 'e', Ö: 'O', ö: 'o', Ü: 'U', ü: 'u', Ğ: 'G', ğ: 'g', İ: 'I', ı: 'i', Ş: 'S', ş: 's', Ç: 'C', ç: 'c' };

/** "Megastore-Nerimanov-endirim-flayeri-2026-12-25.pdf" – fayl adında Azərbaycan hərfləri latına çevrilir */
export const flyerFileName = (brand: string, branch: string, start: string) =>
  `${brand}-${branch}-endirim-flayeri-${start}.pdf`.replace(/\s+/g, '-').replace(/[ƏəÖöÜüĞğİıŞşÇç]/g, (c) => LATIN[c] ?? c);
