/**
 * Rəqəmsal jurnalın PDF flayerini "yüklə" düyməsi ilə endirmək üçün.
 * Bəzi mobil brauzerlər (iOS Safari, Instagram/Facebook daxili brauzeri) blob: linkini fayl kimi saxlamır,
 * ona görə brauzerdə yaradılmış PDF bura göndərilir və real "attachment" cavabı kimi geri qaytarılır.
 * Yalnız PDF qəbul olunur və heç nə saxlanmır.
 */

const MAX_BYTES = 6 * 1024 * 1024;

export async function POST(request: Request) {
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return new Response('Bad request', { status: 400 });
  }
  const data = form.get('data');
  const rawName = form.get('name');
  if (typeof data !== 'string' || data.length > (MAX_BYTES * 4) / 3 + 4) return new Response('Bad request', { status: 400 });

  const bytes = Buffer.from(data, 'base64');
  // yalnız PDF faylı ("%PDF-" ilə başlayır)
  if (bytes.length < 5 || bytes.subarray(0, 5).toString('latin1') !== '%PDF-') return new Response('Unsupported', { status: 415 });

  const base = (typeof rawName === 'string' ? rawName : '').replace(/\.pdf$/i, '').replace(/[^A-Za-z0-9._-]+/g, '-').slice(0, 120) || 'flayer';
  return new Response(new Uint8Array(bytes), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${base}.pdf"`,
      'Content-Length': String(bytes.length),
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'no-store'
    }
  });
}
