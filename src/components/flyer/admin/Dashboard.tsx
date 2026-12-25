/* eslint-disable @next/next/no-img-element -- şəkillər kiçik webp/png-dir və ya data:/blob: ünvanıdır, optimizasiya lazım deyil */
'use client';

import { useMemo, useState, type ReactNode } from 'react';
import { Select } from '@/components/ui/Select';
import { brandOf, FLYER_BRANDS, type FlyerBrandId } from '@/data/flyer';
import { dateRange, num, prettyName, share, shortDay } from '@/lib/flyer/format';
import { allEvents, campaignsOf, useFlyerState, type FlyerEvent, type FlyerState } from '@/lib/flyer/store';
import { Ic, type IconName } from '../icons';
import { Card, CardHead, PageHead } from './AdminShell';
import { HourChart, LineChart } from './Charts';

/** qrafik rəngləri brend rənglərindən fərqlidir: üç xətt bir-birindən aydın seçilməlidir */
const COLORS: Record<FlyerBrandId, string> = { grandmart: '#2a78d6', bolmart: '#eb6834', megastore: '#1baf7a' };
const BLUE = '#2a78d6';
const FUNNEL = ['#184f95', '#256abf', '#3987e5', '#6da7ec'];

interface Filter { campaign: string; brand: string; city: string; since: number }

function newRow() {
  return { scans: 0, devices: new Set<string>(), cart: 0, kassa: 0, ozio: 0, ref: 0 };
}
const getOr = <K, V>(m: Map<K, V>, k: K, make: () => V): V => {
  let v = m.get(k);
  if (v === undefined) { v = make(); m.set(k, v); }
  return v;
};

function summarize(s: FlyerState, f: Filter) {
  const branches = new Map(s.branches.map((b) => [b.id, b]));
  const campaigns = campaignsOf(s);
  const names = new Map(campaigns.flatMap((c) => c.products.map((p) => [p.id, p.name] as const)));
  const total = { ...newRow(), sessions: new Set<string>(), flyer: 0, verify: 0, refOk: 0, refRejected: 0 };
  const days = new Map<number, Record<string, number>>();
  const cities = new Map<string, number>();
  const hours = Array.from({ length: 24 }, (_, h) => ({ h, n: 0 }));
  const byBranch = new Map<string, ReturnType<typeof newRow>>();
  const byCampaign = new Map<string, ReturnType<typeof newRow>>();
  const products = new Map<string, number>();

  const count = (e: FlyerEvent) => {
    const b = branches.get(e.branchId);
    if (!b || e.t < f.since || (f.campaign !== 'all' && e.campaignId !== f.campaign) || (f.brand !== 'all' && b.brandId !== f.brand) || (f.city !== 'all' && b.city !== f.city)) return;
    const rows = [total, getOr(byBranch, e.branchId, newRow), getOr(byCampaign, e.campaignId, newRow)];
    const day = new Date(e.t).setHours(0, 0, 0, 0);
    switch (e.type) {
      case 'scan': {
        for (const r of rows) { r.scans++; r.devices.add(e.deviceId); if (e.source === 'ref') r.ref++; }
        const d = getOr(days, day, () => ({}) as Record<string, number>);
        d[b.brandId] = (d[b.brandId] ?? 0) + 1;
        cities.set(b.city, (cities.get(b.city) ?? 0) + 1);
        hours[new Date(e.t).getHours()].n++;
        break;
      }
      case 'cart_add': {
        const n = e.qty ?? 1;
        for (const r of rows) r.cart += n;
        total.sessions.add(`${e.deviceId}|${day}`);
        if (e.productId) products.set(e.productId, (products.get(e.productId) ?? 0) + n);
        break;
      }
      case 'kassa_qr': for (const r of rows) r.kassa++; break;
      case 'ozio_open': for (const r of rows) r.ozio++; break;
      case 'ref_scan': total.refOk++; break;
      case 'ref_rejected': total.refRejected++; break;
      case 'flyer_view': total.flyer++; break;
      case 'ozio_verify': total.verify++; break;
    }
  };
  for (const e of allEvents(s)) count(e);

  return {
    total,
    days: [...days].sort((a, b) => a[0] - b[0]).map(([t, values]) => ({ label: shortDay(t), values })),
    cities: [...cities].map(([name, n]) => ({ name, n })).sort((a, b) => b.n - a.n),
    hours: hours.slice(7),
    branches: [...byBranch].filter(([, r]) => r.scans > 0).map(([id, r]) => ({ b: branches.get(id)!, ...r, conv: share(r.kassa + r.ozio, r.scans), refShare: share(r.ref, r.scans) })),
    products: [...products].map(([id, n]) => ({ id, name: prettyName(names.get(id) ?? id), n })).sort((a, b) => b.n - a.n).slice(0, 8),
    campaigns: campaigns.filter((c) => byCampaign.get(c.id)?.scans).map((c) => ({ c, ...byCampaign.get(c.id)! })).sort((a, b) => b.c.startDate.localeCompare(a.c.startDate))
  };
}

type SortKey = 'scans' | 'cart' | 'conv' | 'refShare';
const PERIODS = [7, 14, 30, 0];

function Kpi({ icon, label, value, sub }: { icon: IconName; label: string; value: string; sub: string }) {
  return <Card className="ra-kpi"><div className="ra-kpi__label"><Ic name={icon} size={14} /> {label}</div><div className="ra-kpi__v rf-tab">{value}</div><div className="ra-small">{sub}</div></Card>;
}

function SortTh({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return <th className="is-r" aria-sort={active ? 'descending' : undefined}><button type="button" className={active ? 'is-active' : undefined} onClick={onClick}>{children} <Ic name="arrow-down-up" size={12} /></button></th>;
}

export function Dashboard() {
  const s = useFlyerState();
  const [f, setF] = useState<Filter>({ campaign: 'all', brand: 'all', city: 'all', since: 0 });
  const [period, setPeriod] = useState(0);
  const [sort, setSort] = useState<SortKey>('scans');
  const d = useMemo(() => summarize(s, f), [s, f]);
  const t = d.total;
  const cities = [...new Set(s.branches.map((b) => b.city))].sort((a, b) => a.localeCompare(b, 'az'));
  const brands = FLYER_BRANDS.filter((b) => f.brand === 'all' || b.id === f.brand);
  const rows = [...d.branches].sort((a, b) => b[sort] - a[sort]);
  const funnel = [
    { label: 'QR skan', n: t.scans }, { label: 'Səbət yaradıb', n: t.sessions.size },
    { label: 'Kassa QR', n: t.kassa }, { label: 'Ozio keçid', n: t.ozio }
  ];
  const maxCity = Math.max(1, ...d.cities.map((c) => c.n));
  const maxProduct = d.products[0]?.n ?? 1;
  const direct = share(t.scans - t.ref, t.scans);

  return (
    <>
      <PageHead title="Statistika" sub="Hansı kampaniyada, hansı filialda, nə qədər skan və nəticə" />
      <div className="ra-filters">
        <Select aria-label="Kampaniya" value={f.campaign} onChange={(campaign) => setF({ ...f, campaign })} options={[{ value: 'all', label: 'Bütün kampaniyalar' }, ...campaignsOf(s).map((c) => ({ value: c.id, label: `${c.title} · ${dateRange(c.startDate, c.endDate)}` }))]} />
        <Select aria-label="Brend" value={f.brand} onChange={(brand) => setF({ ...f, brand })} options={[{ value: 'all', label: 'Bütün brendlər' }, ...FLYER_BRANDS.map((b) => ({ value: b.id, label: b.name }))]} />
        <Select aria-label="Şəhər" value={f.city} onChange={(city) => setF({ ...f, city })} options={[{ value: 'all', label: 'Bütün şəhərlər' }, ...cities.map((c) => ({ value: c, label: c }))]} />
        <div className="ra-seg">
          {PERIODS.map((p) => (
            <button key={p} type="button" aria-pressed={period === p} className={period === p ? 'is-active' : undefined} onClick={() => { setPeriod(p); setF({ ...f, since: p ? Date.now() - p * 864e5 : 0 }); }}>{p ? `${p} gün` : 'Hamısı'}</button>
          ))}
        </div>
      </div>

      <div className="ra-kpis">
        <Kpi icon="scan-line" label="QR skan" value={num(t.scans)} sub={`${share(t.ref, t.scans)}% referal QR-dan`} />
        <Kpi icon="smartphone" label="Unikal cihaz" value={num(t.devices.size)} sub={`${t.devices.size ? (t.scans / t.devices.size).toFixed(2) : 0} skan / cihaz`} />
        <Kpi icon="shopping-cart" label="Səbətə əlavə" value={num(t.cart)} sub={`${share(t.sessions.size, t.scans)}% skan səbət yaradıb`} />
        <Kpi icon="qr-code" label="Kassa QR" value={num(t.kassa)} sub={`${share(t.kassa, t.scans)}% skandan`} />
        <Kpi icon="mouse-pointer-click" label="Ozio keçid" value={num(t.ozio)} sub={`${num(t.verify)} Ozio təsdiqi`} />
        <Kpi icon="coins" label="Referal xal" value={`${num(t.refOk * s.settings.pointsPerScan)} xal`} sub={`${num(t.refOk)} qəbul · ${num(t.refRejected)} rədd`} />
      </div>

      <div className="ra-dash">
        <Card className="is-pad is-two">
          <CardHead title="Günlük skanlar" sub="Brend üzrə">
            <div className="ra-legend">{brands.map((b) => <span key={b.id}><i style={{ background: COLORS[b.id] }} /><img src={b.logo} alt="" /> {b.name}</span>)}</div>
          </CardHead>
          {d.days.length ? <LineChart data={d.days} series={brands.map((b) => ({ id: b.id, name: b.name, color: COLORS[b.id] }))} /> : <div className="ra-none">Məlumat yoxdur</div>}
        </Card>
        <Card className="is-pad">
          <CardHead title="Konversiya" sub="Skandan nəticəyə" />
          {funnel.map((x, i) => (
            <div key={x.label} className="ra-funnel">
              <div className="ra-split"><b>{x.label}</b><span className="rf-tab"><b>{num(x.n)}</b> · {share(x.n, t.scans)}%</span></div>
              <span className="ra-bar is-thick"><i style={{ width: `${Math.min(100, Math.max(2, share(x.n, t.scans)))}%`, background: FUNNEL[i] }} /></span>
            </div>
          ))}
          <div className="ra-source">
            <div className="ra-split"><b>Skan mənbəyi</b><span className="rf-tab">Filial QR {direct}% · Referal {share(t.ref, t.scans)}%</span></div>
            <div className="ra-source__bar"><i style={{ width: `${direct}%`, background: BLUE }} /><i style={{ width: `${share(t.ref, t.scans)}%`, background: 'var(--ozio)' }} /></div>
          </div>
        </Card>
        <Card className="is-pad">
          <CardHead title="Şəhər / region" sub="Skan sayı" />
          {d.cities.map((c) => <div key={c.name} className="ra-city"><span>{c.name}</span><div><i style={{ width: `${(c.n / maxCity) * 100}%` }} /></div><small className="rf-tab">{num(c.n)}</small></div>)}
          {!d.cities.length && <div className="ra-text">Məlumat yoxdur</div>}
        </Card>
        <Card className="is-pad">
          <CardHead title="Saatlar üzrə" sub="Ən aktiv saatlar" />
          <HourChart data={d.hours} color={BLUE} />
        </Card>
        <Card className="is-pad">
          <CardHead title="Ən çox səbətə atılan" sub="Məhsul sayı" />
          {d.products.map((p) => <div key={p.id} className="ra-top"><div className="ra-split"><b className="ra-cut">{p.name}</b><b className="rf-tab">{num(p.n)}</b></div><span className="ra-bar"><i style={{ width: `${(p.n / maxProduct) * 100}%`, background: BLUE }} /></span></div>)}
          {!d.products.length && <div className="ra-text">Məlumat yoxdur</div>}
        </Card>
      </div>

      <Card className="is-clip ra-mt">
        <div className="ra-tablehead"><CardHead title="Filiallar üzrə" sub={`${rows.length} filial`} /></div>
        <div className="ra-scroll">
          <table className="ra-table" style={{ minWidth: 820 }}>
            <thead><tr>
              <th>Filial</th><th>Şəhər</th>
              <SortTh active={sort === 'scans'} onClick={() => setSort('scans')}>Skan</SortTh>
              <th className="is-r">Cihaz</th>
              <SortTh active={sort === 'cart'} onClick={() => setSort('cart')}>Səbət</SortTh>
              <th className="is-r">Kassa QR</th><th className="is-r">Ozio</th>
              <SortTh active={sort === 'conv'} onClick={() => setSort('conv')}>Konversiya</SortTh>
              <SortTh active={sort === 'refShare'} onClick={() => setSort('refShare')}>Referal payı</SortTh>
            </tr></thead>
            <tbody>
              {rows.map((r) => {
                const brand = brandOf(r.b.brandId);
                return (
                  <tr key={r.b.id}>
                    <td><span className="ra-brandname is-lg"><img src={brand.logo} alt="" /> {brand.name} · {r.b.name}</span></td>
                    <td className="rf-muted">{r.b.city}</td>
                    <td className="is-r"><b>{num(r.scans)}</b></td><td className="is-r">{num(r.devices.size)}</td><td className="is-r">{num(r.cart)}</td>
                    <td className="is-r">{num(r.kassa)}</td><td className="is-r">{num(r.ozio)}</td><td className="is-r"><b>{r.conv}%</b></td><td className="is-r">{r.refShare}%</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <Card className="is-clip ra-mt">
        <div className="ra-tablehead"><CardHead title="Kampaniyalar üzrə" sub="Müqayisə" /></div>
        <div className="ra-scroll">
          <table className="ra-table" style={{ minWidth: 640 }}>
            <thead><tr><th>Kampaniya</th><th className="is-r">Skan</th><th className="is-r">Cihaz</th><th className="is-r">Səbətə əlavə</th><th className="is-r">Kassa QR</th><th className="is-r">Ozio</th></tr></thead>
            <tbody>
              {d.campaigns.map((r) => (
                <tr key={r.c.id}>
                  <td><b>{r.c.title}</b><div className="ra-small">{dateRange(r.c.startDate, r.c.endDate)}</div></td>
                  <td className="is-r"><b>{num(r.scans)}</b></td><td className="is-r">{num(r.devices.size)}</td><td className="is-r">{num(r.cart)}</td><td className="is-r">{num(r.kassa)}</td><td className="is-r">{num(r.ozio)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      <p className="ra-small ra-mt">Demo: tarixçə nümunə məlumatdır, bu brauzerdə etdiyiniz skan/səbət hərəkətləri real vaxtda əlavə olunur.</p>
    </>
  );
}
