export const BRAND = {
  id: 'grandmart',
  name: 'Megastore',
  site: 'megastore.az',
  currency: '₼',
  cashbackRate: 0.03,
  contacts: [
    { icon: 'phone', label: 'Qaynar xətt: *0000', href: 'tel:*0000' },
    { icon: 'mail', label: 'info@megastore.az', href: 'mailto:info@megastore.az' },
    { icon: 'building', label: 'Korporativ satış: b2b@megastore.az', href: 'mailto:b2b@megastore.az' }
  ],
  hours: ['Hər gün: 08:00 – 23:00', 'Qaynar xətt: 09:00 – 21:00']
} as const;
