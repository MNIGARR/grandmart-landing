'use client';

import Image from 'next/image';
import { useState } from 'react';
import { useToast } from '@/components/providers/ToastProvider';
import { CloseButton, Dialog } from '@/components/ui/Dialog';
import { Req } from '@/components/ui/Req';
import { PARTNER_OFFERS, type PartnerArt, type PartnerOffer } from '@/data/partners';
import { TEXT } from '@/data/text';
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
 * only: yalnız bu istiqamətlər göstərilir (ana səhifədə bir neçəsi – qalanları /partnyor səhifəsindədir).
 */
export function PartnerGrid({ heading: H = 'h2', only }: { heading?: 'h2' | 'h3'; only?: readonly PartnerArt[] } = {}) {
  const offers = only ? PARTNER_OFFERS.filter((o) => only.includes(o.id)) : PARTNER_OFFERS;
  const [offer, setOffer] = useState<PartnerOffer | null>(null);
  const close = () => setOffer(null);

  return (
    <>
      <ul className="partner-grid">
        {offers.map((o) => (
          <li className={o.photo ? 'partner-card partner-card--photo' : 'partner-card'} key={o.id}>
            {o.photo && <Image className="partner-card__photo" src={o.photo} alt="" fill sizes="(max-width: 640px) 100vw, (max-width: 999px) 50vw, 400px" />}
            <H>{o.title}</H>
            <p>{o.text}</p>
            <button className="btn btn--primary" type="button" aria-haspopup="dialog" aria-label={`${o.title} – ${P.apply}`} onClick={() => setOffer(o)}>{P.apply}</button>
            {!o.photo && <PartnerArtwork art={o.id} />}
          </li>
        ))}
      </ul>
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
