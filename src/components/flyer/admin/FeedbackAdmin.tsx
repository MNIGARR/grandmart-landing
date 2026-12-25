/* eslint-disable @next/next/no-img-element -- şəkillər kiçik webp/png-dir və ya data:/blob: ünvanıdır, optimizasiya lazım deyil */
'use client';

import { useState } from 'react';
import { Select } from '@/components/ui/Select';
import { brandOf } from '@/data/flyer';
import { dateTime, num } from '@/lib/flyer/format';
import { markFeedback, useFlyerState, type Attachment } from '@/lib/flyer/store';
import { Ic } from '../icons';
import { Sheet, useFile } from '../ui';
import { Card, PageHead } from './AdminShell';

function Stars({ n, size = 16 }: { n: number; size?: number }) {
  return <span className="ra-stars" role="img" aria-label={`${n} ulduz`}>{[1, 2, 3, 4, 5].map((i) => <Ic key={i} name="star" size={size} className={i <= n ? 'is-on' : undefined} />)}</span>;
}

function Thumb({ a, onOpen }: { a: Attachment; onOpen: () => void }) {
  const url = useFile(a.key);
  return (
    <button type="button" className="ra-thumb" onClick={onOpen} aria-label={a.name}>
      {url ? (a.kind === 'image' ? <img src={url} alt="" /> : <video src={url} muted playsInline />) : <Ic name="image" size={24} />}
      {a.kind === 'video' && <span>VIDEO</span>}
    </button>
  );
}

function Preview({ a }: { a: Attachment }) {
  const url = useFile(a.key);
  if (!url) return <div className="ra-none">Yüklənir…</div>;
  return <div className="ra-preview">{a.kind === 'image' ? <img src={url} alt="" /> : <video src={url} controls autoPlay playsInline />}</div>;
}

export function FeedbackAdmin() {
  const s = useFlyerState();
  const [branch, setBranch] = useState('all');
  const [rating, setRating] = useState(0);
  const [onlyNew, setOnlyNew] = useState(false);
  const [open, setOpen] = useState<Attachment | null>(null);

  const base = s.feedback.filter((f) => branch === 'all' || f.branchId === branch);
  const list = base.filter((f) => (!rating || f.rating === rating) && (!onlyNew || !f.seen)).sort((a, b) => b.t - a.t);
  const avg = base.length ? base.reduce((n, f) => n + f.rating, 0) / base.length : 0;
  const dist = [5, 4, 3, 2, 1].map((n) => ({ n, c: base.filter((f) => f.rating === n).length }));
  const max = Math.max(1, ...dist.map((d) => d.c));
  const fresh = base.filter((f) => !f.seen).length;

  return (
    <>
      <PageHead title="Müştəri məmnuniyyəti" sub="Müştərilərin ulduz, qeyd və şəkil/video ilə göndərdiyi rəylər" />
      <div className="ra-filters">
        <Select aria-label="Filial" value={branch} onChange={setBranch} options={[{ value: 'all', label: 'Bütün filiallar' }, ...s.branches.map((b) => ({ value: b.id, label: `${brandOf(b.brandId).name} · ${b.name}` }))]} />
        <div className="ra-seg">
          {[0, 5, 4, 3, 2, 1].map((n) => (
            <button key={n} type="button" aria-pressed={rating === n} className={rating === n ? 'is-active' : undefined} onClick={() => setRating(n)}>
              {n === 0 ? 'Hamısı' : <>{n} <Ic name="star" size={12} className="ra-fill" /></>}
            </button>
          ))}
        </div>
        <button type="button" aria-pressed={onlyNew} className={`ra-toggle${onlyNew ? ' is-active' : ''}`} onClick={() => setOnlyNew((v) => !v)}>Yalnız yeni ({fresh})</button>
      </div>
      <div className="ra-fbstats">
        <Card className="ra-kpi"><div className="ra-kpi__label">Orta qiymət</div><div className="rf-row-gap"><span className="ra-kpi__v rf-tab">{avg.toFixed(1)}</span><Stars n={Math.round(avg)} /></div></Card>
        <Card className="ra-kpi"><div className="ra-kpi__label">Rəy sayı</div><div className="ra-kpi__v rf-tab">{num(base.length)}</div><div className="ra-small">{fresh} yeni</div></Card>
        <Card className="ra-kpi"><div className="ra-kpi__label">Şəkil / video ilə</div><div className="ra-kpi__v rf-tab">{num(base.filter((f) => f.attachments.length).length)}</div></Card>
        <Card className="ra-kpi">
          <div className="ra-kpi__label">Paylanma</div>
          {dist.map((d) => (
            <button key={d.n} type="button" className="ra-dist" aria-label={`${d.n} ulduz: ${d.c} rəy`} onClick={() => setRating(rating === d.n ? 0 : d.n)}>
              <b>{d.n}★</b><span className="ra-bar is-amber"><i style={{ width: `${(d.c / max) * 100}%` }} /></span><small className="rf-tab">{d.c}</small>
            </button>
          ))}
        </Card>
      </div>
      <div className="ra-stack">
        {list.map((f) => {
          const b = s.branches.find((x) => x.id === f.branchId);
          return (
            <Card key={f.id} className={`ra-fb${f.seen ? '' : ' is-new'}`}>
              <div className="ra-fb__top">
                <Stars n={f.rating} />
                <span className="ra-brandname">{b && <img src={brandOf(b.brandId).logo} alt="" />} {b ? `${brandOf(b.brandId).name} · ${b.name}` : '—'}</span>
                <span className="ra-small">{dateTime(f.t)}</span>
                {!f.seen && <span className="ra-badge is-amber">Yeni</span>}
                <button type="button" className={`ra-mini${f.seen ? '' : ' is-dark'}`} onClick={() => markFeedback(f.id, !f.seen)}><Ic name="check" size={13} /> {f.seen ? 'Baxılıb' : 'Baxıldı et'}</button>
              </div>
              {f.note ? <p>{f.note}</p> : <p className="is-empty"><Ic name="message-square-text" size={14} /> Qeyd yazılmayıb</p>}
              {f.attachments.length > 0 && <div className="ra-thumbs">{f.attachments.map((a) => <Thumb key={a.key} a={a} onOpen={() => setOpen(a)} />)}</div>}
            </Card>
          );
        })}
        {!list.length && <Card className="ra-none">Bu süzgəcə uyğun rəy yoxdur</Card>}
      </div>
      {open && <Sheet onClose={() => setOpen(null)} title={open.name} wide><Preview a={open} /></Sheet>}
    </>
  );
}
