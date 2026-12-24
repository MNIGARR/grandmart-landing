'use client';

import { HOME } from '@/lib/nav';
import Link from 'next/link';
import { useState } from 'react';
import { useShop } from '@/components/providers/ShopProvider';
import { Receipt, type ReceiptData } from '@/components/checkout/Receipt';
import { CartIcon } from '@/components/ui/CartIcon';
import { Req } from '@/components/ui/Req';
import { Select } from '@/components/ui/Select';
import { ProductImage } from '@/components/ui/ProductImage';
import { CHECKOUT as C, PICKUP } from '@/data/checkout';
import { PRODUCT_BY_ID } from '@/data/products';
import { SERVICE } from '@/data/service';
import { useClientValue } from '@/hooks/useClientValue';
import { cardDigits, dayLabel, formatCard, formatExpiry, fullMoment, luhn, payOrder, pickupDays, pickupMoment, pickupSlots, receiptDate, validExpiry } from '@/lib/checkout';
import { money } from '@/lib/format';
import { formatLocal, isMobile, localDigits } from '@/lib/ozio';

const STORES = SERVICE.contact.stores;
const STORE_OPTIONS = STORES.map((s, i) => ({ value: String(i), label: `Megastore | ${s.name}${s.address ? ` – ${s.address}` : ''}` }));
/** Vaxt 5 dəqiqəlik addımla oxunur: hidrasiya uyğunsuzluğu olmasın və hər render eyni dəyəri versin */
const BUCKET = 5 * 60_000;

type Errors = Partial<Record<'store' | 'day' | 'time' | 'name' | 'phone' | 'card' | 'exp' | 'cvv' | 'pay', string>>;

export function CheckoutForm() {
  const { cart, cartTotal, clearCart } = useShop();
  const bucket = useClientValue(() => Math.floor(Date.now() / BUCKET), 0);
  const now = new Date(bucket * BUCKET);

  const [store, setStore] = useState('');
  const [day, setDay] = useState<number | null>(null);
  const [time, setTime] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [card, setCard] = useState('');
  const [exp, setExp] = useState('');
  const [cvv, setCvv] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [paying, setPaying] = useState(false);
  const [done, setDone] = useState<ReceiptData | null>(null);

  const clear = (k: keyof Errors) => setErrors((e) => (e[k] ? { ...e, [k]: undefined } : e));
  const lines = [...new Set(cart)].map((id) => ({ p: PRODUCT_BY_ID[id], q: cart.filter((x) => x === id).length }));

  if (done) {
    return (
      <div className="co-done co-done--receipt">
        <div className="co-done__top" role="status">
          <span className="co-done__tick" aria-hidden="true">✓</span>
          <h1>{C.doneTitle}</h1>
          <p>{C.doneText(done.no)}</p>
        </div>
        <Receipt r={done} />
        <small>{C.doneHint}</small>
        <div className="co-done__actions">
          <button className="btn btn--primary" type="button" onClick={() => window.print()}>{C.print}</button>
          <Link className="btn btn--ghost" href={HOME}>{C.doneHome}</Link>
          <Link className="btn btn--ghost" href="/k/all">{C.doneShop}</Link>
        </div>
      </div>
    );
  }

  if (!cart.length) {
    return (
      <div className="co-done">
        <span className="co-done__tick co-done__tick--empty" aria-hidden="true"><CartIcon /></span>
        <h1>{C.emptyTitle}</h1>
        <p>{C.emptyText}</p>
        <div className="co-done__actions"><Link className="btn btn--primary" href="/k/all">{C.goShop}</Link></div>
      </div>
    );
  }

  const days = bucket ? pickupDays(now) : [];
  const slots = day === null || !bucket ? [] : pickupSlots(day, now);
  const picked = store === '' ? null : STORES[Number(store)];

  /** Sınaq kartı: Luhn yoxlamasından keçən nömrə, 3 il sonrakı tarix, CVV 123 */
  const fillTestCard = () => {
    const y = (new Date().getFullYear() + 3) % 100;
    setCard(cardDigits(C.testCard));
    setExp(`12/${String(y).padStart(2, '0')}`);
    setCvv('123');
    setErrors((e) => ({ ...e, card: undefined, exp: undefined, cvv: undefined }));
  };

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (paying) return;
    const fresh = new Date();
    const next: Errors = {};
    if (store === '') next.store = C.storeErr;
    if (day === null) next.day = C.dayErr;
    else if (!time) next.time = C.timeErr;
    else if (!pickupSlots(day, fresh).includes(time)) next.time = C.slotGone;
    if (name.trim().length < 2) next.name = C.nameErr;
    if (!isMobile(phone)) next.phone = C.phoneErr;
    if (!luhn(card)) next.card = C.cardErr;
    if (!validExpiry(exp, fresh)) next.exp = C.expErr;
    if (!/^\d{3}$/.test(cvv)) next.cvv = C.cvvErr;
    setErrors(next);
    const first = (['store', 'day', 'time', 'name', 'phone', 'card', 'exp', 'cvv'] as const).find((k) => next[k]);
    if (first) { document.getElementById(`co-${first}`)?.focus(); return; }

    setPaying(true);
    try {
      await payOrder(cartTotal);
      const s = STORES[Number(store)];
      setDone({
        no: `GM-${String(Date.now()).slice(-6)}`,
        paidAt: receiptDate(new Date()),
        store: `Megastore | ${s.name}${s.address ? `, ${s.address}` : ''}`,
        when: fullMoment(pickupMoment(day!, time, fresh)),
        name: name.trim(),
        phone: formatLocal(phone),
        last4: card.slice(-4),
        lines: lines.map(({ p, q }) => ({ name: p.name, size: p.size, qty: q, price: p.price })),
        total: cartTotal
      });
      clearCart();
      window.scrollTo({ top: 0 });
    } catch {
      setErrors({ pay: C.payFail });
    } finally {
      setPaying(false);
    }
  };

  const err = (k: keyof Errors) => <span className="field__error" id={`co-${k}-err`} role="alert">{errors[k]}</span>;

  return (
    <form className="co" noValidate onSubmit={submit}>
      <h1 className="sr-only">{C.title}</h1>
      <div className="co__main">
        <section className="co__card" aria-labelledby="coStore">
          <h2 id="coStore">{C.storeTitle}</h2>
          <div className="field">
            <label htmlFor="co-store">{C.storeLabel}<Req /></label>
            <Select
              id="co-store" aria-required aria-describedby="co-store-err" aria-invalid={errors.store ? true : undefined}
              placeholder={C.storePh} value={store} options={STORE_OPTIONS}
              onChange={(v) => { setStore(v); clear('store'); }}
            />
            {err('store')}
          </div>
          {picked && (
            <p className="co__picked">
              <b>Megastore | {picked.name}</b>
              {picked.address ? <small>{picked.address}</small> : null}
              <a href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`Megastore ${picked.name}${picked.address ? `, ${picked.address}` : ''}, Bakı`)}`} target="_blank" rel="noopener noreferrer">{C.route} ↗</a>
            </p>
          )}
        </section>

        <section className="co__card" aria-labelledby="coDay">
          <h2 id="coDay">{C.dayTitle}</h2>
          <div className="field">
            <span className="co__label" id="coDayLabel">{C.dayLabel}<Req /></span>
            <div className="co__days" role="radiogroup" aria-labelledby="coDayLabel" aria-describedby="co-day-err">
              {days.map(({ offset, date }) => {
                const l = dayLabel(offset, date, C.today, C.tomorrow);
                const empty = pickupSlots(offset, now).length === 0;
                return (
                  <button
                    key={offset} id={offset === 0 ? 'co-day' : undefined} type="button" role="radio" className="co__chip co__day"
                    aria-checked={day === offset} disabled={empty}
                    onClick={() => { setDay(offset); setTime(''); clear('day'); clear('time'); }}
                  >
                    <b>{l.top}</b><small>{l.sub}</small>
                  </button>
                );
              })}
            </div>
            {err('day')}
          </div>
          <div className="field">
            <span className="co__label" id="coTimeLabel">{C.timeLabel}<Req /></span>
            {day === null ? (
              <p className="co__hint">{C.timeHint(PICKUP.leadMin / 60)}</p>
            ) : slots.length === 0 ? (
              <p className="co__hint">{C.noSlots}</p>
            ) : (
              <div className="co__times" role="radiogroup" aria-labelledby="coTimeLabel" aria-describedby="co-time-err">
                {slots.map((t, i) => (
                  <button
                    key={t} id={i === 0 ? 'co-time' : undefined} type="button" role="radio" className="co__chip co__time"
                    aria-checked={time === t} onClick={() => { setTime(t); clear('time'); }}
                  >{t}</button>
                ))}
              </div>
            )}
            {err('time')}
          </div>
        </section>

        <section className="co__card" aria-labelledby="coContact">
          <h2 id="coContact">{C.contactTitle}</h2>
          <div className="form__row">
            <div className="field">
              <label htmlFor="co-name">{C.nameLabel}<Req /></label>
              <input id="co-name" name="name" autoComplete="name" required value={name} aria-invalid={errors.name ? true : undefined} aria-describedby="co-name-err"
                onChange={(e) => { setName(e.target.value); clear('name'); }} />
              {err('name')}
            </div>
            <div className="field">
              <label htmlFor="co-phone">{C.phoneLabel}<Req /></label>
              <div className="phone">
                <span aria-hidden="true">+994</span>
                <input id="co-phone" name="phone" type="tel" inputMode="tel" autoComplete="tel-national" placeholder="50 123 45 67" required
                  value={formatLocal(phone)} aria-invalid={errors.phone ? true : undefined} aria-describedby="co-phone-err"
                  onChange={(e) => { setPhone(localDigits(e.target.value)); clear('phone'); }} />
              </div>
              {err('phone')}
            </div>
          </div>
        </section>

        <section className="co__card" aria-labelledby="coPay">
          <h2 id="coPay">{C.payTitle}</h2>
          <div className="field">
            <label htmlFor="co-card">{C.cardLabel}<Req /></label>
            <input id="co-card" name="cc-number" inputMode="numeric" autoComplete="cc-number" placeholder={C.cardPh} required
              value={formatCard(card)} aria-invalid={errors.card ? true : undefined} aria-describedby="co-card-err"
              onChange={(e) => { setCard(cardDigits(e.target.value)); clear('card'); }} />
            {err('card')}
          </div>
          <div className="form__row">
            <div className="field">
              <label htmlFor="co-exp">{C.expLabel}<Req /></label>
              <input id="co-exp" name="cc-exp" inputMode="numeric" autoComplete="cc-exp" placeholder={C.expPh} required
                value={exp} aria-invalid={errors.exp ? true : undefined} aria-describedby="co-exp-err"
                onChange={(e) => { setExp(formatExpiry(e.target.value)); clear('exp'); }} />
              {err('exp')}
            </div>
            <div className="field">
              <label htmlFor="co-cvv">{C.cvvLabel}<Req /></label>
              <input id="co-cvv" name="cc-csc" type="password" inputMode="numeric" autoComplete="cc-csc" maxLength={3} placeholder="•••" required
                value={cvv} aria-invalid={errors.cvv ? true : undefined} aria-describedby="co-cvv-err"
                onChange={(e) => { setCvv(e.target.value.replace(/\D/g, '').slice(0, 3)); clear('cvv'); }} />
              {err('cvv')}
            </div>
          </div>
          <div className="co__test">
            <span>{C.testLabel} <code>{C.testCard}</code></span>
            <button type="button" className="btn btn--ghost btn--sm" onClick={fillTestCard}>{C.testFill}</button>
          </div>
          <p className="co__hint">{C.payNote}</p>
        </section>
      </div>

      <aside className="co__side" aria-label={C.summary}>
        <h2>{C.summary}</h2>
        <ul className="co__lines">
          {lines.map(({ p, q }) => (
            <li key={p.id}>
              <span className="emoji" aria-hidden="true"><ProductImage product={p} size={64} /></span>
              <span className="co__lname"><b>{p.name}</b><small>{q} × {money(p.price)}</small></span>
              <span className="co__lsum">{money(p.price * q)}</span>
            </li>
          ))}
        </ul>
        {picked && time && day !== null && (
          <p className="co__when"><small>{C.pickupAt}</small><b>{fullMoment(pickupMoment(day, time, now))}</b><span>Megastore | {picked.name}</span></p>
        )}
        <div className="co__total"><span>{C.items(cart.length)} · {C.total}</span><strong>{money(cartTotal)}</strong></div>
        {errors.pay && <p className="field__error" role="alert">{errors.pay}</p>}
        <button className="btn btn--primary co__submit" type="submit" disabled={paying}>{paying ? C.paying : C.pay(money(cartTotal))}</button>
        <Link className="co__back" href="/k/all">{C.edit}</Link>
      </aside>
    </form>
  );
}
