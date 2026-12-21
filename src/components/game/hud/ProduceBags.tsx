import { ProductImage } from '@/components/ui/ProductImage';
import { kgPrice } from '@/data/game';
import { PRODUCT_BY_ID } from '@/data/products';
import { money } from '@/lib/format';
import { kgText, labelled, type Bag, type Label } from '../weigh';
import { Glyph } from './Glyph';
import { name } from './util';

interface Props {
  bags: Bag[];
  labels: Readonly<Record<string, Label>>;
  atScale: boolean;
}

/** Sol yuxarı: arabadakı meyvə-tərəvəz kisələri, hansının çəkilib etiketləndiyi */
export function ProduceBags({ bags, labels, atScale }: Props) {
  const waiting = bags.filter((b) => !labelled(b, labels)).length;
  return (
    <aside className={`game__list game__bags${waiting ? '' : ' is-ready'}`} aria-label="Meyvə-tərəvəz kisələri">
      <div className="game__head">
        <div>
          <p><Glyph name="scale" /> Meyvə-tərəvəz</p>
          <h1>{waiting ? `${waiting} kisə çəkilməyib` : 'Hamısı çəkilib'}</h1>
        </div>
      </div>
      <ul>
        {bags.map((b) => {
          const ok = labelled(b, labels);
          const l = labels[b.id];
          return (
            <li key={b.id} className={ok ? 'is-ok' : 'is-wait'}>
              <span className="game__thumb">
                <ProductImage product={PRODUCT_BY_ID[b.id]} size={48} priority />
                <i aria-hidden="true"><Glyph name="check" /></i>
              </span>
              <span className="game__li-name">
                {name(b.id)}
                <small>{b.keys.length} ədəd · {money(kgPrice(b.id))}/kq</small>
              </span>
              {ok ? (
                <b>{money(l.total)}<small><Glyph name="barcode" /> {kgText(l.kg)}</small></b>
              ) : (
                <b className="game__bag-wait">{l ? 'Yenidən çəkin' : 'Çəkilməyib'}</b>
              )}
            </li>
          );
        })}
      </ul>
      {waiting > 0 && (
        <p className="game__bags-hint">
          {atScale ? 'Aşağıdakı “Tərəzidə çəkdir” düyməsinə basın' : 'Tərəzi meyvə-tərəvəz bölməsindədir: yaşıl “TƏRƏZİ” zonasında dayanın'}
        </p>
      )}
    </aside>
  );
}
