/* Azərbaycan dili mətnləri. Başqa dil/brend üçün bu faylı kopyalayıb dəyişin. */
export const TEXT = {
  ui: {
    skip: 'Əsas məzmuna keç',
    homeLabel: 'Grandmart – ana səhifə',
    navLabel: 'Əsas menyu',
    close: 'Bağla',
    menuOpen: 'Menyunu aç', menuClose: 'Menyunu bağla',
    themeToDark: 'Tünd temaya keç', themeToLight: 'Açıq temaya keç',
    favLabel: (n: number) => `Sevimlilər: ${n} məhsul`,
    cartLabel: (n: number) => `Səbət: ${n} məhsul`
  },
  nav: [
    { href: '#virtual', label: 'Virtual mağaza' },
    { href: '#katalog', label: 'Endirimlər' },
    { href: '#kampaniyalar', label: 'Kampaniyalar' },
    { href: '#loyalliq', label: 'Grandmart Kart' }
  ],
  mega: {
    button: 'Məhsullar',
    label: 'Məhsul kateqoriyaları',
    allIn: (n: string) => `“${n}” – bütün məhsullar`,
    allSub: (n: string) => `“${n}” rəfinə keç`,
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
      { label: 'Virtual mağaza', action: 'virtual' },
      { label: 'Endirimlər', action: 'sale' },
      { label: 'Kampaniyalar', action: 'deals' },
      { label: 'Grandmart Kart', action: 'loyalty' },
      { label: 'Korporativ sifariş', action: 'b2b' }
    ]
  },
  catalog: {
    eyebrow: 'Bu həftə',
    title: 'Endirimli məhsullar',
    lead: 'Məhsulu aşağıdakı arabaya sürüşdürün və ya “+” düyməsinə basın.',
    allSale: (n: number) => `Bütün endirimlər (${n})`,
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
    lead: 'Həftəlik endirimlər, mövsümi təkliflər və kart sahibləri üçün xüsusi şərtlər. Hər kampaniyanın şərtlərini ətraflı oxuyun.',
    boxTitle: 'Həftənin ən sərfəli təklifləri',
    boxLead: 'Kampaniyanın bitməsinə qalan vaxt:',
    days: 'gün', hours: 'saat', minutes: 'dəq', seconds: 'san',
    cta: 'Endirimli məhsullar',
    timerLabel: (d: number, h: number, m: number) => `Kampaniyanın bitməsinə ${d} gün ${h} saat ${m} dəqiqə qalıb`
  },
  brochure: {
    title: 'Rəqəmsal broşur',
    range: (r: string) => `Kataloq ${r} tarixləri üçün keçərlidir`,
    prev: 'Əvvəlki',
    next: 'Növbəti',
    page: (i: number, n: number) => `Səhifə ${i} / ${n}`,
    coverTitle: 'Həftəlik broşur',
    coverText: 'Kateqoriyalar üzrə qiymətlər və endirimlər. Səhifələri vərəqləyin.',
    items: (n: number) => `${n} məhsul`
  },
  virtual: {
    eyebrow: 'Virtual mağaza',
    title: 'Grandmart-a daxil olun',
    lead: 'Səhifəni aşağı sürüşdürün – rəflər arasında gəzin. Məhsulu klikləyin və ya sürüşdürüb arabaya buraxın: bu, saytın real səbətidir.',
    hint: 'Aşağı sürüşdürün',
    skip: 'Endirimlərə keç',
    loading: 'Virtual mağaza yüklənir…',
    fail: 'Virtual mağaza bu cihazda açıla bilmədi. Məhsulları kataloqdan seçə bilərsiniz.',
    chipsLabel: 'Bu rəfdəki məhsullar',
    stopsLabel: 'Mağaza bölmələri',
    canvasLabel: 'Grandmart supermarketinin 3D görünüşü: rəflər arasında gəzinti. Eyni məhsulları aşağıdakı siyahıdan və kataloqdan da seçə bilərsiniz.',
    tip: { idle: 'Klik: səbətə at · Sürüşdür: özün qoy', move: 'Səbətin üstünə sürüşdür', drop: 'Burax: səbətə düşəcək' }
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
    eyebrow: 'Sadiqlik proqramı',
    title: 'Grandmart Kart',
    lead: 'Hər alışdan keşbek qazanın, bonusları istənilən filialda ödənişdə istifadə edin. Kart pulsuzdur.',
    stepsTitle: 'Kartı necə əldə etmək olar',
    steps: [
      { t: 'Kassaya yaxınlaşın', d: 'İstənilən Grandmart filialında kassirə kart istədiyinizi bildirin.' },
      { t: 'Qeydiyyatdan keçin', d: 'Şəxsiyyət vəsiqəsi və mobil nömrə ilə 1 dəqiqəyə anketi doldurun.' },
      { t: 'Bonus qazanın', d: 'Növbəti alışdan etibarən hər ödənişdən 3% bonus balansınıza yazılır.' }
    ],
    faqTitle: 'Tez-tez verilən suallar',
    faq: [
      { q: 'Kartın qiyməti nədir?', a: 'Kart pulsuzdur, illik və ya aylıq ödəniş yoxdur.' },
      { q: 'Bonusları necə xərcləyə bilərəm?', a: 'Kassada ödəniş zamanı bonus balansınızın istənilən hissəsini ödənişə yönəltmək olar.' },
      { q: 'Bonusun müddəti varmı?', a: 'Bonuslar son alışdan sonra 12 ay ərzində keçərlidir.' },
      { q: 'Kartı itirsəm nə etməliyəm?', a: 'Qaynar xəttə zəng edin; kart bloklanır, balans yeni karta köçürülür.' }
    ],
    ctaTitle: 'Kartı bu gün əldə edin',
    ctaLead: 'Növbəti alışdan etibarən keşbek qazanmağa başlayın.',
    cardHolder: 'Grandmart Kart',
    cardCashback: 'keşbek',
    calcTitle: 'Nə qədər qənaət edəcəksiniz?',
    calcLead: 'Aylıq alış-veriş xərcinizi seçin – keşbek avtomatik hesablanacaq.',
    spendLabel: 'Aylıq xərc',
    monthly: 'Aylıq keşbek',
    yearly: 'İllik qənaət',
    note: 'Hesablama 3% keşbek dərəcəsi ilə aparılır. Kampaniya məhsullarında əlavə bonuslar verilə bilər.',
    cta: 'Kartı əldə et',
    ctaToast: 'Bonus kartını istənilən Grandmart kassasında şəxsiyyət vəsiqəsi ilə pulsuz əldə edə bilərsiniz.',
    benefits: [
      { icon: 'cash', title: 'Hər alışdan 3% keşbek', text: 'Bonuslar dərhal balansınıza yazılır.' },
      { icon: 'tag', title: 'Yalnız kart sahiblərinə qiymətlər', text: 'Hər həftə seçilmiş məhsullarda xüsusi endirim.' },
      { icon: 'gift', title: 'Ad günü hədiyyəsi', text: 'Ad gününüz ərəfəsində əlavə bonus ballar.' },
      { icon: 'store', title: 'Bütün filiallarda keçərli', text: 'Bakı, Sumqayıt və Gəncədə bonusla ödəniş.' }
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
    about: 'Grandmart – hər gün təzə məhsullar, sərfəli qiymətlər və rahat alış-veriş.',
    contactTitle: 'Əlaqə',
    hoursTitle: 'İş saatları',
    linksTitle: 'Bölmələr',
    note: 'Saytdakı qiymətlər, məhsul qalığı, ünvanlar və əlaqə məlumatları nümunəvidir.',
    copy: (y: number) => `© ${y} Grandmart. Bütün hüquqlar qorunur.`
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
