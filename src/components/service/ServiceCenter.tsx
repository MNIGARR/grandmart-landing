'use client';

import { useRef, useState } from 'react';
import { Req } from '@/components/ui/Req';
import { Select } from '@/components/ui/Select';
import { SERVICE } from '@/data/service';

const F = SERVICE.form;
const MAX_FILE = 5 * 1024 * 1024;

type Tab = keyof typeof SERVICE.tabs;
type FieldName = 'name' | 'email' | 'phone' | 'type' | 'message';
type Values = Record<FieldName, string>;

const EMPTY: Values = { name: '', email: '', phone: '', type: '', message: '' };
const RULES: Record<FieldName, { valid: (v: string) => boolean; error: string }> = {
  name: { valid: (v) => v.trim().length >= 2, error: F.errName },
  email: { valid: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()), error: F.errEmail },
  phone: { valid: (v) => v.replace(/\D/g, '').length >= 9, error: F.errPhone },
  type: { valid: (v) => !!v, error: F.errType },
  message: { valid: (v) => v.trim().length >= 5, error: F.errMessage }
};
const FIELDS = Object.keys(RULES) as FieldName[];

/** Rəy forması. Hələ server yoxdur: müraciət heç yerə göndərilmir, yalnız yoxlanıb təsdiq göstərilir. */
function FeedbackForm() {
  const [values, setValues] = useState<Values>(EMPTY);
  const [errors, setErrors] = useState<Partial<Values>>({});
  const [files, setFiles] = useState<string[]>([]);
  const [fileError, setFileError] = useState('');
  const [sentName, setSentName] = useState('');
  const refs = useRef<Partial<Record<FieldName, HTMLElement | null>>>({});

  const change = (name: FieldName, value: string) => {
    setValues((v) => ({ ...v, [name]: value }));
    if (errors[name] && RULES[name].valid(value)) setErrors((e) => ({ ...e, [name]: undefined }));
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const invalid = FIELDS.filter((f) => !RULES[f].valid(values[f]));
    setErrors(Object.fromEntries(invalid.map((f) => [f, RULES[f].error])));
    if (invalid.length) { refs.current[invalid[0]]?.focus(); return; }
    setSentName(values.name.trim());
  };

  const pickFile = (i: number, input: HTMLInputElement) => {
    const file = input.files?.[0];
    const tooBig = !!file && file.size > MAX_FILE;
    setFileError(tooBig ? F.tooBig : '');
    if (tooBig) input.value = '';
    setFiles((list) => { const next = [...list]; next[i] = tooBig ? '' : (file?.name ?? ''); return next; });
  };

  if (sentName) {
    return (
      <div className="panel success" role="status">
        <span className="emoji" aria-hidden="true">✓</span>
        <h3>{F.successTitle}</h3>
        <p>{F.successText(sentName)}</p>
        <button className="btn btn--ghost" type="button" onClick={() => { setValues(EMPTY); setFiles([]); setSentName(''); }}>{F.again}</button>
      </div>
    );
  }

  const props = (name: FieldName) => ({
    id: `svc-${name}`,
    'aria-invalid': errors[name] ? true : undefined,
    'aria-describedby': `svc-${name}-err`,
    ref: (el: HTMLElement | null) => { refs.current[name] = el; }
  });
  const error = (name: FieldName) => <span className="field__error" id={`svc-${name}-err`}>{errors[name]}</span>;
  const input = (name: 'name' | 'email' | 'phone', type: string, autoComplete: string) => (
    <div className="field">
      <label htmlFor={`svc-${name}`}>{F[name]}<Req /></label>
      <input {...props(name)} type={type} autoComplete={autoComplete} required value={values[name]} onChange={(e) => change(name, e.target.value)} />
      {error(name)}
    </div>
  );

  return (
    <form className="form svc__form" noValidate onSubmit={submit}>
      <div className="svc__row">
        {input('name', 'text', 'name')}
        {input('email', 'email', 'email')}
        {input('phone', 'tel', 'tel')}
        <div className="field">
          <label htmlFor="svc-type">{F.type}<Req /></label>
          <Select {...props('type')} aria-required placeholder={F.typePh} value={values.type} onChange={(v) => change('type', v)} options={F.types.map((t) => ({ value: t, label: t }))} />
          {error('type')}
        </div>
      </div>
      <div className="field">
        <label htmlFor="svc-message">{F.message}<Req /></label>
        <textarea {...props('message')} required value={values.message} onChange={(e) => change('message', e.target.value)} />
        {error('message')}
      </div>
      <fieldset className="svc__files">
        <legend>{F.filesTitle}</legend>
        {F.files.map((label, i) => (
          <label key={label} className="svc__file">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m21 11-8.5 8.5a5 5 0 0 1-7-7L14 4a3.4 3.4 0 0 1 4.8 4.8l-8.5 8.5a1.7 1.7 0 0 1-2.4-2.4L15.500 7.5" /></svg>
            <b>{label}</b>
            <small>{files[i] || F.format}</small>
            <input className="sr-only" type="file" accept=".pdf,.png,.jpg,.jpeg" onChange={(e) => pickFile(i, e.target)} />
          </label>
        ))}
      </fieldset>
      <p className="field__error" role="alert">{fileError}</p>
      <button className="btn btn--primary svc__submit" type="submit">{F.submit}</button>
    </form>
  );
}

/** Sual-cavab: hündürlük yumşaq açılır, eyni anda bir cavab açıq qalır */
function Faq() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <div className="faq">
      {SERVICE.faq.map((item, i) => (
        <div key={item.q} className={`faq__item${open === i ? ' is-open' : ''}`}>
          <h3>
            <button type="button" id={`faq-q${i}`} aria-expanded={open === i} aria-controls={`faq-a${i}`} onClick={() => setOpen(open === i ? null : i)}>
              <span>{item.q}</span>
              <i aria-hidden="true" />
            </button>
          </h3>
          <div className="faq__panel" id={`faq-a${i}`} role="region" aria-labelledby={`faq-q${i}`} inert={open !== i}>
            <div><p>{item.a}</p></div>
          </div>
        </div>
      ))}
    </div>
  );
}

function Rights({ onWrite }: { onWrite: () => void }) {
  const { help } = SERVICE;
  return (
    <div className="rights">
      <p className="rights__intro">{SERVICE.rightsIntro}</p>
      <ol className="rights__grid">
        {SERVICE.rights.map((r, i) => (
          <li key={r.t}>
            <span aria-hidden="true">{i + 1}</span>
            <div><h3>{r.t}</h3><p>{r.d}</p></div>
          </li>
        ))}
      </ol>
      <div className="rights__help">
        <div><h3>{help.title}</h3><p>{help.text}</p></div>
        <button className="btn btn--primary" type="button" onClick={onWrite}>{help.write}</button>
        <a className="btn btn--ghost" href={`tel:${SERVICE.contact.call}`}>{SERVICE.contact.call}</a>
      </div>
    </div>
  );
}

export function ServiceCenter() {
  const [tab, setTab] = useState<Tab>('form');

  return (
    <section className="svc__center" aria-labelledby="svcTitle">
      <div className="svc__head">
        <div>
          <h1 id="svcTitle">{SERVICE.title}</h1>
          <p>{SERVICE.lead}</p>
        </div>
        <div className="svc__tabs" role="group" aria-label={SERVICE.tabsLabel}>
          {(Object.keys(SERVICE.tabs) as Tab[]).map((t) => (
            <button key={t} className="chip" type="button" aria-pressed={tab === t} onClick={() => setTab(t)}>{SERVICE.tabs[t]}</button>
          ))}
        </div>
      </div>
      {/* forma gizlədilir, silinmir – tab dəyişəndə yazılanlar itmir */}
      <div hidden={tab !== 'form'}><FeedbackForm /></div>
      {tab === 'faq' && <Faq />}
      {tab === 'rights' && <Rights onWrite={() => setTab('form')} />}
    </section>
  );
}
