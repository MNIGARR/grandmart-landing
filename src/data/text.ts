/* Azərbaycan dili mətnləri. Başqa dil/brend üçün bu faylı kopyalayıb dəyişin. */
export const TEXT = {
  ui: {
    skip: 'Əsas məzmuna keç',
    homeLabel: 'Megastore – ana səhifə',
    navLabel: 'Əsas menyu',
    close: 'Bağla',
    menuOpen: 'Menyunu aç', menuClose: 'Menyunu bağla',
    themeToDark: 'Tünd temaya keç', themeToLight: 'Açıq temaya keç',
    favLabel: (n: number) => `Sevimlilər: ${n} məhsul`,
    cartLabel: (n: number) => `Səbət: ${n} məhsul`
  },
  nav: [
    { href: '#virtual', label: 'Oyun' },
    { href: '#katalog', label: 'Endirimlər' },
    { href: '/kampaniyalar', label: 'Kampaniyalar' },
    { href: '#loyalliq', label: 'Ozio' },
    { href: '/xeberler', label: 'Xəbərlər' },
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
    label: 'Məhsul kateqoriyaları',
    count: (n: number) => `${n} məhsul`
  },
  search: {
    label: 'Məhsul və ya kateqoriya axtar',
    placeholder: 'Məhsul və ya kateqoriya axtarın…',
    resultsLabel: 'Axtarış nəticələri',
    categories: 'Kateqoriyalar',
    products: 'Məhsullar',
    empty: (q: string) => `“${q}” üzrə heç nə tapılmadı. Başqa söz yoxlayın, məsələn: süd, alma, çay.`,
    count: (n: number) => `${n} nəticə tapıldı`
  },
  hero: {
    label: 'Mövsümi kampaniyalar',
    quickLabel: 'Sürətli keçidlər',
    pause: 'Avtomatik keçidi dayandır', play: 'Avtomatik keçidi başlat',
    dot: (i: number, t: string) => `${i}-ci slayd: ${t}`,
    slideOf: (i: number, n: number) => `${i} / ${n}`,
    quick: [
      { label: 'Alış-veriş oyunu', action: 'virtual' },
      { label: 'Endirimlər', action: 'sale' },
      { label: 'Kampaniyalar', action: 'deals' },
      { label: 'Ozio', action: 'loyalty' },
      { label: 'Korporativ sifariş', action: 'b2b' }
    ]
  },
  catalog: {
    eyebrow: 'Bu həftə',
    title: 'Endirimli məhsullar',
    lead: 'Məhsulu aşağıdakı arabaya sürüşdürün və ya “+” düyməsinə basın.',
    allProducts: 'Bütün məhsullar',
    details: (n: string, p: string) => `${n}, ${p} – ətraflı bax və ya arabaya sürüşdür`,
    addTo: (n: string) => `${n} – səbətə at`,
    favAdd: (n: string) => `${n} – sevimlilərə əlavə et`
  },
  product: {
    add: 'Səbətə əlavə et',
    fav: 'Sevimlilərə əlavə et',
    unfav: 'Sevimlilərdən çıxar',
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
    checkout: 'Sifarişi rəsmiləşdir'
  },
  deals: {
    eyebrow: 'Təkliflər',
    title: 'Kampaniyalar',
    lead: 'Həftəlik endirimlər, mövsümi təkliflər və Ozio istifadəçiləri üçün şərtlər. Hər kampaniyanın şərtlərini ətraflı oxuyun.',
    boxTitle: 'Həftənin ən sərfəli təklifləri',
    boxLead: 'Kampaniyanın bitməsinə qalan vaxt:',
    days: 'gün', hours: 'saat', minutes: 'dəq', seconds: 'san',
    cta: 'Endirimli məhsullar',
    timerLabel: (d: number, h: number, m: number) => `Kampaniyanın bitməsinə ${d} gün ${h} saat ${m} dəqiqə qalıb`
  },
  brochure: {
    title: 'Rəqəmsal endirim jurnalı',
    text: 'Filialın endirim flayeri onlayn: məhsullar və endirimli qiymətlər bir səhifədə.',
    cta: 'Jurnalı aç',
    newTab: '(yeni pəncərədə açılır)'
  },
  campaigns: {
    title: 'Aktiv kampaniyalar',
    filterLabel: 'Kampaniya növü',
    more: 'Ətraflı',
    period: 'Müddət:',
    terms: 'Şərtlər',
    products: 'Kampaniya məhsulları'
  },
  loyalty: {
    eyebrow: 'Kart proqramı',
    title: 'Megastore-da kartınız – Ozio',
    lead: 'Ayrıca mağaza kartı daşımağa ehtiyac yoxdur: Megastore-da kart kimi Ozio tətbiqi işləyir.',
    cardText: 'Keşbek kartınız telefonunuzda. Tətbiqi yükləyin və kassada Ozio-nu təqdim edin.',
    stepsTitle: 'Necə istifadə etmək olar',
    steps: [
      { t: 'Ozio-nu yükləyin', d: 'Tətbiq Google Play və App Store-da mövcuddur.' },
      { t: 'Qeydiyyatdan keçin', d: 'Mobil nömrənizlə Ozio hesabı yaradın.' },
      { t: 'Kassada təqdim edin', d: 'Ödənişdən əvvəl kassirə Ozio-nu göstərin.' }
    ]
  },
  b2b: {
    eyebrow: 'Korporativ müştərilər',
    title: 'B2B və topdan təchizat',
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
    button: 'Partnyorluq',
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
    favOn: (n: string) => `${n} sevimlilərə əlavə olundu`,
    favOff: (n: string) => `${n} sevimlilərdən çıxarıldı`,
    noFav: 'Hələ sevimli məhsulunuz yoxdur – etiketdəki ♥ düyməsinə basın.',
    order: (no: string, s: string) => `Sifarişiniz qəbul olundu! Nömrə: ${no}. Məbləğ: ${s}. Tezliklə sizinlə əlaqə saxlayacağıq.`,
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
    onlyFav: 'Sevimlilərim',
    clear: 'Filtri təmizlə',
    sortLabel: 'Sıralama',
    sorts: { pop: 'Populyar məhsullar', asc: 'Qiymət: ucuzdan bahaya', desc: 'Qiymət: bahadan ucuza', name: 'Əlifba sırası', disc: 'Ən böyük endirim' },
    empty: 'Seçdiyiniz filtrlərə uyğun məhsul tapılmadı. Qiymət aralığını genişləndirin və ya filtri təmizləyin.',
    promoTitle: 'Endirimli məhsullar',
    prev: 'Əvvəlki məhsullar',
    next: 'Növbəti məhsullar'
  },
  months: ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avqust', 'sentyabr', 'oktyabr', 'noyabr', 'dekabr']
} as const;
