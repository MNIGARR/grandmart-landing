'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useShop } from '@/components/providers/ShopProvider';
import { useToast } from '@/components/providers/ToastProvider';
import { useUI } from '@/components/providers/UIProvider';
import { CartIcon } from '@/components/ui/CartIcon';
import { CloseButton, Dialog } from '@/components/ui/Dialog';
import { ProductImage } from '@/components/ui/ProductImage';
import { PRODUCT_BY_ID } from '@/data/products';
import { TEXT } from '@/data/text';
import { useActions } from '@/hooks/useActions';
import { useCartActions } from '@/hooks/useCartActions';
import { money } from '@/lib/format';
import { formatLocal, isMobile, localDigits, sendCartToOzio } from '@/lib/ozio';

const C = TEXT.cart;

type Step = 'cart' | 'choose' | 'phone' | 'done';

/** Panelin içi: Dialog bağlananda söküldüyü üçün addım hər açılışda "cart"dan başlayır */
function CartBody() {
  const { cart, cartTotal, qtyOf, addUnit, clearCart } = useShop();
  const { closeCart } = useUI();
  const { decrease } = useCartActions();
  const { run } = useActions();
  const toast = useToast();
  const router = useRouter();

  const [step, setStep] = useState<Step>('cart');
  const [digits, setDigits] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState<{ phone: string; count: number } | null>(null);

  // Vahidlər ardıcıllıqla gəlir; təkrarsız sıra saxlanılır
  const lines = [...new Set(cart)].map((id) => ({ p: PRODUCT_BY_ID[id], q: qtyOf(id) }));

  const checkout = () => {
    if (!cart.length) { toast(TEXT.toast.emptyCart, 'info', '!'); return; }
    setStep('choose');
  };

  /** 2-ci seçim: checkout səhifəsində mağaza, gün/saat seçilir və ödənilir */
  const orderHere = () => {
    closeCart();
    router.push('/checkout');
  };

  const submitPhone = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (sending) return;
    if (!isMobile(digits)) { setError(C.phoneErr); return; }
    setError('');
    setSending(true);
    const phone = `+994 ${formatLocal(digits)}`;
    try {
      await sendCartToOzio(phone, cart);
      setSent({ phone, count: cart.length });
      clearCart();
      setStep('done');
    } catch {
      setError(C.sendErr);
    } finally {
      setSending(false);
    }
  };

  const title = step === 'choose' ? C.chooseTitle : step === 'phone' ? C.phoneTitle : step === 'done' ? C.doneTitle : C.sheetTitle;

  return (
    <>
      <div className="sheet__grip" aria-hidden="true" />
      <div className="sheet__head">
        {(step === 'choose' || step === 'phone') && (
          <button className="sheet__back" type="button" aria-label={C.back} onClick={() => { setError(''); setStep(step === 'phone' ? 'choose' : 'cart'); }}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
          </button>
        )}
        <h2 id="sheetTitle">{title}</h2>
        <CloseButton onClick={closeCart} />
      </div>

      {step === 'cart' && (
        <>
          <ul className="sheet__list">
            {lines.length === 0 && (
              <li className="sheet__empty">
                <span className="sheet__empty-ico" aria-hidden="true"><CartIcon /></span>
                {C.sheetEmpty}<br /><br />
                <button className="btn btn--primary btn--sm" type="button" onClick={() => { closeCart(); run('catalog'); }}>{C.goShop}</button>
              </li>
            )}
            {lines.map(({ p, q }) => (
              <li className="line" key={p.id}>
                <span className="emoji" aria-hidden="true"><ProductImage product={p} size={96} /></span>
                <div className="line__name"><b>{p.name}</b><small>{p.size} · {money(p.price)}</small></div>
                <div className="qty" role="group" aria-label={p.name}>
                  <button type="button" aria-label={C.dec(p.name)} onClick={() => decrease(p.id, q - 1)}>−</button>
                  <output aria-label={C.qty(q)}>{q}</output>
                  <button type="button" aria-label={C.inc(p.name)} onClick={() => addUnit(p.id)}>+</button>
                </div>
                <span className="line__sum">{money(p.price * q)}</span>
              </li>
            ))}
          </ul>
          {lines.length > 0 && (
            <div className="sheet__foot">
              <div className="sheet__sum"><span>{C.items(cart.length)}</span><strong>{money(cartTotal)}</strong></div>
              <button className="btn btn--primary" type="button" onClick={checkout}>{C.checkout}</button>
            </div>
          )}
        </>
      )}

      {step === 'choose' && (
        <div className="sheet__pane">
          <button className="choice choice--ozio" type="button" onClick={() => setStep('phone')}>
            <span className="choice__icon" aria-hidden="true"><i className="choice__logo" /></span>
            <span className="choice__text"><b>{C.optOzio}</b><small>{C.optOzioText}</small></span>
          </button>
          <button className="choice" type="button" onClick={orderHere}>
            <span className="choice__icon choice__icon--cart" aria-hidden="true"><CartIcon /></span>
            <span className="choice__text"><b>{C.optSite}</b><small>{C.optSiteText}</small></span>
          </button>
        </div>
      )}

      {step === 'phone' && (
        <form className="sheet__pane form" noValidate onSubmit={submitPhone}>
          <p className="sheet__lead">{C.phoneLead}</p>
          <div className="field">
            <label htmlFor="ozioPhone">{C.phoneLabel}</label>
            <div className="phone">
              <span aria-hidden="true">+994</span>
              <input
                id="ozioPhone" name="phone" type="tel" inputMode="tel" autoComplete="tel-national" autoFocus
                placeholder="50 123 45 67" value={formatLocal(digits)}
                aria-invalid={error === C.phoneErr ? true : undefined} aria-describedby="ozioPhoneErr"
                onChange={(e) => { setDigits(localDigits(e.target.value)); if (error) setError(''); }}
              />
            </div>
            <span className="field__error" id="ozioPhoneErr" role="alert">{error}</span>
          </div>
          <button className="btn btn--primary btn--ozio" type="submit" disabled={sending}>{sending ? C.phoneSending : C.phoneSubmit}</button>
        </form>
      )}

      {step === 'done' && sent && (
        <div className="sheet__pane sheet__done">
          <span className="sheet__tick" aria-hidden="true">✓</span>
          <p role="status">{C.doneText(sent.phone, sent.count)}</p>
          <button className="btn btn--primary" type="button" onClick={closeCart}>{C.doneClose}</button>
        </div>
      )}
    </>
  );
}

/** Səbət: aşağıdan açılan panel (bottom sheet) */
export function CartSheet() {
  const { cartOpen, closeCart } = useUI();
  return (
    <Dialog open={cartOpen} onClose={closeCart} className="sheet" labelledBy="sheetTitle">
      <CartBody />
    </Dialog>
  );
}
