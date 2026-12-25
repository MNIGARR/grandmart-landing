import { HOME } from '@/lib/nav';
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { ServiceCenter } from '@/components/service/ServiceCenter';
import { StoreLocator } from '@/components/service/StoreLocator';
import { SERVICE } from '@/data/service';
import { TEXT } from '@/data/text';

const { contact, rent } = SERVICE;

export const metadata: Metadata = { title: SERVICE.title, description: SERVICE.lead };

export default function ServicePage() {
  return (
    <div className="svc">
      <div className="container">
        <nav aria-label={TEXT.listing.crumbsLabel}>
          <ol className="crumbs">
            <li><Link href={HOME}>{TEXT.listing.home}</Link></li>
            <li><span aria-current="page">{SERVICE.title}</span></li>
          </ol>
        </nav>
        <div className="svc__cards">
          <section className="svc__card svc__card--contact">
            <h2>{contact.title}</h2>
            <dl>
              <dt>{contact.addressLabel}</dt>
              <dd>{contact.address}</dd>
            </dl>
            {/* qaynar xətt solda, filialların başlığı sağda – eyni sətirdə */}
            <div className="svc__line">
              <dl>
                <dt>{contact.callLabel}</dt>
                <dd><a href={`tel:${contact.call}`}>{contact.call}</a></dd>
              </dl>
              <h3 className="svc__stores-title">{contact.storesTitle} <span>{contact.network.length}</span></h3>
            </div>
            <StoreLocator />
          </section>
          <section className="svc__card svc__card--rent">
            <h2>{rent.title}</h2>
            <p>{rent.text}</p>
            <Link className="btn btn--light" href="/icare">{rent.more}</Link>
            {/* Megastore filialının fotosu: tam göstərilir, kartın altına oturur */}
            <Image className="svc__rent-photo" src="/brand/store-rent.webp" alt="Megastore supermarketinin binası" width={2000} height={1125} sizes="(max-width: 760px) 100vw, 900px" />
          </section>
        </div>
        <ServiceCenter />
      </div>
    </div>
  );
}
