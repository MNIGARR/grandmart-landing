'use client';

import { useState } from 'react';
import { MapEmbed } from '@/components/service/MapEmbed';
import { Select } from '@/components/ui/Select';
import { SERVICE } from '@/data/service';

const C = SERVICE.contact;
const ALL = 'all';
const OPTIONS = [
  { value: ALL, label: C.allLabel },
  ...C.stores.map((s, i) => ({ value: String(i), label: `Megastore | ${s.name}` }))
];
/** Bütün filiallar: Google Maps həmin sorğuya uyğun Megastore marketlərini işarələyir */
const ALL_MAP = `https://www.google.com/maps?q=${encodeURIComponent('Megastore market, Azərbaycan')}&hl=az&z=8&output=embed`;

/** Filial seçimi: "Bütün Megastore marketləri" hamısını xəritədə, konkret filial isə ünvanını və yerini göstərir. */
export function StoreLocator() {
  const [index, setIndex] = useState(ALL);
  const store = index === ALL ? null : C.stores[Number(index)];
  /** Google Maps ad və ünvan mətni ilə axtarır (açar tələb etmir) */
  const place = store ? encodeURIComponent(`Megastore ${store.name}${store.address ? `, ${store.address}` : ''}, Bakı`) : '';

  return (
    <div className="svc__locator">
      <Select value={index} onChange={setIndex} options={OPTIONS} aria-label={C.storesLabel} />
      {store ? (
        <div className="svc__pick">
          <div className="svc__pick-text">
            <strong>Megastore | {store.name}</strong>
            {store.address ? <small>{store.address}</small> : null}
          </div>
          {'open24' in store && store.open24 ? <em className="svc__tag">{C.open24}</em> : null}
          <a className="svc__route" href={`https://www.google.com/maps/dir/?api=1&destination=${place}`} target="_blank" rel="noopener noreferrer">{C.route} <span aria-hidden="true">↗</span></a>
        </div>
      ) : (
        <div className="svc__pick">
          <div className="svc__pick-text">
            <strong>{C.allLabel}</strong>
            <small>{C.allText(C.stores.length)}</small>
          </div>
        </div>
      )}
      <MapEmbed
        key={index}
        src={store ? `https://www.google.com/maps?q=${place}&hl=az&z=16&output=embed` : ALL_MAP}
        title={store ? `Megastore ${store.name} xəritədə` : `${C.allLabel} xəritədə`}
      />
    </div>
  );
}
