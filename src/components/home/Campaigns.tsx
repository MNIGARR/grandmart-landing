'use client';

import Image from 'next/image';
import { useState, type CSSProperties } from 'react';
import { Dialog, CloseButton } from '@/components/ui/Dialog';
import { OzioStores } from '@/components/ui/OzioStores';
import { ProductImage } from '@/components/ui/ProductImage';
import { Section } from '@/components/ui/Section';
import { CAMPAIGN_FILTERS, CAMPAIGNS, campaignHeadline, type Campaign, type CampaignKind } from '@/data/campaigns';
import { PRODUCT_BY_ID } from '@/data/products';
import { TEXT } from '@/data/text';
import { useActions } from '@/hooks/useActions';
import { useCartActions } from '@/hooks/useCartActions';
import { useClientValue } from '@/hooks/useClientValue';
import { useUI } from '@/components/providers/UIProvider';
import { money } from '@/lib/format';
import { WeeklyDeals } from './WeeklyDeals';

/** Kampaniyanın müddəti (həftəlik olanlar brauzerdə hesablanır) */
function Period({ campaign }: { campaign: Campaign }) {
  const text = useClientValue(() => campaign.period(), campaign.id === 'weekly' ? '' : campaign.period());
  return <>{text}</>;
}

function CampaignModal({ campaign, onClose }: { campaign: Campaign | null; onClose: () => void }) {
  const { run } = useActions();
  const { openProduct } = useUI();
  const { add } = useCartActions();
  const c = campaign;
  const products = c ? c.products() : [];
  const headline = c ? campaignHeadline(c, products) : null;
  const cta = c?.cta;

  return (
    <Dialog open={!!c} onClose={onClose} className="modal camp-modal" labelledBy="cmTitle">
      {c && (
        <div style={{ '--tone': c.tone } as CSSProperties}>
          <div className="cm__head">
            <div>
              <span className="cm__badge">{c.badge}</span>
              <h2 id="cmTitle">{c.title}</h2>
              <p>{c.text}</p>
              <div className="cm__facts">
                <span className="cm__fact">{TEXT.campaigns.period} <b><Period campaign={c} /></b></span>
                {headline && <span className="cm__fact">{headline}</span>}
              </div>
            </div>
            <CloseButton className="icon-btn cm__close" onClick={onClose} />
          </div>
          <div className="cm__body">
            <section>
              <h3>{TEXT.campaigns.terms}</h3>
              <ul className="cm__terms">{c.terms.map((t) => <li key={t}>{t}</li>)}</ul>
            </section>
            {c.kind === 'card' && (
              <section className="cm__ozio">
                <h3>{TEXT.loyalty.stepsTitle}</h3>
                <ol className="cm__steps">
                  {TEXT.loyalty.steps.map((s) => (
                    <li key={s.t}><b>{s.t}</b><span>{s.d}</span></li>
                  ))}
                </ol>
                <OzioStores />
              </section>
            )}
            {products.length > 0 && (
              <section>
                <h3>{TEXT.campaigns.products}</h3>
                <ul className="cm__prods">
                  {products.slice(0, 6).map((p) => (
                    <li className="cprod" key={p.id}>
                      <button className="cprod__open" type="button" aria-label={`${p.name}, ${money(p.price)}`} onClick={() => { onClose(); openProduct(p.id); }}>
                        <span className="cprod__img"><ProductImage product={p} size={104} /></span>
                        <span className="cprod__name">{p.name} <small>{p.size}</small></span>
                        <span className={`cprod__price${p.old ? ' is-sale' : ''}`}><b>{money(p.price)}</b>{p.old && <s>{money(p.old)}</s>}</span>
                      </button>
                      <button
                        className="cprod__add"
                        type="button"
                        aria-label={TEXT.catalog.addTo(p.name)}
                        onClick={(e) => add(p.id, { from: e.currentTarget.closest('.cprod')?.querySelector('.cprod__img') })}
                      >+</button>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
          <div className="cm__foot">
            {cta && ('href' in cta
              ? <a className="btn btn--primary" href={cta.href} target="_blank" rel="noopener noreferrer">{cta.label}</a>
              : <button className="btn btn--primary" type="button" onClick={() => { onClose(); run(cta.action); }}>{cta.label}</button>)}
            <button className="btn btn--ghost" type="button" onClick={onClose}>{TEXT.ui.close}</button>
          </div>
        </div>
      )}
    </Dialog>
  );
}

/** Kampaniya kartları və ətraflı dialoq; limit verilərsə yalnız ilk bir neçəsi, süzgəcsiz */
export function CampaignList({ limit }: { limit?: number }) {
  const [kind, setKind] = useState<CampaignKind | 'all'>('all');
  const [openId, setOpenId] = useState<string | null>(null);
  const list = CAMPAIGNS.filter((c) => kind === 'all' || c.kind === kind).slice(0, limit);
  const opened = CAMPAIGNS.find((c) => c.id === openId) ?? null;

  return (
    <>
      {!limit && <div className="camp-head">
        <h3>{TEXT.campaigns.title}</h3>
        <div className="chips" role="group" aria-label={TEXT.campaigns.filterLabel}>
          {CAMPAIGN_FILTERS.map((f) => (
            <button key={f.kind} className="chip" type="button" aria-pressed={kind === f.kind} onClick={() => setKind(f.kind)}>{f.label}</button>
          ))}
        </div>
      </div>}

      <div className={`camp-grid${!limit && kind === 'all' ? ' is-bento' : ''}`}>
        {list.map((c) => {
          const products = c.products();
          const cover = PRODUCT_BY_ID[c.cover] ?? products[0];
          const headline = campaignHeadline(c, products);
          return (
            <article className="camp" key={c.id} style={{ '--tone': c.tone } as CSSProperties}>
              <button className="camp__btn" type="button" aria-haspopup="dialog" aria-label={`${c.title} – ${TEXT.campaigns.more}`} onClick={() => setOpenId(c.id)}>
                {c.logo ? (
                  <span className="camp__media camp__media--logo" aria-hidden="true">
                    <Image src={c.logo} alt="" width={462} height={200} sizes="160px" />
                  </span>
                ) : (
                  <span className="camp__media" aria-hidden="true">
                    <Image src={cover.img} alt="" fill sizes="(max-width: 700px) 50vw, 420px" />
                  </span>
                )}
                <span className="camp__top">
                  <span className="camp__badge">{c.badge}</span>
                  <span className="camp__period"><Period campaign={c} /></span>
                </span>
                <span className="camp__main">
                  {headline && <span className="camp__disc">{headline}</span>}
                  <span className="camp__title">{c.title}</span>
                  <span className="camp__text">{c.text}</span>
                </span>
                <span className="camp__foot">
                  <span className="camp__stack" aria-hidden="true">
                    {products.slice(0, 4).map((p) => <span key={p.id}><ProductImage product={p} size={40} /></span>)}
                    {products.length > 4 && <em>+{products.length - 4}</em>}
                  </span>
                  <span className="camp__more">{TEXT.campaigns.more}</span>
                </span>
              </button>
            </article>
          );
        })}
      </div>

      <CampaignModal campaign={opened} onClose={() => setOpenId(null)} />
    </>
  );
}

/** Ana səhifə bölməsi: üç kampaniya və həftənin təklifləri */
export function Campaigns() {
  return (
    <Section id="kampaniyalar" titleId="dealsTitle" eyebrow={TEXT.deals.eyebrow} title={TEXT.deals.title} lead={TEXT.deals.lead}>
      <CampaignList limit={3} />
      <WeeklyDeals />
    </Section>
  );
}
