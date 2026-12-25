/* eslint-disable @next/next/no-img-element -- şəkillər kiçik webp/png-dir və ya data:/blob: ünvanıdır, optimizasiya lazım deyil */
'use client';

import { useMemo, useState } from 'react';
import { Select } from '@/components/ui/Select';
import { brandOf, branchUrlPath, FLYER_BRANDS, type FlyerBranch, type FlyerBrandId } from '@/data/flyer';
import { downloadUrl, qrCard, qrDataUrl } from '@/lib/flyer/canvas';
import { dateRange, num } from '@/lib/flyer/format';
import { activeCampaign, allEvents, deleteBranch, saveBranch, useFlyerState } from '@/lib/flyer/store';
import { Ic } from '../icons';
import { Sheet, useFlyerToast, useQr } from '../ui';
import { Card, Field, PageHead, SearchBox } from './AdminShell';

const linkOf = (id: string) => `${window.location.origin}${branchUrlPath(id)}`;
const CITIES = ['Bakı', 'Sumqayıt', 'Abşeron', 'Gəncə', 'Quba', 'Lənkəran', 'Şəki', 'Mingəçevir', 'Şamaxı'];
const PREFIX: Record<FlyerBrandId, string> = { grandmart: 'GM', bolmart: 'BM', megastore: 'MS' };
const LATIN: Record<string, string> = { ə: 'e', ı: 'i', ö: 'o', ü: 'u', ş: 's', ç: 'c', ğ: 'g' };
const slug = (t: string) => t.toLocaleLowerCase('az').replace(/[əıöüşçğ]/g, (c) => LATIN[c]).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function Qr({ id, color }: { id: string; color: string }) {
  const qr = useQr(linkOf(id), color, 360);
  return qr ? <img src={qr} alt="Filialın QR kodu" className="ra-branch__qr" /> : <span className="ra-branch__qr rf-skel" />;
}

export function Branches() {
  const s = useFlyerState();
  const { show, node } = useFlyerToast();
  const [edit, setEdit] = useState<FlyerBranch | null>(null);
  const [text, setText] = useState('');
  const [brand, setBrand] = useState('all');
  const [city, setCity] = useState('all');
  const [status, setStatus] = useState('all');
  const [sort, setSort] = useState('name');

  const scans = useMemo(() => {
    const m = new Map<string, number>();
    for (const e of allEvents(s)) if (e.type === 'scan') m.set(e.branchId, (m.get(e.branchId) ?? 0) + 1);
    return m;
  }, [s]);
  const cities = [...new Set(s.branches.map((b) => b.city))].sort((a, b) => a.localeCompare(b, 'az'));
  const q = text.trim().toLocaleLowerCase('az');
  const list = s.branches
    .filter((b) => {
      if ((brand !== 'all' && b.brandId !== brand) || (city !== 'all' && b.city !== city)) return false;
      if (status !== 'all' && (status === 'active') !== !!activeCampaign(b.id, s)) return false;
      return !q || [b.name, b.city, b.address, b.code, brandOf(b.brandId).name].some((x) => x.toLocaleLowerCase('az').includes(q));
    })
    .sort((a, b) => (sort === 'scans' ? (scans.get(b.id) ?? 0) - (scans.get(a.id) ?? 0) : a.name.localeCompare(b.name, 'az')));
  const filtered = brand !== 'all' || city !== 'all' || status !== 'all' || !!q;
  const clear = () => { setText(''); setBrand('all'); setCity('all'); setStatus('all'); };

  const savePng = async (b: FlyerBranch) => {
    const br = brandOf(b.brandId);
    const png = await qrCard({
      qr: await qrDataUrl(linkOf(b.id), br.theme.dark, 640),
      logo: br.logo,
      title: `${br.name} endirimləri`,
      subtitle: `${b.name} filialı`,
      code: 'Skan et · Endirimləri gör',
      color: br.theme.primary,
      footer: [b.address, b.city].filter(Boolean).join(', ')
    });
    downloadUrl(png, `QR-${b.code}.png`);
  };
  const copy = async (id: string) => {
    try {
      await navigator.clipboard.writeText(linkOf(id));
      show('Link kopyalandı');
    } catch { show('Link kopyalanmadı', 'err'); }
  };

  return (
    <>
      <PageHead title="Filiallar və QR kodlar" sub="Hər filialın sabit QR kodu var — kampaniya dəyişəndə QR eyni qalır, içindəki məhsullar yenilənir">
        <button type="button" className="ra-btn" onClick={() => setEdit({ id: '', brandId: 'grandmart', name: '', city: 'Bakı', address: '', code: '' })}>
          <Ic name="plus" size={17} /> Yeni filial
        </button>
      </PageHead>

      <div className="ra-filters">
        <SearchBox value={text} onChange={setText} placeholder="Filial, ünvan və ya kod" />
        <Select aria-label="Şəhər" value={city} onChange={setCity} options={[{ value: 'all', label: 'Bütün şəhərlər' }, ...cities.map((c) => ({ value: c, label: c }))]} />
        <Select aria-label="Status" value={status} onChange={setStatus} options={[{ value: 'all', label: 'Bütün statuslar' }, { value: 'active', label: 'Aktiv kampaniya var' }, { value: 'none', label: 'Kampaniya yoxdur' }]} />
        <Select aria-label="Sırala" value={sort} onChange={setSort} options={[{ value: 'name', label: 'Ada görə' }, { value: 'scans', label: 'Skan sayına görə' }]} />
        {filtered && <button type="button" className="ra-clear" onClick={clear}><Ic name="x" size={15} /> Təmizlə</button>}
      </div>
      <div className="ra-tabs">
        {[{ id: 'all', name: 'Hamısı', logo: '', color: 'var(--ink)' }, ...FLYER_BRANDS.map((b) => ({ id: b.id as string, name: b.name, logo: b.logo, color: b.theme.primary }))].map((t) => (
          <button key={t.id} type="button" aria-pressed={brand === t.id} className={brand === t.id ? 'is-active' : undefined} style={brand === t.id ? { background: t.color } : undefined} onClick={() => setBrand(t.id)}>
            {t.logo && <img src={t.logo} alt="" />} {t.name}
            <span className="rf-tab">{t.id === 'all' ? s.branches.length : s.branches.filter((b) => b.brandId === t.id).length}</span>
          </button>
        ))}
      </div>

      {!list.length && (
        <Card className="ra-none">
          <b className="ra-b">Filtrə uyğun filial tapılmadı</b>
          <button type="button" className="ra-btn is-ghost" onClick={clear}>Filtrləri təmizlə</button>
        </Card>
      )}
      {FLYER_BRANDS.map((b) => {
        const own = list.filter((x) => x.brandId === b.id);
        return own.length > 0 && (
          <section key={b.id} className="ra-section">
            <div className="ra-section__head"><img src={b.logo} alt="" /><h2>{b.name}</h2><span>{own.length} filial</span></div>
            <div className="ra-branches">
              {own.map((x) => {
                const c = activeCampaign(x.id, s);
                return (
                  <Card key={x.id} className="ra-branch">
                    <div className="ra-branch__box" style={{ background: b.theme.soft }}><Qr id={x.id} color={b.theme.dark} /></div>
                    <div className="ra-branch__info">
                      <div className="ra-branch__top">
                        <div>
                          <div className="ra-b ra-cut">{x.name}</div>
                          <div className="ra-branch__city"><Ic name="map-pin" size={12} /> {x.city} · {x.code}</div>
                        </div>
                        <button type="button" className="ra-icon" aria-label={`${x.name} – redaktə`} onClick={() => setEdit(x)}><Ic name="pencil" size={15} /></button>
                      </div>
                      <div className={`ra-branch__camp${c ? ' is-on' : ''}`}>{c ? `● ${c.title} · ${dateRange(c.startDate, c.endDate)}` : '○ Aktiv kampaniya yoxdur'}</div>
                      <div className="ra-branch__scan"><b className="rf-tab">{num(scans.get(x.id) ?? 0)}</b> skan (cəmi)</div>
                      <div className="ra-branch__btns">
                        <button type="button" className="ra-mini" onClick={() => void savePng(x)}><Ic name="download" size={13} /> PNG</button>
                        <button type="button" className="ra-mini" onClick={() => void copy(x.id)}><Ic name="copy" size={13} /> Link</button>
                        <a href={branchUrlPath(x.id)} target="_blank" rel="noreferrer" className="ra-mini"><Ic name="external-link" size={13} /> Aç</a>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          </section>
        );
      })}

      {edit && (
        <Sheet onClose={() => setEdit(null)} title={edit.id ? 'Filialı redaktə et' : 'Yeni filial'}>
          <BranchForm initial={edit} onDone={(msg) => { setEdit(null); show(msg); }} />
        </Sheet>
      )}
      {node}
    </>
  );
}

function BranchForm({ initial, onDone }: { initial: FlyerBranch; onDone: (msg: string) => void }) {
  const [b, setB] = useState(initial);
  const isNew = !initial.id;
  const valid = !!b.name.trim() && !!b.city.trim();
  const save = () => {
    if (!valid) return;
    const p = PREFIX[b.brandId];
    const name = slug(b.name);
    saveBranch({
      ...b,
      id: isNew ? `${p.toLowerCase()}-${name}-${Math.random().toString(36).slice(2, 5)}` : b.id,
      code: b.code || `${p}-${name.replace(/-/g, '').slice(0, 3).toUpperCase()}`,
      name: b.name.trim(),
      city: b.city.trim(),
      address: b.address.trim()
    });
    onDone(isNew ? 'Filial əlavə olundu — QR kodu hazırdır' : 'Yadda saxlanıldı');
  };
  return (
    <div className="ra-form">
      <Field label="Brend">
        <Select aria-label="Brend" disabled={!isNew} value={b.brandId} onChange={(v) => setB({ ...b, brandId: v as FlyerBrandId })} options={FLYER_BRANDS.map((x) => ({ value: x.id, label: x.name }))} />
      </Field>
      <Field label="Filial adı"><input className="ra-input" value={b.name} onChange={(e) => setB({ ...b, name: e.target.value })} placeholder="məs. Nərimanov" /></Field>
      <div>
        <Field label="Şəhər / region"><input className="ra-input" value={b.city} onChange={(e) => setB({ ...b, city: e.target.value })} /></Field>
        <div className="ra-suggest">
          {CITIES.map((c) => <button key={c} type="button" className={`ra-mini${b.city === c ? ' is-on' : ''}`} onClick={() => setB({ ...b, city: c })}>{c}</button>)}
        </div>
      </div>
      <Field label="Ünvan"><input className="ra-input" value={b.address} onChange={(e) => setB({ ...b, address: e.target.value })} /></Field>
      <div className="ra-form__foot">
        {!isNew && (
          <button
            type="button"
            className="ra-btn is-danger"
            aria-label="Filialı sil"
            onClick={() => { if (window.confirm('Filial silinsin? Onun QR kodu işləməyəcək.')) { deleteBranch(b.id); onDone('Filial silindi'); } }}
          >
            <Ic name="trash-2" size={16} />
          </button>
        )}
        <button type="button" className="ra-btn is-wide" disabled={!valid} onClick={save}>Yadda saxla</button>
      </div>
    </div>
  );
}
