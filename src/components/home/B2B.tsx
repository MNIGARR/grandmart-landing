'use client';

import { useRef, useState } from 'react';
import { useToast } from '@/components/providers/ToastProvider';
import { Icon } from '@/components/ui/Icon';
import { Req } from '@/components/ui/Req';
import { Reveal } from '@/components/ui/Reveal';
import { Select } from '@/components/ui/Select';
import { TEXT } from '@/data/text';

const B = TEXT.b2b;

type FieldName = 'company' | 'email' | 'type';
type Values = Record<FieldName, string> & { message: string };
type Errors = Partial<Record<FieldName, string>>;

const EMPTY: Values = { company: '', email: '', type: '', message: '' };

const RULES: Record<FieldName, { valid: (v: string) => boolean; message: string }> = {
  company: { valid: (v) => v.trim().length >= 2, message: B.errCompany },
  email: { valid: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()), message: B.errEmail },
  type: { valid: (v) => !!v, message: B.errType }
};
const FIELDS = Object.keys(RULES) as FieldName[];

/** B2B bölməsi: üstünlüklər və əməkdaşlıq sorğusu formu (yoxlama + uğur mesajı) */
export function B2B() {
  const toast = useToast();
  const [values, setValues] = useState<Values>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [sent, setSent] = useState<{ company: string; email: string } | null>(null);
  const refs = useRef<Partial<Record<FieldName, HTMLElement | null>>>({});
  const titleRef = useRef<HTMLHeadingElement>(null);

  const validate = (name: FieldName, value: string): boolean => {
    const ok = RULES[name].valid(value);
    setErrors((e) => ({ ...e, [name]: ok ? undefined : RULES[name].message }));
    return ok;
  };
  const change = (name: keyof Values, value: string) => {
    setValues((v) => ({ ...v, [name]: value }));
    if (name !== 'message' && errors[name]) validate(name, value); // səhvi düzəldən kimi silinir
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const invalid = FIELDS.filter((f) => !validate(f, values[f]));
    if (invalid.length) { refs.current[invalid[0]]?.focus(); return; }
    setSent({ company: values.company.trim(), email: values.email.trim() });
    toast(TEXT.toast.b2b, 'success', '✓');
    requestAnimationFrame(() => titleRef.current?.focus());
  };

  const reset = () => { setValues(EMPTY); setErrors({}); setSent(null); };
  const aria = (name: FieldName) => ({
    id: `b2b-${name}`,
    'aria-invalid': errors[name] ? true : undefined,
    'aria-describedby': `b2b-${name}-err`,
    onBlur: () => { if (values[name]) validate(name, values[name]); }
  });
  const error = (name: FieldName) => <span className="field__error" id={`b2b-${name}-err`}>{errors[name]}</span>;

  return (
    <Reveal as="section" className="section" id="b2b" aria-labelledby="b2bTitle">
      <div className="container b2b">
        {/* sol sütun: başlıq + üstünlüklər; sağda forma başlıqla eyni hündürlükdən başlayır */}
        <div className="b2b__intro">
          <div className="section__head">
            <div>
              <span className="eyebrow">{B.eyebrow}</span>
              <h2 id="b2bTitle">{B.title}</h2>
              <p>{B.lead}</p>
            </div>
          </div>
          <div className="adv-grid">
            {B.advantages.map((a) => (
              <div className="adv" key={a.title}>
                <Icon name={a.icon} />
                <b>{a.title}</b>
                <p>{a.text}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="panel">
          {sent ? (
            <div className="success">
              <span className="emoji" aria-hidden="true">✓</span>
              <h3 tabIndex={-1} ref={titleRef}>{B.successTitle}</h3>
              <p>{B.successText(sent.company, sent.email)}</p>
              <button className="btn btn--ghost" type="button" onClick={reset}>{B.again}</button>
            </div>
          ) : (
            <div>
              <h3>{B.formTitle}</h3>
              <p style={{ color: 'var(--c-muted)', marginTop: 6 }}>{B.formLead}</p>
              <form className="form" noValidate onSubmit={submit}>
                <div className="form__row">
                  <div className="field">
                    <label htmlFor="b2b-company">{B.company}<Req /></label>
                    <input {...aria('company')} ref={(el) => { refs.current.company = el; }} name="company" autoComplete="organization" required placeholder={B.companyPh} value={values.company} onChange={(e) => change('company', e.target.value)} />
                    {error('company')}
                  </div>
                  <div className="field">
                    <label htmlFor="b2b-email">{B.email}<Req /></label>
                    <input {...aria('email')} ref={(el) => { refs.current.email = el; }} name="email" type="email" autoComplete="email" inputMode="email" required placeholder={B.emailPh} value={values.email} onChange={(e) => change('email', e.target.value)} />
                    {error('email')}
                  </div>
                </div>
                <div className="field">
                  <label htmlFor="b2b-type">{B.type}<Req /></label>
                  <Select {...aria('type')} aria-required ref={(el) => { refs.current.type = el; }} placeholder={B.typePh} value={values.type} onChange={(v) => change('type', v)} options={B.types.map((t) => ({ value: t, label: t }))} />
                  {error('type')}
                </div>
                <div className="field">
                  <label htmlFor="b2b-message">{B.message} <small>{B.optional}</small></label>
                  <textarea id="b2b-message" name="message" placeholder={B.messagePh} value={values.message} onChange={(e) => change('message', e.target.value)} />
                </div>
                <button className="btn btn--primary" type="submit">{B.submit}</button>
              </form>
            </div>
          )}
        </div>
      </div>
    </Reveal>
  );
}
