import { ProductImage } from '@/components/ui/ProductImage';
import { byWeight } from '@/data/game';
import { PRODUCT_BY_ID } from '@/data/products';
import { Glyph } from './Glyph';
import { aisle, name, unitPrice } from './util';

interface Props { id: string; onAdd: () => void; onBack: () => void }

/** Rəfdən çıxarılıb gözün qarşısına gətirilmiş məhsulun kartı */
export function HeldCard({ id, onAdd, onBack }: Props) {
  const loose = byWeight(id);
  return (
    <aside className="game__item" aria-label="Məhsula baxış">
      <ProductImage product={PRODUCT_BY_ID[id]} size={96} priority />
      <small>{aisle(id)}</small>
      <h2>{name(id)}</h2>
      <b>{unitPrice(id)}</b>
      {loose && <em className="game__item-note"><Glyph name="scale" /> Çəki ilə satılır: kisəyə yığın, tərəzidə çəkdirin</em>}
      <button className="game__add" type="button" onClick={onAdd}><span><Glyph name={loose ? 'bag' : 'cart'} /> {loose ? 'Kisəyə qoy' : 'Arabaya at'}</span> <kbd>Enter</kbd></button>
      <button className="game__back" type="button" onClick={onBack}><span><Glyph name="retry" /> Rəfə qaytar</span> <kbd>Backspace</kbd></button>
      <p>Klik – {loose ? 'kisəyə' : 'arabaya'}, sağ klik – rəfə qaytarmaq</p>
    </aside>
  );
}
