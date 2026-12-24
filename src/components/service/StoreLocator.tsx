'use client';

import { useState } from 'react';
import { StoreMap } from '@/components/service/StoreMap';
import { Select } from '@/components/ui/Select';
import { SERVICE } from '@/data/service';

const C = SERVICE.contact;
const ALL = 'all';
const OPTIONS = [
  { value: ALL, label: C.allLabel },
  ...C.stores.map((s, i) => ({ value: String(i), label: `Megastore | ${s.name}` }))
];
/** Ehtiyat (xəritə yüklənə bilməsə): Google Maps həmin sorğuya uyğun Megastore marketlərini işarələyir */
const ALL_MAP = `https://www.google.com/maps?q=${encodeURIComponent('Megastore market, Azərbaycan')}&hl=az&z=8&output=embed`;

/**
 * Filial seçimi: yuxarıda siyahı, altında xəritə. Seçilmiş filialın ünvanı, "24 saat" və "Yol tarifi"
 * xəritənin üstündəki paneldədir; siyahı və xəritə bir-birinə bağlıdır – birində seçilən o birində də görünür.
 */
export function StoreLocator() {
  const [index, setIndex] = useState(ALL);
  const selected = index === ALL ? null : Number(index);
  const store = selected === null ? null : C.stores[selected];
  const query = store ? `Megastore ${store.name}${store.address ? `, ${store.address}` : ''}, ${store.city ?? 'Bakı'}` : '';

  return (
    <div className="svc__locator">
      <Select value={index} onChange={setIndex} options={OPTIONS} aria-label={C.storesLabel} />
      <StoreMap
        selected={selected}
        onSelect={(i) => setIndex(i === null ? ALL : String(i))}
        fallbackSrc={store ? `https://www.google.com/maps?q=${encodeURIComponent(query)}&hl=az&z=16&output=embed` : ALL_MAP}
        title={store ? `Megastore ${store.name} xəritədə` : `${C.allLabel} xəritədə`}
      />
    </div>
  );
}
