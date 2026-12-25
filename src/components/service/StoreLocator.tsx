'use client';

import { useState } from 'react';
import { StoreMap } from '@/components/service/StoreMap';
import { StorePicker } from '@/components/service/StorePicker';
import { SERVICE, STORE_BRANDS } from '@/data/service';

const C = SERVICE.contact;
/** Ehtiyat (xəritə yüklənə bilməsə): Google Maps həmin sorğuya uyğun Megastore marketlərini işarələyir */
const ALL_MAP = `https://www.google.com/maps?q=${encodeURIComponent('Megastore market, Azərbaycan')}&hl=az&z=8&output=embed`;

/**
 * Filial seçimi: yuxarıda siyahı, altında xəritə. Seçilmiş filialın ünvanı, "24 saat" və "Yol tarifi"
 * xəritənin üstündəki paneldədir; siyahı və xəritə bir-birinə bağlıdır – birində seçilən o birində də görünür.
 */
export function StoreLocator() {
  const [selected, setSelected] = useState<number | null>(null);
  const store = selected === null ? null : C.network[selected];
  const brand = store ? STORE_BRANDS[store.brand].name : '';
  const query = store ? `${brand} ${store.name}${store.address ? `, ${store.address}` : ''}, ${store.city ?? 'Bakı'}` : '';

  return (
    <div className="svc__locator">
      <StorePicker value={selected} onChange={setSelected} label={C.storesLabel} />
      <StoreMap
        selected={selected}
        onSelect={setSelected}
        fallbackSrc={store ? `https://www.google.com/maps?q=${encodeURIComponent(query)}&hl=az&z=16&output=embed` : ALL_MAP}
        title={store ? `${brand} ${store.name} xəritədə` : `${C.allLabel} xəritədə`}
      />
    </div>
  );
}
