'use client';

import Image from 'next/image';
import { useState } from 'react';
import { useToast } from '@/components/providers/ToastProvider';
import { Arrow } from '@/components/ui/Arrow';
import { CloseButton, Dialog } from '@/components/ui/Dialog';
import { Req } from '@/components/ui/Req';
import { PARTNER_OFFERS, type PartnerArt, type PartnerOffer } from '@/data/partners';
import { TEXT } from '@/data/text';
import { useCarousel } from '@/hooks/useCarousel';
import { PartnerArtwork } from './PartnerArtwork';

const P = TEXT.partner;

const FIELDS = [
  { name: 'name', label: P.name, type: 'text', autoComplete: 'name', error: P.errName, valid: (v: string) => v.trim().length >= 2 },
  { name: 'phone', label: P.phone, type: 'tel', autoComplete: 'tel', error: P.errPhone, valid: (v: string) => v.replace(/\D/g, '').length >= 9 },
  { name: 'email', label: P.email, type: 'email', autoComplete: 'email', error: P.errEmail, valid: (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) }
] as const;

function ApplyForm({ onDone }: { onDone: () => void }) {
  const toast = useToast();
  const [errors, setErrors] = useState<Record<string, string>>({});

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const next: Record<string, string> = {};
    FIELDS.forEach((f) => { if (!f.valid(String(data.get(f.name) ?? ''))) next[f.name] = f.error; });
    setErrors(next);
    const first = Object.keys(next)[0];
    if (first) { (form.elements.namedItem(first) as HTMLInputElement).focus(); return; }
    toast(P.sent, 'success', '✓', 5000);
    onDone();
  };

  return (
    <form className="form" noValidate onSubmit={submit}>
      {FIELDS.map((f) => (
        <div className="field" key={f.name}>
          <label htmlFor={`pf-${f.name}`}>{f.label}<Req /></label>
          <input id={`pf-${f.name}`} name={f.name} type={f.type} autoComplete={f.autoComplete} required aria-invalid={errors[f.name] ? true : undefined} aria-describedby={`pf-${f.name}-err`} />
          <span className="field__error" id={`pf-${f.name}-err`}>{errors[f.name]}</span>
        </div>
      ))}
      <div className="field">
        <label htmlFor="pf-message">{P.message} <small>{P.optional}</small></label>
        <textarea id="pf-message" name="message" />
      </div>
      <button className="btn btn--primary" type="submit">{P.submit}</button>
    </form>
  );
}

/** Əməkdaşlıq istiqamətləri: kartlar və müraciət dialoqu */
/**
 * heading: ana səhifədə kartlar bölmə başlığının (h2) altındadır – orada h3 olur.
 * only: yalnız bu istiqamətlər göstərilir, verilən sırayla (ana səhifədə bir neçəsi – hamısı /partnyor səhifəsindədir).
 * carousel: kartlar bir sırada düzülür, barmaqla (və ya trackpad-la) sürüşdürülür, kənarlarda ox düymələri var.
 */
export function PartnerGrid({ heading: H = 'h2', only, carousel = false }: { heading?: 'h2' | 'h3'; only?: readonly PartnerArt[]; carousel?: boolean } = {}) {
  const offers = only ? only.flatMap((id) => PARTNER_OFFERS.filter((o) => o.id === id)) : PARTNER_OFFERS;
  const [offer, setOffer] = useState<PartnerOffer | null>(null);
  const close = () => setOffer(null);
  const { ref, edge, go, update } = useCarousel();

  const list = (
    <ul className={carousel ? 'partner-grid partner-grid--carousel' : 'partner-grid'} ref={carousel ? ref : undefined} onScroll={carousel ? update : undefined}>
      {offers.map((o) => (
        <li className={o.photo ? 'partner-card partner-card--photo' : 'partner-card'} key={o.id}>
          {o.photo && <Image className="partner-card__photo" src={o.photo} alt="" fill sizes={carousel ? '(max-width: 640px) 86vw, (max-width: 999px) 50vw, 400px' : '(max-width: 640px) 100vw, (max-width: 999px) 50vw, 400px'} />}
          <H>{o.title}</H>
          <p>{o.text}</p>
          <button className="btn btn--primary" type="button" aria-haspopup="dialog" aria-label={`${o.title} – ${P.apply}`} onClick={() => setOffer(o)}>{P.apply}</button>
          {!o.photo && <PartnerArtwork art={o.id} />}
        </li>
      ))}
    </ul>
  );

  return (
    <>
      {carousel ? (
        <div className="partner-carousel">
          <button className="carousel__arrow carousel__arrow--prev" type="button" aria-label={P.prev} disabled={edge.start} onClick={() => go(-1)}><Arrow dir="left" /></button>
          {list}
          <button className="carousel__arrow carousel__arrow--next" type="button" aria-label={P.next} disabled={edge.end} onClick={() => go(1)}><Arrow /></button>
        </div>
      ) : list}
      <Dialog open={!!offer} onClose={close} className="modal partner-modal" labelledBy="partnerTitle">
        {offer && (
          <div className="partner-modal__body">
            <CloseButton onClick={close} />
            <h2 id="partnerTitle">{offer.title}</h2>
            <p>{P.formLead}</p>
            <ApplyForm onDone={close} />
          </div>
        )}
      </Dialog>
    </>
  );
}
