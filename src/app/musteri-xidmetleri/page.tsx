import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { ServiceCenter } from '@/components/service/ServiceCenter';
import { SERVICE } from '@/data/service';
import { TEXT } from '@/data/text';

const { contact, rent } = SERVICE;
/** Google Maps ünvan mətni ilə axtarır (açar tələb etmir) */
const PLACE = encodeURIComponent(contact.mapQuery);

export const metadata: Metadata = { title: SERVICE.title, description: SERVICE.lead };

export default function ServicePage() {
  return (
    <div className="svc">
      <div className="container">
        <nav aria-label={TEXT.listing.crumbsLabel}>
          <ol className="crumbs">
            <li><Link href="/">{TEXT.listing.home}</Link></li>
            <li><span aria-current="page">{SERVICE.title}</span></li>
          </ol>
        </nav>
        <div className="svc__cards">
          <section className="svc__card svc__card--contact">
            <h2>{contact.title}</h2>
            <dl>
              <dt>{contact.addressLabel}</dt>
              <dd>{contact.address}</dd>
              <dt>{contact.callLabel}</dt>
              <dd><a href={`tel:${contact.call}`}>{contact.call}</a></dd>
            </dl>
            <iframe
              className="svc__map"
              src={`https://www.google.com/maps?q=${PLACE}&hl=az&z=16&output=embed`}
              title={contact.mapTitle}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              allowFullScreen
            />
            <a className="svc__maplink" href={`https://www.google.com/maps/search/?api=1&query=${PLACE}`} target="_blank" rel="noopener noreferrer">{contact.mapOpen} <span aria-hidden="true">↗</span></a>
          </section>
          <section className="svc__card svc__card--rent">
            <h2>{rent.title}</h2>
            <p>{rent.text}</p>
            {/* Megastore filialının fotosu: kartın boş qalan hissəsini doldurur */}
            <Image className="svc__rent-photo" src="/brand/store-rent.webp" alt="Megastore supermarketinin binası" width={2000} height={1125} sizes="(max-width: 760px) 100vw, 900px" />
            <Link className="btn btn--light" href="/icare">{rent.more}</Link>
          </section>
        </div>
        <ServiceCenter />
      </div>
    </div>
  );
}
