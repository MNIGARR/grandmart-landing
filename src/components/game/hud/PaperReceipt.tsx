import { eanBits, ean13, kgText } from '../weigh';

/** Qəbzin bir sətri: eyni məhsulun ədədləri birləşir, kisə isə çəkisi ilə yazılır */
export interface ReceiptLine {
  id: string;
  name: string;
  /** ədəd (kisədə 1) */
  qty: number;
  /** vahidin qiyməti: ədədin və ya 1 kq-ın */
  unit: number;
  /** kisənin çəkisi (kq); yoxdursa ədədlə satılıb */
  kg?: number;
  sum: number;
}

export interface ReceiptData {
  no: number;
  /** "21.12.2026" */
  date: string;
  /** "14:32:05" */
  time: string;
  lane: number;
  lines: ReceiptLine[];
  total: number;
}

/** 1.3 → "1,30" (qəbzdə valyuta işarəsi yalnız yekunda olur) */
const num = (n: number) => n.toFixed(2).replace('.', ',');

/** Çekin barkodu: daxili EAN-13 ("29" + çek nömrəsi) */
function Barcode({ no }: { no: number }) {
  const code = ean13(`29${String(no).padStart(10, '0')}`);
  const bits = eanBits(code);
  return (
    <figure className="paper__barcode" aria-label={`Çekin barkodu ${code}`}>
      <svg viewBox={`0 0 ${bits.length} 30`} preserveAspectRatio="none" aria-hidden="true">
        {[...bits].map((b, i) => (b === '1' ? <rect key={i} x={i} width="1" height={i < 3 || (i >= 45 && i < 50) || i >= 92 ? 30 : 26} /> : null))}
      </svg>
      <figcaption>{code}</figcaption>
    </figure>
  );
}

/** Kassa aparatının çap etdiyi kağız qəbz (termal kağız görünüşü) */
export function PaperReceipt({ r }: { r: ReceiptData }) {
  const vat = r.total * 18 / 118;
  const pieces = r.lines.reduce((s, l) => s + (l.kg ? 1 : l.qty), 0);
  return (
    <div className="paper-slot">
      <article className="paper" aria-label="Kassa çeki">
        <header className="paper__head">
          <b>MEGASTORE</b>
          <span>supermarket</span>
          <span>Virtual mağaza · Kassa {r.lane}</span>
        </header>
        <hr />
        <p className="paper__title">SATIŞ ÇEKİ</p>
        <dl className="paper__meta">
          <div><dt>Çek №</dt><dd>{String(r.no).padStart(6, '0')}</dd></div>
          <div><dt>Tarix</dt><dd>{r.date} {r.time}</dd></div>
          <div><dt>Kassa</dt><dd>{r.lane}</dd></div>
          <div><dt>Kassir</dt><dd>Kassir {r.lane}</dd></div>
        </dl>
        <hr />
        <ol className="paper__lines">
          {r.lines.map((l) => (
            <li key={l.id}>
              <span className="paper__name">{l.name}</span>
              <span className="paper__calc">{l.kg ? `${kgText(l.kg)} x ${num(l.unit)}/kq` : `${l.qty} x ${num(l.unit)}`}</span>
              <span className="paper__sum">{num(l.sum)}</span>
            </li>
          ))}
        </ol>
        <hr />
        <dl className="paper__meta">
          <div><dt>Məhsul sayı</dt><dd>{pieces}</dd></div>
        </dl>
        <p className="paper__total"><span>CƏMİ</span><span>{num(r.total)} ₼</span></p>
        <dl className="paper__meta">
          <div><dt>o cümlədən ƏDV 18%</dt><dd>{num(vat)}</dd></div>
        </dl>
        <hr />
        <dl className="paper__meta">
          <div><dt>Ödəniş: bank kartı</dt><dd>{num(r.total)}</dd></div>
          <div><dt>Qalıq</dt><dd>0,00</dd></div>
        </dl>
        <hr />
        <Barcode no={r.no} />
        <p className="paper__thanks">Alış-verişiniz üçün təşəkkür edirik!<br />Yenə gözləyirik.</p>
        <p className="paper__demo">* Virtual oyun çekidir, fiskal sənəd deyil *</p>
      </article>
    </div>
  );
}
