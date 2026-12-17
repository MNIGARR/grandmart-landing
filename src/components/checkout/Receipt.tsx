import { QrCode } from '@/components/shop/QrCode';
import { CHECKOUT as C } from '@/data/checkout';
import { money } from '@/lib/format';

export interface ReceiptData {
  no: string;
  paidAt: string;
  store: string;
  when: string;
  name: string;
  phone: string;
  /** kartın son 4 rəqəmi */
  last4: string;
  lines: { name: string; size: string; qty: number; price: number }[];
  total: number;
}

/** Virtual qəbz: sifariş nömrəsi, məhsullar, məbləğ və götürmə məlumatı. Çap (PDF) üçün ayrıca stil var (checkout.css). */
export function Receipt({ r }: { r: ReceiptData }) {
  return (
    <article className="receipt" aria-labelledby="receiptTitle">
      <header className="receipt__head">
        <b className="receipt__brand">Megastore</b>
        <span id="receiptTitle">{C.receiptTitle}</span>
      </header>

      <div className="receipt__no">
        <div>
          <small>{C.receiptNo}</small>
          <strong>{r.no}</strong>
        </div>
        <QrCode value={r.no} label={C.receiptQrAlt(r.no)} error="" />
      </div>

      <dl className="receipt__meta">
        <div><dt>{C.receiptPaidAt}</dt><dd>{r.paidAt}</dd></div>
        <div><dt>{C.doneWhere}</dt><dd>{r.store}</dd></div>
        <div><dt>{C.doneWhen}</dt><dd>{r.when}</dd></div>
        <div><dt>{C.receiptCustomer}</dt><dd>{r.name}, +994 {r.phone}</dd></div>
        <div><dt>{C.receiptMethod}</dt><dd>{C.receiptCard(r.last4)}</dd></div>
      </dl>

      <table className="receipt__items">
        <caption className="sr-only">{C.receiptItems}</caption>
        <thead><tr><th scope="col">{C.receiptItems}</th><th scope="col">{C.receiptSum}</th></tr></thead>
        <tbody>
          {r.lines.map((l) => (
            <tr key={l.name + l.size}>
              <td><b>{l.name}</b><small>{l.qty} × {money(l.price)}</small></td>
              <td>{money(l.price * l.qty)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot><tr><th scope="row">{C.receiptTotal}</th><td>{money(r.total)}</td></tr></tfoot>
      </table>

      <p className="receipt__note">{C.receiptNote}</p>
    </article>
  );
}
