'use client';

import { useState } from 'react';
import { MapEmbed } from '@/components/service/MapEmbed';
import { Select } from '@/components/ui/Select';
import { SERVICE } from '@/data/service';

const C = SERVICE.contact;
const OPTIONS = C.stores.map((s, i) => ({ value: String(i), label: `Megastore | ${s.name}` }));
/** Başlanğıc: ünvanı məlum olan ilk filial */
const FIRST = Math.max(0, C.stores.findIndex((s) => s.address));

/** Filial seçimi: dropdown-dan seçilən filialın ünvanı və Google xəritəsindəki yeri göstərilir. */
export function StoreLocator() {
  const [index, setIndex] = useState(String(FIRST));
  const store = C.stores[Number(index)];
  /** Google Maps ad və ünvan mətni ilə axtarır (açar tələb etmir) */
  const place = encodeURIComponent(`Megastore ${store.name}${store.address ? `, ${store.address}` : ''}, Bakı`);

  return (
    <div className="svc__locator">
      <Select value={index} onChange={setIndex} options={OPTIONS} aria-label={C.storesLabel} />
      <div className="svc__pick">
        <div className="svc__pick-text">
          <strong>Megastore | {store.name}</strong>
          {store.address ? <small>{store.address}</small> : null}
        </div>
        {'open24' in store && store.open24 ? <em className="svc__tag">{C.open24}</em> : null}
        <a className="svc__route" href={`https://www.google.com/maps/dir/?api=1&destination=${place}`} target="_blank" rel="noopener noreferrer">{C.route} <span aria-hidden="true">↗</span></a>
      </div>
      <MapEmbed key={index} src={`https://www.google.com/maps?q=${place}&hl=az&z=16&output=embed`} title={`Megastore ${store.name} xəritədə`} />
    </div>
  );
}
