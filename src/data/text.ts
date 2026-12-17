/* Azərbaycan dili mətnləri. Başqa dil/brend üçün bu faylı kopyalayıb dəyişin. */
import { FLYER_URL } from './brand';

export const TEXT = {
  ui: {
    skip: 'Əsas məzmuna keç',
    homeLabel: 'Megastore – ana səhifə',
    navLabel: 'Əsas menyu',
    navMore: 'Menyunun davamı',
    close: 'Bağla',
    menuOpen: 'Menyunu aç', menuClose: 'Menyunu bağla',
    snowOff: 'Qarı söndür', snowOn: 'Qarı yandır',
    themeToDark: 'Tünd temaya keç', themeToLight: 'Açıq temaya keç',
    cartLabel: (n: number) => `Səbət: ${n} məhsul`
  },
  nav: [
    { href: '#virtual', label: 'Oyun' },
    { href: '#katalog', label: 'Endirimlər' },
    { href: '/kampaniyalar', label: 'Kampaniyalar' },
    { href: '/komikslar', label: 'Komikslər' },
    { href: FLYER_URL, label: 'Rəqəmsal jurnal' },
    { href: '#loyalliq', label: 'Ozio' },
    { href: '/xeberler', label: 'Xəbərlər' },
    { href: '/musteri-xidmetleri', label: 'Müştəri xidmətləri' },
    { href: '/karyera', label: 'Karyera' },
    { href: '#elaqe', label: 'Əlaqə' }
  ],
  news: {
    title: 'Xəbərlər',
    lead: 'Megastore-dan yeniliklər və elanlar.',
    more: 'Ətraflı oxu',
    back: 'Bütün xəbərlər'
  },
  mega: {
    button: 'Məhsullar',
    label: 'Məhsul kateqoriyaları'
  },
  hero: {
    label: 'Kampaniya bannerləri',
    title: 'Megastore kampaniyaları: Mega babadan sevgilərlə və Mega endirim zamanı',
    saleAlt: 'Mega endirim zamanı: 2–15 dekabr tarixlərində 50%-dək endirimlər, məhsul bitənədək keçərlidir.',
    slide: (n: number) => `${n}-ci karta keç`,
    alt: 'Mega babadan sevgilərlə: 2–15 dekabr tarixlərində, məhsul bitənədək keçərlidir. Endirim Ozio Plus ilə keçərlidir.',
    products: 'Məhsullara bax',
    ozio: 'Ozio'
  },
  catalog: {
    eyebrow: 'Bu həftənin təklifləri',
    title: 'Bu həftənin endirimləri',
    lead: '',
    more: 'Ətraflı bax',
    close: 'Bağla',
    details: (n: string, p: string) => `${n}, ${p} – məlumat üçün bas və ya arabaya sürüşdür`,
    addTo: (n: string) => `${n} – səbətə at`
  },
  product: {
    add: 'Səbətə əlavə et',
    category: 'Kateqoriya',
    size: 'Çəki / həcm',
    priceNote: 'Saytdakı qiymətlərlə mağaza qiymətləri arasında fərq ola bilər',
    reviews: 'Müştəri rəyləri',
    ratings: (n: number) => `${n} dəyərləndirmə`,
    reviewNote: 'Məhsul dəyərləndirməsi yalnız həmin məhsulu almış şəxslər tərəfindən edilə bilər.',
    related: 'Oxşar məhsullar',
    save: (s: string, pct: number) => `${s} qənaət (−${pct}%)`
  },
  cart: {
    regionLabel: 'Alış-veriş arabası',
    total: 'Cəmi',
    view: 'Səbətə bax',
    empty: 'Səbət boşdur',
    count: (n: number) => `${n} məhsul səbətdə`,
    totalLine: (s: string) => `Cəmi: ${s}`,
    hintEmpty: 'Məhsulu rəfdən bura sürüşdürün',
    hintFull: 'Arabaya daha çox məhsul sürüşdürə bilərsiniz',
    dragging: 'Arabaya yaxınlaşdırın…',
    drop: 'Buraxın – arabaya düşəcək',
    sheetTitle: 'Səbətiniz',
    sheetEmpty: 'Səbətiniz hələ boşdur. Rəfdən bir neçə məhsul əlavə edin.',
    goShop: 'Kataloqa keç',
    items: (n: number) => `${n} məhsul`,
    dec: (n: string) => `${n} – miqdarı azalt`,
    inc: (n: string) => `${n} – miqdarı artır`,
    qty: (n: number) => `Miqdar: ${n}`,
    checkout: 'Sifarişi rəsmiləşdir',
    chooseTitle: 'Sifarişi necə tamamlayasınız?',
    back: 'Geri',
    optOzio: 'Ozio səbətinə əlavə et',
    optOzioText: 'Telefon nömrənizi yazın və təsdiqləyin – səbət Ozio hesabınıza əlavə olunacaq.',
    optSite: 'Burada sifariş ver',
    optSiteText: 'Mağaza, gün və saat seçin, onlayn ödəyin – sifarişi mağazadan götürün.',
    phoneTitle: 'Ozio üçün telefon nömrəsi',
    phoneLead: 'Ozio hesabınızın bağlı olduğu nömrəni yazın.',
    phoneLabel: 'Mobil nömrə',
    phoneErr: 'Düzgün mobil nömrə yazın, məsələn: 50 123 45 67',
    phoneSubmit: 'Təsdiqlə və Ozio-ya əlavə et',
    phoneSending: 'Göndərilir…',
    sendErr: 'Göndərmək alınmadı. Bir az sonra yenidən cəhd edin.',
    doneTitle: 'Səbət Ozio-ya əlavə olundu',
    doneText: (phone: string, n: number) => `${n} məhsul ${phone} nömrəsinə bağlı Ozio səbətinə köçürüldü. Ozio tətbiqini açıb sifarişi tamamlaya bilərsiniz.`,
    doneClose: 'Bağla'
  },
  deals: {
    eyebrow: 'Təkliflər',
    title: 'Kampaniyalar',
    lead: 'Həftəlik endirimlər, mövsümi təkliflər və Ozio istifadəçiləri üçün şərtlər. Hər kampaniyanın şərtlərini ətraflı oxuyun.',
    boxTitle: 'Həftənin ən sərfəli təklifləri',
    boxLead: 'Kampaniyanın bitməsinə qalan vaxt',
    days: 'gün', hours: 'saat', minutes: 'dəq', seconds: 'san',
    cta: 'Bütün endirimlərə bax',
    timerLabel: (d: number, h: number, m: number) => `Kampaniyanın bitməsinə ${d} gün ${h} saat ${m} dəqiqə qalıb`
  },
  campaigns: {
    title: 'Aktiv kampaniyalar',
    filterLabel: 'Kampaniya növü',
    more: 'Ətraflı bax',
    period: 'Müddət:',
    terms: 'Şərtlər',
    products: 'Kampaniya məhsulları'
  },
  loyalty: {
    eyebrow: 'Kart proqramı',
    title: 'Megastore-da Ozio kartınızdan istifadə edin',
    lead: 'Artıq ayrıca mağaza kartı gəzdirməyə ehtiyac yoxdur! Megastore-da Ozio tətbiqindəki rəqəmsal kartınızı kassada təqdim edin.',
    cardText: 'Keşbek kartınız artıq telefonunuzdadır! Ozio tətbiqini yükləyin və alış-veriş zamanı kassada rəqəmsal kartınızı göstərin.',
    stepsTitle: 'Necə istifadə etmək olar',
    steps: [
      { t: 'Ozio-nu yükləyin', d: 'Tətbiq Google Play və App Store-da mövcuddur.' },
      { t: 'Qeydiyyatdan keçin', d: 'Mobil nömrənizlə Ozio hesabı yaradın.' },
      { t: 'Kassada təqdim edin', d: 'Ödənişdən əvvəl kassirə Ozio-nu göstərin.' }
    ]
  },
  b2b: {
    eyebrow: 'Korporativ müştərilər',
    title: 'Korporativ müştərilər üçün topdan satış',
    lead: 'Restoran, kafe, ofis və mağazalar üçün sərfəli topdan qiymətlər, rəsmi sənədləşmə və vaxtında çatdırılma.',
    advantages: [
      { icon: 'box', title: 'Topdan qiymətlər', text: 'Sifariş həcminə görə pilləli endirimlər.' },
      { icon: 'truck', title: 'Çatdırılma', text: 'Bakı, Sumqayıt və Gəncədə obyektə qədər çatdırılma.' },
      { icon: 'doc', title: 'Rəsmi sənədləşmə', text: 'Müqavilə, elektron qaimə və ƏDV hesab-fakturası.' },
      { icon: 'users', title: 'Şəxsi menecer', text: 'Bütün sifarişlər üçün bir əlaqə nöqtəsi.' }
    ],
    formTitle: 'Əməkdaşlıq sorğusu',
    formLead: 'Formu doldurun – menecerimiz 1 iş günü ərzində sizinlə əlaqə saxlayacaq.',
    company: 'Şirkətin adı', companyPh: 'Məsələn: “Dadlı Künc” MMC',
    email: 'E-poçt', emailPh: 'ad@sirket.az',
    type: 'Fəaliyyət növü',
    types: ['Restoran və ya kafe', 'Otel və qonaq evi', 'Ofis və biznes mərkəzi', 'Pərakəndə mağaza', 'Təhsil və ya səhiyyə müəssisəsi', 'Digər'],
    typePh: 'Seçin…',
    message: 'Mesaj', optional: '(istəyə bağlı)',
    messagePh: 'Məsələn: həftədə 2 dəfə meyvə-tərəvəz və içki təchizatı lazımdır.',
    submit: 'Sorğunu göndər',
    errCompany: 'Şirkətin adını yazın (ən azı 2 simvol).',
    errEmail: 'Düzgün e-poçt ünvanı yazın, məsələn: ad@sirket.az.',
    errType: 'Fəaliyyət növünü seçin.',
    successTitle: 'Sorğunuz qəbul olundu!',
    successText: (c: string, e: string) => `Təşəkkür edirik, ${c}. Korporativ satış menecerimiz 1 iş günü ərzində ${e} ünvanına yazacaq.`,
    again: 'Yeni sorğu göndər'
  },
  partner: {
    button: 'Tərəfdaşlıq',
    crumb: 'Korporativ əməkdaşlıq',
    title: 'Korporativ əməkdaşlıq',
    lead: 'Korporativ əməkdaşlıq üçün müraciət edin',
    apply: 'Müraciət et',
    formLead: 'Formu doldurun – əməkdaşımız 1 iş günü ərzində sizinlə əlaqə saxlayacaq.',
    name: 'Ad, soyad və ya şirkət', phone: 'Telefon', email: 'E-poçt', message: 'Mesaj', optional: '(istəyə bağlı)',
    errName: 'Adı yazın (ən azı 2 simvol).',
    errPhone: 'Telefon nömrəsini yazın, məsələn: +994 50 123 45 67.',
    errEmail: 'Düzgün e-poçt ünvanı yazın.',
    submit: 'Müraciəti göndər',
    sent: 'Müraciətiniz qəbul olundu.'
  },
  footer: {
    about: 'Megastore – hər gün təzə məhsullar, sərfəli qiymətlər və rahat alış-veriş.',
    contactTitle: 'Əlaqə',
    hoursTitle: 'İş saatları',
    linksTitle: 'Bölmələr',
    note: 'Saytdakı qiymətlər, məhsul qalığı, ünvanlar və əlaqə məlumatları nümunəvidir.',
    copy: (y: number) => `© ${y} Megastore. Bütün hüquqlar qorunur.`
  },
  toast: {
    added: (n: string) => `${n} səbətə əlavə olundu`,
    removed: (n: string) => `${n} səbətdən çıxarıldı`,
    emptyCart: 'Səbət boşdur – əvvəlcə məhsul əlavə edin.',
    b2b: 'Sorğunuz göndərildi.'
  },
  listing: {
    crumbsLabel: 'Naviqasiya yolu',
    home: 'Ana səhifə',
    all: 'Bütün məhsullar',
    count: (n: number) => `${n} məhsul`,
    found: (n: number) => `${n} məhsul tapıldı`,
    filters: 'Filtrlər',
    category: 'Kateqoriya',
    price: 'Qiymət',
    priceMin: 'Minimum qiymət',
    priceMax: 'Maksimum qiymət',
    onSale: 'Endirimli məhsullar',
    clear: 'Filtri təmizlə',
    sortLabel: 'Sıralama',
    sorts: { pop: 'Populyar məhsullar', asc: 'Qiymət: ucuzdan bahaya', desc: 'Qiymət: bahadan ucuza', name: 'Əlifba sırası', disc: 'Ən böyük endirim' },
    none: 'Bu kateqoriyada hələ məhsul yoxdur.',
    empty: 'Seçdiyiniz filtrlərə uyğun məhsul tapılmadı. Qiymət aralığını genişləndirin və ya filtri təmizləyin.',
    pagination: 'Səhifələmə',
    prevPage: 'Əvvəlki səhifə',
    nextPage: 'Növbəti səhifə',
    pageN: (n: number) => `Səhifə ${n}`,
    promoTitle: 'Bu həftənin endirimləri',
    prev: 'Əvvəlki məhsullar',
    next: 'Növbəti məhsullar'
  },
  months: ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avqust', 'sentyabr', 'oktyabr', 'noyabr', 'dekabr']
} as const;
