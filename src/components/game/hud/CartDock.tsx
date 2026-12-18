import { ProductImage } from '@/components/ui/ProductImage';
import { PRODUCT_BY_ID } from '@/data/products';
import { money } from '@/lib/format';
import { Glyph } from './Glyph';
import { name, type Picked } from './util';

interface Props {
  basket: Picked[];
  showPay: boolean;
  ready: boolean;
  scanning: boolean;
  payDisabled: boolean;
  onPutBack: (item: Picked) => void;
  onPay: () => void;
}

/** Aşağı panel: səbətin yekunu, məhsul şəkilləri və kassada ödəniş düyməsi */
export function CartDock({ basket, showPay, ready, scanning, payDisabled, onPutBack, onPay }: Props) {
  return (
    <div className="game__bottom">
      <div className="game__sum" aria-live="polite">
        <span className="game__sum-ico" aria-hidden="true"><Glyph name="cart" /></span>
        <span className="game__sum-label">Səbət</span>
        <b key={basket.length}>{basket.length} məhsul</b>
        <strong>{money(basket.reduce((t, b) => t + PRODUCT_BY_ID[b.id].price, 0))}</strong>
      </div>
      <ul className="game__basket" aria-label="Oyun səbəti (geri qoymaq üçün klikləyin)">
        {basket.map((b) => (
          <li key={b.key}>
            <button type="button" disabled={scanning} onClick={() => onPutBack(b)} aria-label={`${name(b.id)} – rəfə qaytar`}>
              <ProductImage product={PRODUCT_BY_ID[b.id]} size={64} priority /><i aria-hidden="true">×</i>
            </button>
          </li>
        ))}
        {!basket.length && <li className="game__empty">Səbət boşdur – rəfdəki məhsula klikləyin</li>}
        {basket.length > 0 && <li className="game__empty game__undo"><kbd>Backspace</kbd> / sağ klik – sonuncunu rəfə qaytar</li>}
      </ul>
      {showPay && (
        <button className={`game__pay${ready && !scanning ? ' is-ready' : ''}`} type="button" disabled={payDisabled} onClick={onPay}>
          <Glyph name={scanning ? 'clock' : 'check'} />
          {scanning ? 'Barkodlar oxunur…' : 'Kassada yoxlat'}
        </button>
      )}
    </div>
  );
}
