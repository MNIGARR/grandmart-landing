'use client';

import { useShop } from '@/components/providers/ShopProvider';
import { useToast } from '@/components/providers/ToastProvider';
import { useUI } from '@/components/providers/UIProvider';
import { CloseButton, Dialog } from '@/components/ui/Dialog';
import { ProductImage } from '@/components/ui/ProductImage';
import { PRODUCT_BY_ID } from '@/data/products';
import { TEXT } from '@/data/text';
import { useActions } from '@/hooks/useActions';
import { useCartActions } from '@/hooks/useCartActions';
import { money } from '@/lib/format';

/** Səbət: aşağıdan açılan panel (bottom sheet) */
export function CartSheet() {
  const { cart, cartTotal, qtyOf, addUnit, clearCart } = useShop();
  const { cartOpen, closeCart } = useUI();
  const { decrease } = useCartActions();
  const { run } = useActions();
  const toast = useToast();

  // Vahidlər ardıcıllıqla gəlir; təkrarsız sıra saxlanılır
  const lines = [...new Set(cart)].map((id) => ({ p: PRODUCT_BY_ID[id], q: qtyOf(id) }));

  const checkout = () => {
    if (!cart.length) { toast(TEXT.toast.emptyCart, 'info', '!'); return; }
    const no = `GM-${String(Date.now()).slice(-6)}`;
    const sum = money(cartTotal);
    clearCart();
    closeCart();
    toast(TEXT.toast.order(no, sum), 'success', '✓', 6000);
  };

  return (
    <Dialog open={cartOpen} onClose={closeCart} className="sheet" labelledBy="sheetTitle">
      <div className="sheet__grip" aria-hidden="true" />
      <div className="sheet__head">
        <h2 id="sheetTitle">{TEXT.cart.sheetTitle}</h2>
        <CloseButton onClick={closeCart} />
      </div>
      <ul className="sheet__list">
        {lines.length === 0 && (
          <li className="sheet__empty">
            <span className="emoji" aria-hidden="true">🛒</span>
            {TEXT.cart.sheetEmpty}<br /><br />
            <button className="btn btn--primary btn--sm" type="button" onClick={() => { closeCart(); run('catalog'); }}>{TEXT.cart.goShop}</button>
          </li>
        )}
        {lines.map(({ p, q }) => (
          <li className="line" key={p.id}>
            <span className="emoji" aria-hidden="true"><ProductImage product={p} size={96} /></span>
            <div className="line__name"><b>{p.name}</b><small>{p.size} · {money(p.price)}</small></div>
            <div className="qty" role="group" aria-label={p.name}>
              <button type="button" aria-label={TEXT.cart.dec(p.name)} onClick={() => decrease(p.id, q - 1)}>−</button>
              <output aria-label={TEXT.cart.qty(q)}>{q}</output>
              <button type="button" aria-label={TEXT.cart.inc(p.name)} onClick={() => addUnit(p.id)}>+</button>
            </div>
            <span className="line__sum">{money(p.price * q)}</span>
          </li>
        ))}
      </ul>
      {lines.length > 0 && (
        <div className="sheet__foot">
          <div className="sheet__sum"><span>{TEXT.cart.items(cart.length)}</span><strong>{money(cartTotal)}</strong></div>
          <button className="btn btn--primary" type="button" onClick={checkout}>{TEXT.cart.checkout}</button>
        </div>
      )}
    </Dialog>
  );
}
