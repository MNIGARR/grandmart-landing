/* eslint-disable @next/next/no-img-element -- şəkillər kiçik webp/png-dir və ya data:/blob: ünvanıdır, optimizasiya lazım deyil */
'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { brandOf, branchUrlPath, type FlyerCampaign, type FlyerProduct } from '@/data/flyer';
import { deleteFile, saveFile, shrinkImage } from '@/lib/flyer/files';
import { dateRange, discount, money, prettyName, uid } from '@/lib/flyer/format';
import { campaignsOf, conflictsOf, deleteCampaign, patchCampaign, publishCampaign, unpublishCampaign, useFlyerState } from '@/lib/flyer/store';
import { Ic } from '../icons';
import { ProductImage, Sheet, useFlyerToast } from '../ui';
import { Card, Field, PageHead, SearchBox } from './AdminShell';
import { BranchPicker } from './BranchPicker';
import { STATUS } from './Campaigns';

export function CampaignEdit({ id, isNew }: { id: string; isNew: boolean }) {
  const campaign = campaignsOf(useFlyerState()).find((c) => c.id === id);
  if (!campaign) return <div className="ra-text">Kampaniya tapılmadı. <Link href="/jurnal/admin/kampaniyalar" className="ra-link">Siyahıya qayıt</Link></div>;
  return <Editor c={campaign} isNew={isNew} />;
}

function Editor({ c, isNew }: { c: FlyerCampaign; isNew: boolean }) {
  const s = useFlyerState();
  const router = useRouter();
  const { show, node } = useFlyerToast();
  const [text, setText] = useState('');
  const [dialog, setDialog] = useState<'branches' | 'publish' | null>(null);
  const [busy, setBusy] = useState(false);
  const bulk = useRef<HTMLInputElement>(null);
  const pdf = useRef<HTMLInputElement>(null);

  const q = text.trim().toLocaleLowerCase('az');
  const list = c.products.filter((p) => !q || prettyName(p.name).toLocaleLowerCase('az').includes(q) || p.name.toLowerCase().includes(text.trim().toLowerCase()) || p.barcode.includes(q));
  const withImage = c.products.filter((p) => p.imageKey || p.image).length;
  const hasPdf = !!c.flyerKey;
  const first = s.branches.find((b) => c.branchIds.includes(b.id));
  const conflicts = conflictsOf(c, s);

  const patch = (p: Partial<FlyerCampaign>) => patchCampaign(c.id, () => p);
  const patchProducts = (map: ReadonlyMap<string, Partial<FlyerProduct>>) =>
    patchCampaign(c.id, (x) => ({ products: x.products.map((p) => (map.has(p.id) ? { ...p, ...map.get(p.id) } : p)) }));
  const drop = (key?: string) => { if (key) void deleteFile(key).catch(() => {}); };

  /** şəkilləri kiçildib saxlayır; oxunmayan fayl qalanlarını dayandırmır */
  const setImages = async (pairs: { p: FlyerProduct; file: File }[]) => {
    const done = new Map<string, Partial<FlyerProduct>>();
    for (const { p, file } of pairs) {
      try {
        const key = `img:${c.id}:${p.id}:${uid()}`;
        await saveFile(key, await shrinkImage(file, 640));
        done.set(p.id, { imageKey: key });
        drop(p.imageKey);
      } catch { /* şəkil deyil və ya zədəlidir */ }
    }
    patchProducts(done);
    return done.size;
  };
  const uploadOne = async (p: FlyerProduct, file: File) => { if (!(await setImages([{ p, file }]))) show('Şəkil oxunmadı', 'err'); };
  const uploadBulk = async (files: File[]) => {
    if (!files.length) return;
    setBusy(true);
    const n = await setImages(files.flatMap((file) => {
      const name = file.name.replace(/\.[^.]+$/, '').trim();
      const p = c.products.find((x) => x.barcode === name || (x.code && x.code === name));
      return p ? [{ p, file }] : [];
    }));
    setBusy(false);
    show(`${n} / ${files.length} şəkil barkoda görə uyğunlaşdırıldı`, n ? 'ok' : 'err');
  };
  const uploadPdf = async (file?: File) => {
    if (!file) return;
    // uzantıya yox, məzmuna baxılır: PDF "%PDF-" ilə başlayır
    if (!(await file.slice(0, 1024).text()).includes('%PDF-')) return show('Yalnız PDF faylı yükləmək olar', 'err');
    try {
      const key = `pdf:${c.id}:${uid()}`;
      await saveFile(key, file.type === 'application/pdf' ? file : new Blob([file], { type: 'application/pdf' }));
      drop(c.flyerKey);
      patch({ flyerKey: key, flyerName: file.name });
      show('PDF flayer əlavə olundu');
    } catch { show('Fayl saxlanmadı – brauzerin yaddaşı dolu ola bilər', 'err'); }
  };
  const publish = () => {
    if (!hasPdf) return show('Əvvəlcə PDF flayeri yükləyin', 'err');
    publishCampaign(c.id);
    setDialog(null);
    show(`Yayımlandı — ${c.branchIds.length} filialın QR kodu artıq bu kampaniyanı göstərir`);
  };
  const remove = () => {
    if (!window.confirm('Kampaniya silinsin?')) return;
    drop(c.flyerKey);
    c.products.forEach((p) => drop(p.imageKey));
    router.push('/jurnal/admin/kampaniyalar');
    deleteCampaign(c.id);
  };

  return (
    <>
      <Link href="/jurnal/admin/kampaniyalar" className="ra-back"><Ic name="arrow-left" size={15} /> Kampaniyalar</Link>
      <PageHead title={c.title} sub={`${dateRange(c.startDate, c.endDate)} · ${c.products.length} məhsul`}>
        <span className={`ra-badge is-big ${STATUS[c.status].cls}`}>{STATUS[c.status].label}</span>
        {first && <a href={branchUrlPath(first.id)} target="_blank" rel="noreferrer" className="ra-btn is-ghost"><Ic name="eye" size={16} /> Bax</a>}
        {c.status === 'published'
          ? <button type="button" className="ra-btn is-ghost" onClick={() => unpublishCampaign(c.id)}><Ic name="undo-2" size={16} /> Yayımdan çıxar</button>
          : <button type="button" className="ra-btn" disabled={!c.branchIds.length || !c.products.length} onClick={() => setDialog('publish')}><Ic name="rocket" size={16} /> Yayımla</button>}
      </PageHead>

      {isNew && c.status === 'draft' && (
        <div className="ra-note is-green"><Ic name="check" size={18} /><div><b>Qaralama yaradıldı.</b> İndi məhsul şəkillərini və <b>PDF flayeri</b> əlavə edin, sonra <b>Yayımla</b> düyməsini basın. PDF olmadan kampaniya yayımlanmır.</div></div>
      )}
      {c.status === 'published' && !hasPdf && (
        <div className="ra-note is-amber">
          <Ic name="triangle-alert" size={18} />
          <div>Bu kampaniya <b>PDF flayersiz</b> yayımdadır. Müştərilər hələlik avtomatik rəqəmsal flayer görür — PDF-i yükləyin.</div>
          <button type="button" className="ra-btn is-ghost" onClick={() => pdf.current?.click()}><Ic name="upload" size={16} /> PDF yüklə</button>
        </div>
      )}

      <div className="ra-steps">
        <Step done label="Excel import" sub={`${c.products.length} məhsul`} />
        <Step done={withImage === c.products.length} partial={withImage > 0} label="Şəkillər" sub={`${withImage} / ${c.products.length}`} />
        <Step done={hasPdf} required label="PDF flayer" sub={c.flyerName ?? 'məcburidir · yüklənməyib'} />
        <Step done={c.status === 'published'} label="Yayım" sub={`${c.branchIds.length} filial`} />
      </div>

      <div className="ra-edit">
        <Card className="is-clip">
          <div className="ra-tablebar">
            <SearchBox value={text} onChange={setText} placeholder="Ad və ya barkod" />
            <button type="button" className="ra-btn is-ghost" disabled={busy} onClick={() => bulk.current?.click()}>
              <Ic name={busy ? 'loader-circle' : 'images'} size={16} className={busy ? 'rf-spin' : undefined} /> Toplu şəkil (barkod adı ilə)
            </button>
            <input ref={bulk} type="file" multiple accept="image/*" hidden onChange={(e) => { void uploadBulk(Array.from(e.target.files ?? [])); e.target.value = ''; }} />
          </div>
          <ul className="ra-products">
            {list.map((p) => (
              <ProductRow
                key={p.id}
                p={p}
                onImage={(f) => void uploadOne(p, f)}
                onRemoveImage={() => { patchProducts(new Map([[p.id, { imageKey: undefined }]])); drop(p.imageKey); }}
                onPrice={(newPrice) => patchProducts(new Map([[p.id, { newPrice }]]))}
              />
            ))}
          </ul>
          {!list.length && <div className="ra-none">Heç nə tapılmadı</div>}
        </Card>

        <div className="ra-stack is-lg">
          <Card className={`is-pad${hasPdf ? '' : ' is-need'}`}>
            <div className="ra-b rf-row-gap ra-mb"><Ic name="file-text" size={17} /> PDF flayer {!hasPdf && <span className="ra-must">məcburi</span>}</div>
            {hasPdf ? (
              <div className="ra-pdf">
                <span>PDF</span>
                <b className="ra-cut">{c.flyerName}</b>
                <button type="button" className="ra-icon" aria-label="PDF-i sil" onClick={() => { patch({ flyerKey: undefined, flyerName: undefined }); drop(c.flyerKey); }}><Ic name="x" size={16} /></button>
              </div>
            ) : <button type="button" className="ra-pdfadd" onClick={() => pdf.current?.click()}><Ic name="upload" size={20} /> PDF yüklə</button>}
            <input ref={pdf} type="file" accept="application/pdf,.pdf" hidden onChange={(e) => { void uploadPdf(e.target.files?.[0]); e.target.value = ''; }} />
            <p className="ra-small rf-mt-3">Qaralamanı PDF-siz saxlamaq olar, amma yayımlamaq üçün PDF flayer məcburidir.</p>
          </Card>
          <Card className="is-pad">
            <div className="ra-b ra-mb">Məlumat</div>
            <Field label="Ad"><input className="ra-input" value={c.title} onChange={(e) => patch({ title: e.target.value })} /></Field>
            <div className="ra-dates">
              <Field label="Başlayır"><input className="ra-input" type="date" value={c.startDate} max={c.endDate} onChange={(e) => { if (e.target.value) patch({ startDate: e.target.value }); }} /></Field>
              <Field label="Bitir"><input className="ra-input" type="date" value={c.endDate} min={c.startDate} onChange={(e) => { if (e.target.value) patch({ endDate: e.target.value }); }} /></Field>
            </div>
          </Card>
          <Card className="is-pad">
            <div className="ra-split ra-mb"><b className="ra-b">Filiallar ({c.branchIds.length})</b><button type="button" className="ra-link" onClick={() => setDialog('branches')}>Dəyiş</button></div>
            <div className="ra-tags">{s.branches.filter((b) => c.branchIds.includes(b.id)).map((b) => <span key={b.id}><img src={brandOf(b.brandId).logo} alt="" /> {b.name}</span>)}</div>
          </Card>
          <button type="button" className="ra-btn is-danger is-wide" onClick={remove}><Ic name="trash-2" size={16} /> Kampaniyanı sil</button>
        </div>
      </div>

      {dialog === 'branches' && (
        <Sheet onClose={() => setDialog(null)} title="Filialları seç" wide>
          <div className="ra-form">
            <BranchPicker value={c.branchIds} onChange={(branchIds) => patch({ branchIds })} />
            <button type="button" className="ra-btn is-wide" onClick={() => setDialog(null)}>Hazır</button>
          </div>
        </Sheet>
      )}
      {dialog === 'publish' && (
        <Sheet onClose={() => setDialog(null)} title="Kampaniyanı yayımla">
          <div className="ra-form is-text">
            <p><b>{c.branchIds.length} filialın</b> QR kodu bu kampaniyanı göstərəcək. QR kodlar dəyişmir — yenidən çap lazım deyil.</p>
            {conflicts.length > 0 && (
              <div className="ra-box is-amber">
                Hər filialda bir aktiv kampaniya olur. Bu filiallarda hazırkı kampaniya əvəz olunacaq:
                <ul>{conflicts.map((x) => <li key={x.id}>{x.title} ({dateRange(x.startDate, x.endDate)})</li>)}</ul>
              </div>
            )}
            {hasPdf
              ? <div className="ra-box is-green"><div className="rf-row-gap"><Ic name="check" size={16} /> PDF flayer: <span className="ra-cut">{c.flyerName}</span></div></div>
              : (
                <div className="ra-box is-rose">
                  <b className="rf-row-gap"><Ic name="triangle-alert" size={16} /> PDF flayer yüklənməyib</b>
                  <p>Kampaniyanı yayımlamaq üçün endirim flayerinin PDF faylını yükləyin.</p>
                  <button type="button" className="ra-btn is-ghost" onClick={() => pdf.current?.click()}><Ic name="upload" size={15} /> PDF yüklə</button>
                </div>
              )}
            {withImage < c.products.length && <p className="ra-text">{c.products.length - withImage} məhsulun şəkli yoxdur — kateqoriya ikonu göstəriləcək.</p>}
            <div className="ra-form__foot">
              <button type="button" className="ra-btn is-ghost is-wide" onClick={() => setDialog(null)}>Ləğv et</button>
              <button type="button" className="ra-btn is-wide" disabled={!hasPdf} title={hasPdf ? undefined : 'Əvvəlcə PDF yükləyin'} onClick={publish}><Ic name="rocket" size={16} /> Yayımla</button>
            </div>
          </div>
        </Sheet>
      )}
      {node}
    </>
  );
}

function Step({ done, partial, required, label, sub }: { done: boolean; partial?: boolean; required?: boolean; label: string; sub: string }) {
  const need = !!required && !done;
  return (
    <div className={`ra-step${done ? ' is-done' : need ? ' is-need' : partial ? ' is-part' : ''}`}>
      <span className="ra-step__ico">{done ? <Ic name="check" size={16} strokeWidth={3} /> : need ? <Ic name="triangle-alert" size={15} /> : <i />}</span>
      <div><b>{label}</b><small className="ra-cut">{sub}</small></div>
    </div>
  );
}

function ProductRow({ p, onImage, onRemoveImage, onPrice }: { p: FlyerProduct; onImage: (f: File) => void; onRemoveImage: () => void; onPrice: (n: number) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [price, setPrice] = useState(p.newPrice.toFixed(2));
  const commit = () => {
    const n = Math.round(parseFloat(price.replace(',', '.')) * 100) / 100;
    if (n > 0) { onPrice(n); setPrice(n.toFixed(2)); } else setPrice(p.newPrice.toFixed(2));
  };
  return (
    <li>
      <button type="button" className="ra-prod__img" title="Şəkil yüklə" aria-label={`${prettyName(p.name)} – şəkil yüklə`} onClick={() => input.current?.click()}>
        <ProductImage product={p} compact />
        <span><Ic name="image-plus" size={18} /></span>
      </button>
      <input ref={input} type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) onImage(f); e.target.value = ''; }} />
      <div className="ra-prod__txt"><b className="ra-cut">{prettyName(p.name)}</b><div className="ra-mono ra-cut">{[p.barcode, p.code].filter(Boolean).join(' · ')}</div></div>
      {p.imageKey && <button type="button" className="ra-prod__del" onClick={onRemoveImage}>şəkli sil</button>}
      <s className="rf-tab">{money(p.oldPrice)}</s>
      <input className="ra-price rf-tab" value={price} inputMode="decimal" aria-label={`${prettyName(p.name)} – yeni qiymət`} onChange={(e) => setPrice(e.target.value)} onBlur={commit} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }} />
      <em className="rf-tab">-{discount(p)}%</em>
    </li>
  );
}
