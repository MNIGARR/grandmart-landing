'use client';

import { useState } from 'react';
import { useToast } from '@/components/providers/ToastProvider';
import { Icon } from '@/components/ui/Icon';
import { Section } from '@/components/ui/Section';
import { BRAND } from '@/data/brand';
import { TEXT } from '@/data/text';
import { money } from '@/lib/format';

const L = TEXT.loyalty;
const SPEND = { min: 50, max: 2000, step: 10, initial: 400 } as const;

/** Grandmart Kart: kart görünüşü, üstünlüklər, keşbek kalkulyatoru, addımlar, FAQ və çağırış */
export function LoyaltyCard() {
  const toast = useToast();
  const [spend, setSpend] = useState<number>(SPEND.initial);
  const monthly = spend * BRAND.cashbackRate;

  return (
    <Section id="loyalliq" titleId="loyalTitle" eyebrow={L.eyebrow} title={L.title} lead={L.lead}>
      <div className="kart">
        <div className="kart__left">
          <div className="bonus-card" aria-hidden="true">
            <div className="bonus-card__top"><span className="bonus-card__brand">{BRAND.name}</span><span className="bonus-card__chip" /></div>
            <div className="bonus-card__num">6012 •••• •••• 4821</div>
            <div className="bonus-card__bottom">
              <span>{L.cardHolder}</span>
              <span><b>{Math.round(BRAND.cashbackRate * 100)}%</b><span>{L.cardCashback}</span></span>
            </div>
          </div>
          <ul className="benefits">
            {L.benefits.map((b) => (
              <li key={b.title}>
                <Icon name={b.icon} />
                <span><b>{b.title}</b><span>{b.text}</span></span>
              </li>
            ))}
          </ul>
        </div>

        <div className="panel kart__calc">
          <h3>{L.calcTitle}</h3>
          <p>{L.calcLead}</p>
          <div className="calc__label">
            <label htmlFor="spend">{L.spendLabel}</label>
            <output htmlFor="spend">{money(spend)}</output>
          </div>
          <input
            className="range"
            type="range"
            id="spend"
            min={SPEND.min}
            max={SPEND.max}
            step={SPEND.step}
            value={spend}
            aria-valuetext={money(spend)}
            onChange={(e) => setSpend(Number(e.target.value))}
          />
          <div className="range-scale" aria-hidden="true"><span>50 ₼</span><span>2 000 ₼</span></div>
          <div className="calc__results" aria-live="polite">
            <div className="result"><span>{L.monthly}</span><output>{money(monthly)}</output></div>
            <div className="result result--accent"><span>{L.yearly}</span><output>{money(monthly * 12)}</output></div>
          </div>
          <p className="calc__note">{L.note}</p>
        </div>
      </div>

      <div className="steps">
        <h3>{L.stepsTitle}</h3>
        <ol className="steps__list">
          {L.steps.map((s, i) => (
            <li key={s.t}>
              <span className="steps__n" aria-hidden="true">{i + 1}</span>
              <div><b>{s.t}</b><p>{s.d}</p></div>
            </li>
          ))}
        </ol>
      </div>

      <div className="faq">
        <h3>{L.faqTitle}</h3>
        <div className="faq__list">
          {L.faq.map((f) => (
            <details className="faq__item" key={f.q}>
              <summary>{f.q}</summary>
              <p>{f.a}</p>
            </details>
          ))}
        </div>
      </div>

      <div className="kart__cta">
        <div>
          <h3>{L.ctaTitle}</h3>
          <p>{L.ctaLead}</p>
        </div>
        <button className="btn btn--primary" type="button" onClick={() => toast(L.ctaToast, 'info', '✓', 5000)}>{L.cta}</button>
      </div>
    </Section>
  );
}
