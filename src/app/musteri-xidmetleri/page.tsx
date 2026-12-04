import type { Metadata } from 'next';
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
            <Link className="btn btn--light" href="/partnyor">{rent.more}</Link>
            {/* bəzək: mağaza binası */}
            <svg viewBox="0 0 200 120" aria-hidden="true">
              <path fill="#a80f16" d="M14 34h172v14H14z" />
              <path fill="#fff" d="M22 48h156v66H22z" />
              <path fill="#ffd400" d="M62 14h76v22H62z" />
              <path fill="#d71920" d="M86 32V18h6l8 8 8-8h6v14h-6v-7l-8 8-8-8v7z" />
              <path fill="#9fd3e8" d="M30 58h34v46H30zM136 58h34v46h-34zM76 58h48v56H76z" />
              <path stroke="#fff" strokeWidth="3" d="M100 58v56M47 58v46M153 58v46" />
              <path fill="#4a090d" d="M8 114h184v4H8z" />
            </svg>
          </section>
        </div>
        <ServiceCenter />
      </div>
    </div>
  );
}
