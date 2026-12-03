export const BRAND = {
  id: 'grandmart',
  name: 'Grandmart',
  site: 'grandmartsupermarket.com',
  currency: '₼',
  cashbackRate: 0.03,
  contacts: [
    { icon: 'phone', label: 'Qaynar xətt: *0000', href: 'tel:*0000' },
    { icon: 'mail', label: 'info@grandmartsupermarket.com', href: 'mailto:info@grandmartsupermarket.com' },
    { icon: 'building', label: 'Korporativ satış: b2b@grandmartsupermarket.com', href: 'mailto:b2b@grandmartsupermarket.com' }
  ],
  hours: ['Hər gün: 08:00 – 23:00', 'Qaynar xətt: 09:00 – 21:00']
} as const;
