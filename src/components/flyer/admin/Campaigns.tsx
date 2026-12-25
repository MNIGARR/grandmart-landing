'use client';

import Link from 'next/link';
import { useMemo } from 'react';
import type { CampaignStatus } from '@/data/flyer';
import { dateRange, num } from '@/lib/flyer/format';
import { allEvents, campaignsOf, useFlyerState } from '@/lib/flyer/store';
import { Ic } from '../icons';
import { Card, PageHead } from './AdminShell';

export const STATUS: Record<CampaignStatus, { label: string; cls: string }> = {
  draft: { label: 'Qaralama', cls: 'is-amber' },
  published: { label: 'Yayımda', cls: 'is-green' },
  archived: { label: 'Arxiv', cls: 'is-gray' }
};

export function Campaigns() {
  const s = useFlyerState();
  const scans = useMemo(() => {
    const m = new Map<string, number>();
    for (const e of allEvents(s)) if (e.type === 'scan') m.set(e.campaignId, (m.get(e.campaignId) ?? 0) + 1);
    return m;
  }, [s]);
  const list = [...campaignsOf(s)].sort((a, b) => b.startDate.localeCompare(a.startDate));

  return (
    <>
      <PageHead title="Kampaniyalar" sub="Excel ilə import, şəkil və flayer əlavə et, yayımla">
        <Link href="/jurnal/admin/kampaniyalar/yeni" className="ra-btn"><Ic name="file-spreadsheet" size={17} /> Excel-dən yeni kampaniya</Link>
      </PageHead>
      <Card className="ra-list">
        {list.map((c) => (
          <Link key={c.id} href={`/jurnal/admin/kampaniyalar/${c.id}`} className="ra-camp">
            <div className="ra-camp__main">
              <div className="rf-row-gap"><b className="ra-b">{c.title}</b><span className={`ra-badge ${STATUS[c.status].cls}`}>{STATUS[c.status].label}</span></div>
              <div className="ra-camp__date">{dateRange(c.startDate, c.endDate)}</div>
            </div>
            <span className="ra-meta"><Ic name="store" size={14} className="rf-muted" /> {c.branchIds.length} filial</span>
            <span className="ra-meta">{c.products.length} məhsul · {c.products.filter((p) => p.imageKey || p.image).length} şəkil</span>
            <span className={`ra-meta${!c.flyerKey && c.status !== 'archived' ? ' is-warn' : ''}`}><Ic name="file-text" size={14} /> {c.flyerKey ? 'PDF var' : 'PDF yoxdur'}</span>
            <span className="ra-camp__scan"><b className="rf-tab">{num(scans.get(c.id) ?? 0)}</b><small>skan</small></span>
            <Ic name="chevron-right" size={18} className="rf-muted" />
          </Link>
        ))}
        {!list.length && <div className="ra-none">Hələ kampaniya yoxdur</div>}
      </Card>
    </>
  );
}
