/* eslint-disable @next/next/no-img-element -- şəkillər kiçik webp/png-dir və ya data:/blob: ünvanıdır, optimizasiya lazım deyil */
'use client';

import { useMemo, useState } from 'react';
import { brandOf } from '@/data/flyer';
import { dateTime, money, num } from '@/lib/flyer/format';
import { allEvents, randomId, scanReferral, useFlyerState, type Referral } from '@/lib/flyer/store';
import { Ic } from '../icons';
import { useFlyerToast } from '../ui';
import { Card, PageHead, SearchBox } from './AdminShell';

const mask = (p: string) => `${p.slice(0, 4)} ${p.slice(4, 6)} *** ** ${p.slice(-2)}`;
interface Stat { ok: number; rejected: number; lastDevice?: string }
const NONE: Stat = { ok: 0, rejected: 0 };

function Kpi({ label, value, warn }: { label: string; value: string; warn?: boolean }) {
  return <Card className="ra-kpi"><div className="ra-kpi__label">{label}</div><div className={`ra-kpi__v is-sm rf-tab${warn ? ' is-warn' : ''}`}>{value}</div></Card>;
}

export function Referrals() {
  const s = useFlyerState();
  const { show, node } = useFlyerToast();
  const [text, setText] = useState('');
  const per = s.settings.pointsPerScan;

  const stats = useMemo(() => {
    const m = new Map<string, Stat>();
    for (const e of allEvents(s)) {
      if (!e.ref || (e.type !== 'ref_scan' && e.type !== 'ref_rejected')) continue;
      const st = m.get(e.ref) ?? { ok: 0, rejected: 0 };
      if (e.type === 'ref_scan') { st.ok++; st.lastDevice = e.deviceId; } else st.rejected++;
      m.set(e.ref, st);
    }
    return m;
  }, [s]);
  const all = s.referrals.map((r) => ({ r, st: stats.get(r.code) ?? NONE }));
  const ok = all.reduce((n, x) => n + x.st.ok, 0);
  const rejected = all.reduce((n, x) => n + x.st.rejected, 0);
  const q = text.trim().toLocaleLowerCase('az');
  const rows = all
    .filter(({ r }) => !q || r.name.toLocaleLowerCase('az').includes(q) || r.code.toLowerCase().includes(text.trim().toLowerCase()) || r.phone.includes(q))
    .sort((a, b) => b.st.ok - a.st.ok);

  const fresh = (r: Referral) => {
    scanReferral(r.code, r.branchId, r.campaignId, `sim-${randomId()}`);
    show(`Yeni cihaz: qəbul olundu (+${per} xal)`);
  };
  /** son sayılmış cihazdan (yoxdursa – sahibin öz cihazından) təkrar skan: filtr rədd etməlidir */
  const again = (r: Referral, last?: string) => {
    const res = scanReferral(r.code, r.branchId, r.campaignId, last ?? r.deviceId, !!last);
    show(res === 'ok' ? 'Qəbul olundu' : res === 'self' ? 'Rədd edildi: sahibin öz cihazı' : 'Rədd edildi: bu cihaz artıq sayılıb', res === 'ok' ? 'ok' : 'err');
  };

  return (
    <>
      <PageHead title="Ozio xallar" sub="Xal QR sahibləri, toplanan xallar, Ozio balansına köçürmələr və fırıldaq filtri" />
      <div className="ra-kpis is-5">
        <Kpi label="QR sahibi" value={num(s.referrals.length)} />
        <Kpi label="Qəbul olunan skan" value={num(ok)} />
        <Kpi label="Toplanan xal" value={`${num(ok * per)} xal`} />
        <Kpi label="Ozio balansına köçürülüb" value={money(s.conversions.reduce((n, c) => n + c.azn, 0))} />
        <Kpi label="Filtrlə rədd edilən" value={num(rejected)} warn />
      </div>
      <div className="ra-info">
        <Ic name="shield-alert" size={18} />
        <div><b>Fırıldaq filtri:</b> hər referal QR üçün bir cihazdan yalnız ilk skan xal verir; QR sahibinin öz cihazından skan sayılmır. Aşağıdakı düymələrlə başqa telefonlardan gələn skanları simulyasiya edə bilərsiniz.</div>
      </div>
      <Card className="is-clip">
        <div className="ra-tablebar"><SearchBox value={text} onChange={setText} placeholder="Ad, nömrə və ya kod" /></div>
        <div className="ra-scroll">
          <table className="ra-table" style={{ minWidth: 860 }}>
            <thead><tr><th>İstifadəçi</th><th>Kod</th><th>Filial</th><th className="is-r">Skan</th><th className="is-r">Rədd</th><th className="is-r">Xal</th><th>Simulyasiya</th></tr></thead>
            <tbody>
              {rows.map(({ r, st }) => {
                const b = s.branches.find((x) => x.id === r.branchId);
                return (
                  <tr key={r.code}>
                    <td><b>{r.name}</b><div className="ra-small rf-tab">{mask(r.phone)} · {dateTime(r.createdAt)}</div></td>
                    <td className="ra-code">{r.code}</td>
                    <td><span className="ra-brandname">{b && <img src={brandOf(b.brandId).logo} alt="" />} {b?.name ?? '—'}</span></td>
                    <td className="is-r"><b>{num(st.ok)}</b></td>
                    <td className="is-r rf-muted">{num(st.rejected)}</td>
                    <td className="is-r"><b>{num(st.ok * per)} xal</b></td>
                    <td>
                      <div className="rf-row-gap">
                        <button type="button" className="ra-mini is-ozio" onClick={() => fresh(r)}><Ic name="smartphone" size={13} /> Yeni cihaz</button>
                        <button type="button" className="ra-mini" onClick={() => again(r, st.lastDevice)}><Ic name="repeat" size={13} /> Təkrar</button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!rows.length && <div className="ra-none">Heç nə tapılmadı</div>}
        </div>
      </Card>
      {node}
    </>
  );
}
