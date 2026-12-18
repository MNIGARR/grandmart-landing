import { ProductImage } from '@/components/ui/ProductImage';
import { PRODUCT_BY_ID } from '@/data/products';
import { money } from '@/lib/format';
import { Glyph } from './Glyph';
import { aisle, name } from './util';

interface Props { id: string; onAdd: () => void; onBack: () => void }

/** Rəfdən çıxarılıb gözün qarşısına gətirilmiş məhsulun kartı */
export function HeldCard({ id, onAdd, onBack }: Props) {
  return (
    <aside className="game__item" aria-label="Məhsula baxış">
      <ProductImage product={PRODUCT_BY_ID[id]} size={96} priority />
      <small>{aisle(id)}</small>
      <h2>{name(id)}</h2>
      <b>{money(PRODUCT_BY_ID[id].price)}</b>
      <button className="game__add" type="button" onClick={onAdd}><span><Glyph name="cart" /> Arabaya at</span> <kbd>Enter</kbd></button>
      <button className="game__back" type="button" onClick={onBack}><span><Glyph name="retry" /> Rəfə qaytar</span> <kbd>Backspace</kbd></button>
      <p>Klik – arabaya, sağ klik – rəfə qaytarmaq</p>
    </aside>
  );
}
