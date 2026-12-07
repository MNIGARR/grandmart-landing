'use client';

import { useRef, useState } from 'react';
import { useToast } from '@/components/providers/ToastProvider';
import { Icon } from '@/components/ui/Icon';
import { LEASE as L } from '@/data/lease';

const OK_TYPES = ['application/pdf', 'image/png', 'image/jpeg'];
const MAX = 10 * 1024 * 1024;

function valid(f: (typeof L.fields)[number], v: string): boolean {
  const s = v.trim();
  if (f.name === 'email') return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s);
  if (f.name === 'phone') return s.replace(/\D/g, '').length >= 9;
  if (f.name === 'area') return /^\d+([.,]\d+)?$/.test(s) && parseFloat(s.replace(',', '.')) > 0;
  return s.length >= 2;
}

/** Müraciət forması: yoxlama brauzerdə aparılır, göndərmə nümunəvidir (server yoxdur) */
export function LeaseForm() {
  const toast = useToast();
  const formRef = useRef<HTMLFormElement>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [files, setFiles] = useState<File[]>([]);
  const [drag, setDrag] = useState(false);
  const [fileErr, setFileErr] = useState('');

  const addFiles = (list: FileList | null) => {
    if (!list) return;
    const picked = Array.from(list);
    const good = picked.filter((f) => OK_TYPES.includes(f.type) && f.size <= MAX);
    setFileErr(good.length < picked.length ? L.fileErr : '');
    setFiles((cur) => [...cur, ...good].slice(0, 5));
  };

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const next: Record<string, string> = {};
    L.fields.forEach((f) => { if (!valid(f, String(data.get(f.name) ?? ''))) next[f.name] = f.error; });
    setErrors(next);
    const first = Object.keys(next)[0];
    if (first) { (form.elements.namedItem(first) as HTMLInputElement).focus(); return; }
    toast(L.sent, 'success', '✓', 5000);
    form.reset();
    setFiles([]);
  };

  return (
    <form className="lease-form" id="muraciet" ref={formRef} noValidate onSubmit={submit} aria-labelledby="leaseFormTitle">
      <h2 id="leaseFormTitle" className="lease__h2">{L.formTitle}</h2>
      <div className="lease-form__grid">
        {L.fields.map((f) => (
          <div className="lease-field" key={f.name}>
            <input
              id={`ls-${f.name}`} name={f.name} type={f.type} autoComplete={f.auto} placeholder={f.label} aria-label={f.label}
              inputMode={f.name === 'area' ? 'decimal' : undefined}
              aria-invalid={errors[f.name] ? true : undefined} aria-describedby={`ls-${f.name}-err`}
            />
            <span className="field__error" id={`ls-${f.name}-err`}>{errors[f.name]}</span>
          </div>
        ))}
      </div>

      <label
        className={`lease-drop${drag ? ' is-over' : ''}`}
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); addFiles(e.dataTransfer.files); }}
      >
        <input type="file" multiple accept=".pdf,.png,.jpg,.jpeg" onChange={(e) => { addFiles(e.target.files); e.target.value = ''; }} />
        <Icon name="paperclip" />
        <b>{L.fileTitle}</b>
        <small>{L.fileHint}</small>
        {files.length > 0 && (
          <ul className="lease-drop__list">
            {files.map((f, i) => (
              <li key={`${f.name}-${i}`}>
                <span>{f.name}</span>
                <button type="button" aria-label={`${f.name} – sil`} onClick={(e) => { e.preventDefault(); setFiles((c) => c.filter((_, j) => j !== i)); }}>×</button>
              </li>
            ))}
          </ul>
        )}
      </label>
      {fileErr && <p className="field__error" role="alert">{fileErr}</p>}

      <button className="btn btn--primary lease-form__submit" type="submit"><Icon name="send" />{L.submit}</button>
    </form>
  );
}
