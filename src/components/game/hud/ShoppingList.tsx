import { ProductImage } from '@/components/ui/ProductImage';
import { PRODUCT_BY_ID } from '@/data/products';
import { Glyph } from './Glyph';
import { countOf, name, type Picked } from './util';

const RING = 2 * Math.PI * 15.5;

interface Props {
  level: number;
  levels: number;
  title: string;
  need: (readonly [string, number])[];
  basket: Picked[];
  ready: boolean;
  atTill: boolean;
}

/** Alış-veriş siyahısı: məhsul şəkilləri, işarələr və ümumi irəliləyiş halqası */
export function ShoppingList({ level, levels, title, need, basket, ready, atTill }: Props) {
  const total = need.reduce((s, [, n]) => s + n, 0);
  const got = need.reduce((s, [id, n]) => s + Math.min(countOf(basket, id), n), 0);
  const pct = total ? got / total : 0;
  return (
    <aside className={`game__list${ready ? ' is-ready' : ''}`} aria-label="Alış-veriş siyahısı">
      <div className="game__head">
        <div>
          <p><Glyph name="list" /> Mərhələ {level + 1} / {levels}</p>
          <h1>{title}</h1>
        </div>
        <div className="game__ring" role="img" aria-label={`${got} / ${total}`}>
          <svg viewBox="0 0 36 36" aria-hidden="true">
            <circle className="game__ring-bg" cx="18" cy="18" r="15.5" />
            <circle className="game__ring-fg" cx="18" cy="18" r="15.5" strokeDasharray={`${pct * RING} ${RING}`} />
          </svg>
          <b>{got}/{total}</b>
        </div>
      </div>
      {ready ? (
        <div className="game__done" role="status">
          <span aria-hidden="true"><Glyph name="check" /></span>
          <strong>{atTill ? 'Siyahı tamamdır – “Kassada yoxlat” düyməsinə basın' : 'Siyahını tamamladınız, kassaya yaxınlaşın'}</strong>
        </div>
      ) : (
        <ul>
          {need.map(([id, n]) => {
            const have = countOf(basket, id);
            return (
              <li key={id} className={have === n ? 'is-ok' : have > n ? 'is-over' : undefined}>
                <span className="game__thumb">
                  <ProductImage product={PRODUCT_BY_ID[id]} size={48} priority />
                  <i aria-hidden="true"><Glyph name="check" /></i>
                </span>
                <span className="game__li-name">{name(id)}</span>
                <b>{have}/{n}</b>
              </li>
            );
          })}
        </ul>
      )}
    </aside>
  );
}
