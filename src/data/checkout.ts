/* Checkout (sifarişi mağazadan götürmə) səhifəsinin mətnləri və təhvil qaydaları */
export const PICKUP = {
  /** mağaza açılış və son təhvil saatı (dəqiqə ilə): 08:00 – 23:00, son təhvil 22:30 */
  openMin: 8 * 60,
  lastMin: 22 * 60 + 30,
  /** təhvil pəncərəsinin addımı (dəqiqə) */
  stepMin: 30,
  /** sifarişdən ən tez təhvilə qədər hazırlıq vaxtı (dəqiqə) */
  leadMin: 60,
  /** neçə gün irəli seçmək olar (bu gün daxil) */
  days: 7
} as const;

export const CHECKOUT = {
  crumb: 'Sifarişin rəsmiləşdirilməsi',
  title: 'Sifarişi rəsmiləşdir',
  lead: 'Mağazanı, gün və saatı seçin, onlayn ödəyin – sifarişi seçdiyiniz vaxt mağazadan götürün.',
  emptyTitle: 'Səbətiniz boşdur',
  emptyText: 'Sifariş vermək üçün əvvəlcə kataloqdan məhsul əlavə edin.',
  goShop: 'Kataloqa keç',

  storeTitle: '1. Mağaza',
  storeLabel: 'Götürüləcək mağaza',
  storePh: 'Mağaza seçin…',
  storeErr: 'Sifarişi götürəcəyiniz mağazanı seçin.',
  route: 'Yol tarifi',

  dayTitle: '2. Gün və saat',
  dayLabel: 'Gün',
  timeLabel: 'Saat',
  today: 'Bu gün',
  tomorrow: 'Sabah',
  dayErr: 'Götürmə gününü seçin.',
  timeErr: 'Götürmə saatını seçin.',
  timeHint: (h: number) => `Sifariş ən tez ${h} saatdan sonra hazır olur.`,
  noSlots: 'Bu gün üçün boş saat qalmayıb – başqa gün seçin.',
  slotGone: 'Seçdiyiniz saat keçib. Başqa saat seçin.',

  contactTitle: '3. Əlaqə',
  nameLabel: 'Ad və soyad',
  phoneLabel: 'Mobil nömrə',
  nameErr: 'Adınızı yazın (ən azı 2 simvol).',
  phoneErr: 'Düzgün mobil nömrə yazın, məsələn: 50 123 45 67',

  payTitle: '4. Ödəniş',
  cardLabel: 'Kart nömrəsi',
  cardPh: '0000 0000 0000 0000',
  expLabel: 'Bitmə tarixi',
  expPh: 'AA/İİ',
  cvvLabel: 'CVV',
  cardErr: 'Kart nömrəsini düzgün yazın.',
  expErr: 'Etibarlı bitmə tarixi yazın (AA/İİ).',
  cvvErr: 'CVV 3 rəqəmdir.',
  testCard: '4242 4242 4242 4242',
  testLabel: 'Sınaq kartı:',
  testFill: 'Avtomatik doldur',
  payNote: 'Ödəniş nümunəvidir: kart məlumatları heç yerə göndərilmir və saxlanmır.',

  summary: 'Sifarişiniz',
  items: (n: number) => `${n} məhsul`,
  total: 'Cəmi',
  pickupAt: 'Götürmə',
  pay: (s: string) => `${s} ödə`,
  paying: 'Ödəniş edilir…',
  payFail: 'Ödəniş alınmadı. Bir az sonra yenidən cəhd edin.',
  edit: 'Səbətə qayıt',

  doneTitle: 'Ödəniş uğurludur!',
  doneText: (no: string) => `Sifarişiniz qəbul olundu. Sifariş nömrəsi: ${no}.`,
  doneWhere: 'Götürmə yeri',
  doneWhen: 'Götürmə vaxtı',
  doneSum: 'Ödənilən məbləğ',
  doneHint: 'Sifarişi götürərkən nömrəni mağaza əməkdaşına göstərin.',
  receiptTitle: 'Virtual qəbz',
  receiptNo: 'Sifariş nömrəsi',
  receiptQrAlt: (no: string) => `Sifariş nömrəsi ${no} üçün QR kod`,
  receiptPaidAt: 'Ödəniş vaxtı',
  receiptCustomer: 'Müştəri',
  receiptMethod: 'Ödəniş üsulu',
  receiptCard: (last4: string) => `Bank kartı •••• ${last4}`,
  receiptItems: 'Məhsullar',
  receiptSum: 'Məbləğ',
  receiptTotal: 'Cəmi ödənilib',
  receiptNote: 'Bu qəbz nümunəvidir və rəsmi fiskal çek deyil.',
  print: 'Qəbzi yüklə / çap et',
  doneHome: 'Ana səhifə',
  doneShop: 'Alış-verişə davam et'
} as const;
