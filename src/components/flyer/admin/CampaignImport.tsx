'use client';

import { useRouter } from 'next/navigation';
import { useMemo, useRef, useState } from 'react';
import { Select } from '@/components/ui/Select';
import { FLYER_BRANDS, FLYER_PRODUCTS } from '@/data/flyer';
import { COLUMN_KEYS, COLUMNS, normalize, parseDates, parseRows, readSheet, REQUIRED, type Column, type Sheet } from '@/lib/flyer/excel';
import { discount, money, prettyName, uid } from '@/lib/flyer/format';
import { saveCampaign, useFlyerState } from '@/lib/flyer/store';
import { Ic, type IconName } from '../icons';
import { Card, Field, PageHead } from './AdminShell';
import { BranchPicker } from './BranchPicker';

const SAMPLE = 'HEFTESONU 27-29 NOYABR.xlsx';

function Stat({ icon, cls, n, label }: { icon: IconName; cls: string; n: number; label: string }) {
  return <div className="ra-istat"><Ic name={icon} size={18} className={cls} /><b className="rf-tab">{n}</b><span>{label}</span></div>;
}

export function CampaignImport() {
  const { branches } = useFlyerState();
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState('');
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [over, setOver] = useState(false);
  const [title, setTitle] = useState('Həftəsonu endirimləri');
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [ids, setIds] = useState<string[]>(() => branches.map((b) => b.id));
  const [tab, setTab] = useState<'all' | 'issues'>('all');

  const load = async (get: () => Promise<ArrayBuffer>, name: string) => {
    setBusy(true);
    setError('');
    try {
      const next = await readSheet(await get());
      if (!next.rows.length) throw new Error('Faylda məhsul sətri tapılmadı');
      const { date, market, branch } = next.mapping;
      const dates = parseDates(date === undefined ? '' : (next.rows[0][date] ?? '')) ?? parseDates(name);
      setStart(dates?.start ?? '');
      setEnd(dates?.end ?? '');
      // Market/Filial sütunu varsa – kampaniyanın filialları fayldan seçilir
      if (market !== undefined || branch !== undefined) {
        const found = new Set<string>();
        for (const r of next.rows) {
          const m = market === undefined ? '' : normalize(r[market] ?? '');
          const f = branch === undefined ? '' : normalize(r[branch] ?? '');
          if (!m && !f) continue;
          const brand = FLYER_BRANDS.find((b) => m && normalize(b.name).includes(m));
          branches.filter((b) => (!brand || b.brandId === brand.id) && (!f || normalize(b.name) === f)).forEach((b) => found.add(b.id));
        }
        if (found.size) setIds([...found]);
      }
      setSheet(next);
      setFile(name);
    } catch (e) {
      setError(e instanceof Error && /[əığşçöü]/i.test(e.message) ? e.message : 'Fayl oxunmadı – Excel və ya CSV faylı seçin');
    }
    setBusy(false);
  };
  const pick = (f?: File) => { if (f) void load(() => f.arrayBuffer(), f.name); };

  const rows = useMemo(() => (sheet ? parseRows(sheet) : []), [sheet]);
  const good = rows.flatMap((r) => (r.product ? [r.product] : []));
  const warned = rows.filter((r) => r.product && r.issues.length).length;
  const bad = rows.length - good.length;
  const missing = sheet ? REQUIRED.filter((c) => sheet.mapping[c] === undefined) : [];
  const datesOk = !!start && !!end && start <= end;
  const ready = !!sheet && !missing.length && good.length > 0 && datesOk && ids.length > 0 && !!title.trim();

  const create = () => {
    if (!ready) return;
    const id = uid('c-');
    saveCampaign({
      id, title: title.trim(), startDate: start, endDate: end, branchIds: ids, status: 'draft', createdAt: Date.now(),
      products: good.map((p) => ({ ...p, image: FLYER_PRODUCTS.find((x) => x.barcode === p.barcode)?.image }))
    });
    router.push(`/jurnal/admin/kampaniyalar/${id}?new=1`);
  };

  const head = <PageHead title="Excel-dən kampaniya" sub="Məhsulları faylla yüklə, yoxla, kampaniyanı yarat" />;

  if (!sheet) {
    return (
      <>
        {head}
        <Card className="is-pad is-lg">
          <button
            type="button"
            className={`ra-dropzone${over ? ' is-over' : ''}`}
            onClick={() => input.current?.click()}
            onDragOver={(e) => { e.preventDefault(); setOver(true); }}
            onDragLeave={() => setOver(false)}
            onDrop={(e) => { e.preventDefault(); setOver(false); pick(e.dataTransfer.files[0]); }}
          >
            {busy ? <Ic name="loader-circle" size={34} className="rf-spin rf-muted" /> : <Ic name="cloud-upload" size={38} className="rf-muted" />}
            <b>Excel faylını bura at və ya seç</b>
            <span>.xls, .xlsx, .csv · sütunlar avtomatik tanınır</span>
          </button>
          <input ref={input} type="file" accept=".xls,.xlsx,.csv" hidden onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ''; }} />
          {error && <div className="rf-error" role="alert">{error}</div>}
          <div className="ra-sample">
            <Ic name="file-spreadsheet" size={24} className="ra-green" />
            <div><b>{SAMPLE}</b><span>Nümunə fayl · 10 məhsul</span></div>
            <button type="button" className="ra-btn is-ghost" disabled={busy} onClick={() => void load(async () => (await fetch('/jurnal/numune-import.xlsx')).arrayBuffer(), SAMPLE)}>Nümunə ilə sına</button>
          </div>
          <p className="ra-text rf-mt-4">Tanınan sütunlar: <b>Barkod, Məhsul Kodu, Məhsul Adı, Yeni Satış Qiyməti, Aktiv Satış Qiyməti, Tarix</b> və ya <b>Name, Code, Barcode, Old Price, New Price, Market, Branch</b>.</p>
        </Card>
      </>
    );
  }

  const setColumn = (c: Column, v: string) => setSheet({ ...sheet, mapping: { ...sheet.mapping, [c]: v === '' ? undefined : Number(v) } });
  const options = [{ value: '', label: '— yoxdur —' }, ...sheet.headers.map((h, i) => ({ value: String(i), label: h || `Sütun ${i + 1}` }))];

  return (
    <>
      {head}
      <div className="ra-stack is-lg">
        <Card className="is-pad">
          <div className="ra-file">
            <Ic name="file-spreadsheet" size={24} className="ra-green" />
            <div><b className="ra-b">{file}</b><span className="ra-text">{rows.length} sətir oxundu</span></div>
            <button type="button" className="ra-btn is-ghost" onClick={() => setSheet(null)}>Başqa fayl</button>
          </div>
          <div className="ra-istats">
            <Stat icon="circle-check" cls="ra-green" n={good.length - warned} label="Hazır" />
            <Stat icon="triangle-alert" cls="ra-orange" n={warned} label="Xəbərdarlıq" />
            <Stat icon="circle-x" cls="ra-red" n={bad} label="Atılacaq" />
          </div>
        </Card>

        <Card className="is-pad">
          <div className="ra-b ra-mb">Sütun uyğunluğu</div>
          <div className="ra-grid4">
            {COLUMN_KEYS.map((c) => (
              <Field key={c} label={<>{COLUMNS[c]} {REQUIRED.includes(c) && <i className="ra-req">*</i>}</>}>
                <Select aria-label={COLUMNS[c]} aria-invalid={missing.includes(c)} value={sheet.mapping[c] === undefined ? '' : String(sheet.mapping[c])} onChange={(v) => setColumn(c, v)} options={options} />
              </Field>
            ))}
          </div>
          {sheet.mapping.market === undefined && sheet.mapping.branch === undefined && (
            <div className="ra-warn"><Ic name="triangle-alert" size={16} /> Faylda Market/Filial sütunu yoxdur — kampaniyanın filiallarını aşağıda seçin.</div>
          )}
        </Card>

        <Card className="is-pad">
          <div className="ra-b ra-mb">Kampaniya</div>
          <div className="ra-grid3">
            <Field label="Ad"><input className="ra-input" value={title} onChange={(e) => setTitle(e.target.value)} /></Field>
            <Field label="Başlayır"><input className="ra-input" type="date" value={start} onChange={(e) => setStart(e.target.value)} /></Field>
            <Field label="Bitir"><input className="ra-input" type="date" value={end} onChange={(e) => setEnd(e.target.value)} /></Field>
          </div>
          <div className="ra-field__label ra-mt">Filiallar ({ids.length})</div>
          <BranchPicker value={ids} onChange={setIds} />
        </Card>

        <Card className="is-clip">
          <div className="ra-tablebar is-split">
            <b className="ra-b">Məhsullar</b>
            <div className="ra-seg is-soft">
              {(['all', 'issues'] as const).map((t) => (
                <button key={t} type="button" aria-pressed={tab === t} className={tab === t ? 'is-active' : undefined} onClick={() => setTab(t)}>{t === 'all' ? 'Hamısı' : `Problemlər (${warned + bad})`}</button>
              ))}
            </div>
          </div>
          <div className="ra-scroll is-tall">
            <table className="ra-table is-sticky" style={{ minWidth: 640 }}>
              <thead><tr><th>Barkod</th><th>Məhsul</th><th className="is-r">Köhnə</th><th className="is-r">Yeni</th><th className="is-r">Endirim</th><th>Status</th></tr></thead>
              <tbody>
                {rows.map((r, i) => (tab === 'all' || r.issues.length > 0) && (
                  <tr key={i} className={!r.product ? 'is-bad' : r.issues.length ? 'is-warn' : undefined}>
                    <td className="ra-mono">{r.product?.barcode ?? '—'}</td>
                    <td><b>{r.product ? prettyName(r.product.name) : '—'}</b>{r.product && <div className="ra-small">{r.product.name}</div>}</td>
                    <td className="is-r rf-muted">{r.product && money(r.product.oldPrice)}</td>
                    <td className="is-r"><b>{r.product && money(r.product.newPrice)}</b></td>
                    <td className="is-r"><b>{r.product && `-${discount(r.product)}%`}</b></td>
                    <td>{r.issues.length ? <span className="ra-issue">{r.issues.join(', ')}</span> : <Ic name="circle-check" size={16} className="ra-green" />}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <div className="ra-savebar">
          {missing.length > 0 && <span>Məcburi sütun seçilməyib: {missing.map((c) => COLUMNS[c]).join(', ')}</span>}
          {!missing.length && !datesOk && <span>{start && end ? 'Bitmə tarixi başlamadan əvvəl ola bilməz' : 'Kampaniyanın tarixlərini seçin'}</span>}
          <button type="button" className="ra-btn" disabled={!ready} onClick={create}>{good.length} məhsulla qaralama yarat</button>
        </div>
      </div>
    </>
  );
}
