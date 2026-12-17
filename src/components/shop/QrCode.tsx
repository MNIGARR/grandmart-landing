import QRCode from 'qrcode';

/** QR kodu SVG kimi çəkir (kitabxana yalnız xanaların matrisini verir; HTML/şəkil yaradılmır). Mətn çox uzundursa `error` yazısı göstərilir. */
export function QrCode({ value, label, error }: { value: string; label: string; error: string }) {
  let modules: { size: number; data: ArrayLike<number> };
  try {
    modules = QRCode.create(value, { errorCorrectionLevel: 'M' }).modules;
  } catch {
    return <p className="field__error" role="alert">{error}</p>;
  }
  const { size, data } = modules;
  const quiet = 2;
  let path = '';
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (data[y * size + x]) path += `M${x + quiet} ${y + quiet}h1v1h-1z`;
    }
  }
  const total = size + quiet * 2;
  return (
    <svg className="qr" viewBox={`0 0 ${total} ${total}`} role="img" aria-label={label} shapeRendering="crispEdges">
      <rect width={total} height={total} fill="#fff" />
      <path d={path} fill="#000" />
    </svg>
  );
}
