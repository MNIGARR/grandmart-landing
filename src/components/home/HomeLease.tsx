import Image from 'next/image';
import Link from 'next/link';
import { Icon } from '@/components/ui/Icon';
import { Section } from '@/components/ui/Section';
import { LEASE as L } from '@/data/lease';
import { TEXT } from '@/data/text';

/** Ana səhifədə "İcarə" bölməsi: qısa təqdimat, əsas tələblər və /icare səhifəsinə (müraciət formuna) keçid */
export function HomeLease() {
  return (
    <Section id="icare" titleId="homeLeaseTitle" eyebrow={TEXT.home.leaseEyebrow} title={L.title} lead={L.heroText} className="home-lease">
      <div className="home-lease__grid">
        <Image className="lease__photo home-lease__img" src="/news/new-branch.jpg" alt="" width={900} height={600} sizes="(max-width: 999px) 100vw, 40vw" />
        <div className="home-lease__body">
          <h3>{L.benefitsTitle}</h3>
          <ul className="lease__list">{L.benefits.slice(0, 4).map((t) => <li key={t}>{t}</li>)}</ul>
          <div className="lease-stats home-lease__stats">
            <span className="lease-stats__pin" aria-hidden="true"><Icon name="pin" /></span>
            <ul aria-label={L.reqTitle}>{L.stats.map((s) => <li key={s.value}><b>{s.value}</b><span>{s.label}</span></li>)}</ul>
          </div>
          <div className="home-lease__actions">
            <Link className="btn btn--primary" href="/icare#muraciet">{L.heroButton}</Link>
            <Link className="btn btn--ghost" href="/icare">{TEXT.home.more}</Link>
          </div>
        </div>
      </div>
    </Section>
  );
}
