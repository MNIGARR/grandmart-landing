import { ProductImage } from '@/components/ui/ProductImage';
import { byWeight } from '@/data/game';
import { PRODUCT_BY_ID } from '@/data/products';
import { money } from '@/lib/format';
import { Glyph } from './Glyph';
import { name, type Picked } from './util';

/** zonaya görə əsas düymə: kassada "Ödəniş et", tərəzidə "Tərəzidə çəkdir" */
export interface DockAction { label: string; glyph: string; ready: boolean; disabled: boolean; onClick: () => void }

interface Props {
  basket: Picked[];
  /** ödəniləcək məbləğ: adi məhsullar + etiketli kisələr */
  total: number;
  /** çəkilməmiş kisələrin sayı (məbləğə daxil deyil) */
  pending: number;
  /** kassa və ya tərəzi işləyir: səbətə toxunmaq olmaz */
  busy: boolean;
  action: DockAction | null;
  onPutBack: (item: Picked) => void;
}

/** Aşağı panel: səbətin yekunu, məhsul şəkilləri və zonaya görə əsas düymə */
export function CartDock({ basket, total, pending, busy, action, onPutBack }: Props) {
  return (
    <div className="game__bottom">
      <div className="game__sum" aria-live="polite">
        <span className="game__sum-ico" aria-hidden="true"><Glyph name="cart" /></span>
        <span className="game__sum-label">Səbət</span>
        <b key={basket.length}>{basket.length} məhsul</b>
        <strong>{money(total)}</strong>
        {pending > 0 && <em className="game__sum-warn">+ {pending} kisə çəkilməyib</em>}
      </div>
      <ul className="game__basket" aria-label="Oyun səbəti (geri qoymaq üçün klikləyin)">
        {basket.map((b) => (
          <li key={b.key} className={byWeight(b.id) ? 'is-loose' : undefined}>
            <button type="button" disabled={busy} onClick={() => onPutBack(b)} aria-label={`${name(b.id)} – rəfə qaytar`}>
              <ProductImage product={PRODUCT_BY_ID[b.id]} size={64} priority /><i aria-hidden="true">×</i>
            </button>
          </li>
        ))}
        {!basket.length && <li className="game__empty">Səbət boşdur – rəfdəki məhsula klikləyin</li>}
        {basket.length > 0 && <li className="game__empty game__undo"><kbd>Backspace</kbd> / sağ klik – sonuncunu rəfə qaytar</li>}
      </ul>
      {action && (
        <button className={`game__pay${action.ready ? ' is-ready' : ''}`} type="button" disabled={action.disabled} onClick={action.onClick}>
          <Glyph name={action.glyph} />
          {action.label}
        </button>
      )}
    </div>
  );
}
