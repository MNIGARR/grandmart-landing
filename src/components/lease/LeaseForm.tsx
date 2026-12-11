'use client';

import { useRef, useState } from 'react';
import { useToast } from '@/components/providers/ToastProvider';
import { Icon } from '@/components/ui/Icon';
import { Req } from '@/components/ui/Req';
import { Select } from '@/components/ui/Select';
import { LEASE as L, PLACES } from '@/data/lease';

const OK_TYPES = ['application/pdf', 'image/png', 'image/jpeg'];
const MAX = 10 * 1024 * 1024;
/** küçə siyahısındakı "özüm yazacam" seçiminin dəyəri */
const OTHER = '__other';
const opts = (list: string[]) => list.map((v) => ({ value: v, label: v }));
type PlaceKey = 'city' | 'district' | 'street';
const EMPTY_PLACE: Record<PlaceKey, string> = { city: '', district: '', street: '' };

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
  // şəhər → rayon → küçə: yuxarıdakı dəyişəndə aşağıdakılar sıfırlanır
  const [place, setPlace] = useState(EMPTY_PLACE);
  const pickPlace = (name: PlaceKey, v: string) => {
    setPlace((p) => (name === 'city' ? { city: v, district: '', street: '' } : name === 'district' ? { ...p, district: v, street: '' } : { ...p, street: v }));
    setErrors((e) => ({ ...e, [name]: '' }));
    // "özüm yazacam" seçiləndə kursor dərhal yazı sahəsinə keçir
    if (v === OTHER) requestAnimationFrame(() => document.getElementById(`ls-${name}`)?.focus());
  };
  const placeOptions = (name: PlaceKey) => {
    if (name === 'city') return opts(Object.keys(PLACES));
    if (name === 'district') return place.city ? opts(Object.keys(PLACES[place.city])) : [];
    return [...(place.city && place.district ? opts(PLACES[place.city][place.district]) : []), { value: OTHER, label: L.streetOther }];
  };
  /** üst sahə seçilməyibsə siyahı bağlıdır və bunu deyir */
  const placeHint = (name: PlaceKey) => (name === 'district' && !place.city ? L.pickCityFirst : name === 'street' && !place.district ? L.pickDistrictFirst : '');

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
    if (first) { document.getElementById(`ls-${first}`)?.focus(); return; }
    toast(L.sent, 'success', '✓', 5000);
    form.reset();
    setFiles([]);
    setPlace(EMPTY_PLACE);
  };

  return (
    <form className="lease-form" id="muraciet" ref={formRef} noValidate onSubmit={submit} aria-labelledby="leaseFormTitle">
      <h2 id="leaseFormTitle" className="lease__h2">{L.formTitle}</h2>
      <div className="lease-form__grid">
        {L.fields.map((f) => (
          <div className="lease-field" key={f.name}>
            <label htmlFor={f.type === 'select' && place[f.name as PlaceKey] === OTHER ? `ls-${f.name}-pick` : `ls-${f.name}`}>{f.label}<Req /></label>
            {f.type === 'select' ? (() => {
              const key = f.name as PlaceKey, v = place[key], other = v === OTHER;
              return (
                <>
                  <Select
                    id={other ? `ls-${f.name}-pick` : `ls-${f.name}`} aria-required aria-describedby={`ls-${f.name}-err`}
                    placeholder={placeHint(key) || L.selectPh} disabled={!!placeHint(key)}
                    value={v} options={placeOptions(key)} onChange={(nv) => pickPlace(key, nv)}
                    aria-invalid={errors[f.name] && !other ? true : undefined}
                  />
                  {other ? (
                    <input
                      className="lease-field__other" id={`ls-${f.name}`} name={f.name} type="text" autoComplete="address-line1"
                      placeholder={L.streetOtherPh} aria-label={L.streetOtherPh}
                      aria-invalid={errors[f.name] ? true : undefined} aria-describedby={`ls-${f.name}-err`}
                    />
                  ) : <input type="hidden" name={f.name} value={v} />}
                </>
              );
            })() : (
              <input
                id={`ls-${f.name}`} name={f.name} type={f.type} autoComplete={f.auto} required
                inputMode={f.name === 'area' ? 'decimal' : undefined}
                aria-invalid={errors[f.name] ? true : undefined} aria-describedby={`ls-${f.name}-err`}
              />
            )}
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
