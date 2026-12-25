/* eslint-disable @next/next/no-img-element -- şəkillər kiçik webp/png-dir və ya data:/blob: ünvanıdır, optimizasiya lazım deyil */
'use client';

import { useEffect, useMemo, useState } from 'react';
import type { FlyerBranch, FlyerBrand, FlyerCampaign, FlyerProduct } from '@/data/flyer';
import { downloadUrl, qrCard } from '@/lib/flyer/canvas';
import { money, prettyName } from '@/lib/flyer/format';
import { addToCart, clearCart, logEvent, useFlyerState, type CartLine } from '@/lib/flyer/store';
import { Ic } from './icons';
import { OzioMark, ProductImage, Sheet, useQr } from './ui';

/** Səbətdəki sətirlər məhsul məlumatı ilə (kampaniyada olmayanlar atılır) */
export function cartItems(lines: readonly CartLine[], products: readonly FlyerProduct[]) {
  return lines.flatMap((l) => {
    const p = products.find((x) => x.id === l.productId);
    return p ? [{ ...l, p }] : [];
  });
}

function Row({ label, value, muted, accent }: { label: string; value: string; muted?: boolean; accent?: boolean }) {
  return (
    <div className="rf-sum__row">
      <span>{label}</span>
      <b className={`rf-tab${muted ? ' is-muted' : ''}${accent ? ' is-accent' : ''}`}>{value}</b>
    </div>
  );
}

interface CartProps {
  onClose: () => void;
  branch: FlyerBranch;
  campaign: FlyerCampaign;
  onKassa: () => void;
  onOzio: () => void;
}

export function CartSheet({ onClose, branch, campaign, onKassa, onOzio }: CartProps) {
  const items = cartItems(useFlyerState().carts[branch.id] ?? [], campaign.products);
  const count = items.reduce((n, i) => n + i.qty, 0);
  const total = items.reduce((n, i) => n + i.p.newPrice * i.qty, 0);
  const old = items.reduce((n, i) => n + i.p.oldPrice * i.qty, 0);

  return (
    <Sheet
      onClose={onClose}
      title={<span className="rf-row-gap">Səbət <span className="rf-count rf-tab">{count}</span></span>}
    >
      {items.length === 0 ? (
        <div className="rf-empty">
          <div className="rf-empty__ico"><Ic name="shopping-cart" size={28} /></div>
          <div className="rf-empty__title">Səbətiniz boşdur</div>
          <p>Endirimli məhsulları “+” düyməsi ilə əlavə edin.</p>
          <button type="button" onClick={onClose} className="rf-btn rf-btn--brand">Məhsullara bax</button>
        </div>
      ) : (
        <div className="rf-cart">
          <ul className="rf-cart__list">
            {items.map(({ p, qty }) => (
              <li key={p.id} className="rf-cart__item">
                <div className="rf-cart__img"><ProductImage product={p} compact /></div>
                <div className="rf-cart__info">
                  <div className="rf-cart__name">{prettyName(p.name)}</div>
                  <div className="rf-cart__price">
                    <b className="rf-tab">{money(p.newPrice * qty)}</b>
                    <s className="rf-tab">{money(p.oldPrice * qty)}</s>
                  </div>
                </div>
                <div className="rf-stepper">
                  <button type="button" onClick={() => addToCart(branch.id, p.id, -1)} aria-label="Azalt">
                    {qty === 1 ? <Ic name="trash-2" size={15} className="rf-danger" /> : <Ic name="minus" size={15} />}
                  </button>
                  <span className="rf-tab">{qty}</span>
                  <button type="button" onClick={() => addToCart(branch.id, p.id, 1, campaign.id)} aria-label="Artır">
                    <Ic name="plus" size={15} />
                  </button>
                </div>
              </li>
            ))}
          </ul>
          <button type="button" onClick={() => clearCart(branch.id)} className="rf-cart__clear">Səbəti təmizlə</button>
          <div className="rf-cart__foot">
            <div className="rf-sum">
              <Row label="Köhnə qiymətlə" value={money(old)} muted />
              <Row label="Qənaətiniz" value={`-${money(old - total)}`} accent />
              <div className="rf-sum__total">
                <span>Yekun</span>
                <b className="rf-tab">{money(total)}</b>
              </div>
            </div>
            <div className="rf-cart__actions">
              <button type="button" onClick={onOzio} className="rf-ozio-order">
                <small>sifariş et</small>
                <OzioMark light />
              </button>
              <button type="button" onClick={onKassa} className="rf-kassa-btn">
                <Ic name="qr-code" size={19} /> Kassada oxut
              </button>
            </div>
          </div>
        </div>
      )}
    </Sheet>
  );
}

/** Kassa üçün QR: "KASSA1|filial|səbət kodu|barkod*say,…" */
const kassaPayload = (branch: FlyerBranch, code: string, items: ReturnType<typeof cartItems>) =>
  `KASSA1|${branch.code}|${code}|${items.map((i) => `${i.p.barcode}*${i.qty}`).join(',')}`;

function Corner({ className }: { className: string }) {
  return <span className={`rf-corner ${className}`} />;
}

interface KassaProps { onClose: () => void; branch: FlyerBranch; brand: FlyerBrand; campaign: FlyerCampaign }

export function KassaSheet({ onClose, branch, brand, campaign }: KassaProps) {
  const lines = useFlyerState().carts[branch.id];
  const items = useMemo(() => cartItems(lines ?? [], campaign.products), [lines, campaign.products]);
  // hər açılışda yeni səbət kodu (məs. MS-48213); açılış statistikaya yazılır
  const [code] = useState(() => `${branch.code.split('-')[0]}-${Math.floor(10000 + Math.random() * 89999)}`);
  useEffect(() => { logEvent({ type: 'kassa_qr', branchId: branch.id, campaignId: campaign.id }); }, [branch.id, campaign.id]);
  const qr = useQr(kassaPayload(branch, code, items), '#101828', 640);
  const total = items.reduce((n, i) => n + i.p.newPrice * i.qty, 0);
  const count = items.reduce((n, i) => n + i.qty, 0);

  const save = async () => {
    if (!qr) return;
    const png = await qrCard({
      qr,
      logo: brand.logo,
      title: brand.name,
      subtitle: `${branch.name} filialı · Kassa QR`,
      code,
      color: brand.theme.primary,
      lines: [
        ...items.slice(0, 14).map((i) => `${i.qty} × ${prettyName(i.p.name).slice(0, 40)}`),
        ...(items.length > 14 ? [`… və daha ${items.length - 14} məhsul`] : []),
        `Yekun: ${money(total)}`
      ],
      footer: 'Kassada bu QR kodu oxudun'
    });
    downloadUrl(png, `kassa-${code}.png`);
  };

  return (
    <Sheet onClose={onClose} title="Kassada oxut" full>
      <div className="rf-kassa">
        <div className="rf-kassa__hint"><Ic name="scan-line" size={15} /> Kassirə bu QR kodu göstərin</div>
        <div className="rf-kassa__qr">
          <Corner className="is-tl" />
          <Corner className="is-tr" />
          <Corner className="is-br" />
          <Corner className="is-bl" />
          {qr ? <img src={qr} alt="Kassa QR" /> : <div className="rf-skel" />}
        </div>
        <div className="rf-kassa__code">
          <div className="rf-label">Səbət kodu</div>
          <div className="rf-kassa__num rf-tab">{code}</div>
          <div className="rf-kassa__meta">{count} məhsul · <span>{money(total)}</span></div>
        </div>
        <div className="rf-kassa__tip"><Ic name="sun" size={13} /> Oxunmasa ekran parlaqlığını artırın</div>
        <button type="button" onClick={save} className="rf-btn rf-btn--brand rf-kassa__save">
          <Ic name="download" size={18} /> Şəkil kimi yüklə
        </button>
        <details className="rf-kassa__list">
          <summary>Məhsul siyahısı (barkodlarla)</summary>
          <ul>
            {items.map((i) => (
              <li key={i.p.id}>
                <div className="rf-kassa__li-name">
                  <div>{prettyName(i.p.name)}</div>
                  <code>{i.p.barcode}</code>
                </div>
                <div className="rf-kassa__li-sum rf-tab">
                  <b>× {i.qty}</b>
                  <span>{money(i.p.newPrice * i.qty)}</span>
                </div>
              </li>
            ))}
          </ul>
        </details>
      </div>
    </Sheet>
  );
}
