import { HOME } from '@/lib/nav';
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { LeaseForm } from '@/components/lease/LeaseForm';
import { Icon } from '@/components/ui/Icon';
import { LEASE as L } from '@/data/lease';
import { TEXT } from '@/data/text';

export const metadata: Metadata = { title: L.title, description: L.heroText };

export default function LeasePage() {
  return (
    <div className="lease">
      <div className="container">
        <nav aria-label={TEXT.listing.crumbsLabel}>
          <ol className="crumbs">
            <li><Link href={HOME}>{TEXT.listing.home}</Link></li>
            <li><span aria-current="page">{L.crumb}</span></li>
          </ol>
        </nav>

        <section className="lease-hero" aria-labelledby="leaseTitle">
          <div className="lease-hero__text">
            <h1 id="leaseTitle">{L.title}</h1>
            <p>{L.heroText}</p>
            <a className="btn btn--primary" href="#muraciet">{L.heroButton}</a>
          </div>
          <Image className="lease__photo lease-hero__img" src="/news/new-branch.jpg" alt="" width={900} height={600} priority />
        </section>

        <section className="lease__block lease-concept" aria-labelledby="leaseConcept">
          <h2 id="leaseConcept" className="lease__h2">{L.conceptTitle}</h2>
          <div className="lease-concept__grid">
            <Image className="lease__photo" src="/news/vacancy.jpg" alt="" width={800} height={560} />
            <div className="lease-concept__text">
              {L.conceptText.map((t) => <p key={t}>{t}</p>)}
              <h3>{L.benefitsTitle}</h3>
              <ul className="lease__list">{L.benefits.map((t) => <li key={t}>{t}</li>)}</ul>
            </div>
          </div>
        </section>

        <section className="lease__block" aria-labelledby="leaseReq">
          <h2 id="leaseReq" className="lease__h2">{L.reqTitle}</h2>
          <div className="lease-req">
            <div className="lease-req__lists">
              {[L.land, L.existing].map((g) => (
                <div key={g.title}>
                  <h3>{g.title}</h3>
                  <ul className="lease__list">{g.items.map((t) => <li key={t}>{t}</li>)}</ul>
                </div>
              ))}
            </div>
            <aside className="lease-stats" aria-label={L.reqTitle}>
              <span className="lease-stats__pin" aria-hidden="true"><Icon name="pin" /></span>
              <ul>{L.stats.map((s) => <li key={s.value}><b>{s.value}</b><span>{s.label}</span></li>)}</ul>
            </aside>
          </div>
        </section>

        <LeaseForm />
      </div>
    </div>
  );
}
