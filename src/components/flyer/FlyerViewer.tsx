/* eslint-disable @next/next/no-img-element -- şəkillər kiçik webp/png-dir və ya data:/blob: ünvanıdır, optimizasiya lazım deyil */
'use client';

import { useEffect, useState } from 'react';
import { branchUrlPath, heroDir, type FlyerBranch, type FlyerBrand, type FlyerCampaign } from '@/data/flyer';
import { loadFile } from '@/lib/flyer/files';
import { renderFlyerPages } from '@/lib/flyer/canvas';
import { dateRange, discount, money, prettyName } from '@/lib/flyer/format';
import { canvasesToPdf, flyerFileName } from '@/lib/flyer/pdf';
import { Ic } from './icons';
import { Deco, ProductImage, Spinner, useModalLock, useQr } from './ui';

/** Hazırlanmış PDF yadda saxlanır: təkrar açılışda yenidən çəkilmir */
let cached: { key: string; blob: Blob } | null = null;

/** Yerli şəbəkədə /api/download yoxdur (və ya lazım deyil) – fayl birbaşa yüklənir */
const isLocal = () => /^(localhost|127\.|192\.168\.|10\.)/.test(location.hostname);

function readBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).split(',')[1] ?? '');
    r.onerror = reject;
    r.readAsDataURL(blob);
  });
}

function BranchQr({ branch }: { branch: FlyerBranch }) {
  const qr = useQr(`${location.origin}${branchUrlPath(branch.id)}`, '#101828', 360);
  return qr ? <img src={qr} alt={`${branch.name} QR`} className="rf-viewer__qr" /> : <div className="rf-viewer__qr rf-skel" />;
}

interface Props { onClose: () => void; brand: FlyerBrand; branch: FlyerBranch; campaign: FlyerCampaign }

/** "Flayerə bax": çap flayerinin ekran variantı + A4 PDF (yüklə / paylaş) */
export function FlyerViewer({ onClose, brand, branch, campaign }: Props) {
  const key = `${branch.id}|${campaign.id}|${campaign.products.map((p) => p.id + p.newPrice + (p.imageKey ?? '')).join(',')}|${campaign.flyerKey ?? ''}`;
  const [pdf, setPdf] = useState<Blob | null>(() => (cached?.key === key ? cached.blob : null));
  const [sending, setSending] = useState(false);
  const fileName = flyerFileName(brand.name, branch.name, campaign.startDate);
  const items = [...campaign.products].sort((a, b) => discount(b) - discount(a));
  const top = items.reduce((m, p) => Math.max(m, discount(p)), 0);
  const t = brand.theme;
  useModalLock(onClose);

  useEffect(() => {
    if (pdf) return;
    let on = true;
    (async () => {
      // marketinqin yüklədiyi hazır PDF varsa – o, yoxdursa – məhsullardan avtomatik yaradılan
      const uploaded = campaign.flyerKey ? await loadFile(campaign.flyerKey).catch(() => undefined) : undefined;
      if (uploaded) {
        if (on) setPdf(uploaded);
        return;
      }
      const pages = await renderFlyerPages(brand, branch, campaign, `${location.origin}${branchUrlPath(branch.id)}`);
      const blob = await canvasesToPdf(pages, `${brand.name} ${branch.name} — ${campaign.title}`);
      cached = { key, blob };
      if (on) setPdf(blob);
    })().catch(() => {});
    return () => { on = false; };
  }, [pdf, key, brand, branch, campaign]);

  const download = async () => {
    if (!pdf) return;
    if (isLocal() || pdf.size > 3_200_000) {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(pdf);
      a.download = fileName;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      return;
    }
    // mobil brauzerlər üçün: PDF serverə göndərilir və "attachment" kimi qayıdır (api/download)
    setSending(true);
    try {
      const data = await readBase64(pdf);
      const form = document.createElement('form');
      form.method = 'POST';
      form.action = '/api/download';
      form.enctype = 'multipart/form-data';
      form.style.display = 'none';
      for (const [name, value] of [['name', fileName], ['data', data]]) {
        const i = document.createElement('input');
        i.type = 'hidden';
        i.name = name;
        i.value = value;
        form.appendChild(i);
      }
      document.body.appendChild(form);
      form.submit();
      form.remove();
    } finally {
      setTimeout(() => setSending(false), 1500);
    }
  };

  const share = async () => {
    if (!pdf) return;
    const file = new File([pdf], fileName, { type: 'application/pdf' });
    try {
      if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], title: `${brand.name} endirimləri` });
      else await download();
    } catch { /* paylaşma ləğv edildi */ }
  };

  return (
    <div className="rf-viewer rf-anim-fade" role="dialog" aria-modal="true" aria-label="Endirim flayeri">
      <div className="rf-viewer__bar rf-glass">
        <span className="rf-viewer__pdf">PDF</span>
        <span className="rf-viewer__title">Endirim flayeri</span>
        <button type="button" onClick={onClose} className="rf-viewer__close" aria-label="Bağla"><Ic name="x" size={16} /></button>
      </div>

      <div className="rf-viewer__scroll">
        <article className="rf-paper">
          <header className="rf-paper__head" style={{ background: t.primary, color: t.primaryInk }}>
            <Deco brand={brand} />
            <img src={`${heroDir(brand)}full.webp`} alt="" className="rf-paper__hero" />
            <div className="rf-paper__intro">
              <div className="rf-paper__brand">
                <img src={brand.logo} alt="" />
                <div>
                  <div className="rf-paper__name">{brand.name}</div>
                  <div className="rf-paper__branch"><Ic name="map-pin" size={10} /> {branch.name} filialı</div>
                </div>
              </div>
              <h2>{campaign.title}</h2>
              <div className="rf-paper__tags">
                <span className="rf-glass-tint"><Ic name="calendar-days" size={11} /> {dateRange(campaign.startDate, campaign.endDate)}</span>
                <span style={{ background: t.accent, color: t.accentInk }}>-{top}%-dək endirim</span>
              </div>
            </div>
          </header>
          <div className="rf-paper__grid">
            {items.map((p) => (
              <div key={p.id} className="rf-paper__item">
                <div className="rf-paper__img"><ProductImage product={p} compact /></div>
                <span className="rf-paper__pct" style={{ background: t.accent, color: t.accentInk }}>-{discount(p)}%</span>
                <div className="rf-paper__pname">{prettyName(p.name)}</div>
                <div className="rf-paper__price">
                  <b className="rf-tab" style={{ color: t.dark }}>{money(p.newPrice)}</b>
                  <s className="rf-tab">{money(p.oldPrice)}</s>
                </div>
              </div>
            ))}
          </div>
          <footer className="rf-paper__foot" style={{ background: t.dark }}>
            <div>
              <div className="rf-paper__cta">Bütün endirimlər telefonda</div>
              <div className="rf-paper__addr">{branch.address}, {branch.city}</div>
            </div>
            <div className="rf-paper__qrbox"><BranchQr branch={branch} /></div>
          </footer>
        </article>
      </div>

      <div className="rf-viewer__actions rf-glass">
        <div>
          <button type="button" onClick={() => void download()} disabled={!pdf || sending} className="rf-btn rf-btn--xl" style={{ background: t.primary, color: t.primaryInk }}>
            {pdf && !sending ? <Ic name="download" size={18} /> : <Spinner />} {pdf ? 'PDF-i yüklə' : 'PDF hazırlanır…'}
          </button>
          <button type="button" onClick={() => void share()} disabled={!pdf} className="rf-viewer__share" aria-label="Paylaş və ya Fayllarda saxla">
            <Ic name="share-2" size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}
