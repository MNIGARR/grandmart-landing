/** "İcarəyə verməyə yeriniz var?" səhifəsinin mətnləri (nümunəvi) */
export const LEASE = {
  title: 'İcarəyə verməyə yeriniz var?',
  crumb: 'İcarəyə verməyə yeriniz var?',
  heroText: 'Megastore şəbəkəsini birlikdə böyüdək: uyğun sahənizi bizə təklif edin, qısa zamanda sizinlə əlaqə saxlayaq.',
  heroButton: 'Müraciət et',
  conceptTitle: 'Yerləşmə və əmlak konsepti',
  conceptText: [
    'Megastore marketləri ilə müştərilərimizin yanındayıq: onların yaşadığı və işlədiyi hər yerdə olmağa çalışırıq. Bu məqsədlə yerləşmə portfelimizi sistemləşdirir, filial şəbəkəmizi genişləndirir və mövcud marketlərimizi yeniləyirik.',
    'Alış-veriş adətlərindəki dəyişikliklərə uyğunlaşaraq, əsas diqqəti şəhərdaxili məhəllələrə, ictimai nəqliyyatın, piyada və maşın axınının intensiv olduğu sahələrə yönəldirik. Marketlər şəbəkəsini optimallaşdırmaq və genişləndirmək üçün torpaq sahələrini və mövcud mülkləri nəzərdən keçiririk.'
  ],
  benefitsTitle: 'Bizimlə əməkdaşlığın üstünlükləri:',
  benefits: [
    'Uzunmüddətli əməkdaşlıq (əsasən 10–20 illik müqavilə)',
    'Şirkətin inkişaf və genişlənmə potensialı',
    'İcarə haqlarının düzənli olaraq vaxtında ödənilməsi',
    'İcarə müddəti ərzində əmlakın yaxşı vəziyyətdə qorunub saxlanması',
    'Ərazini məşhur brendlərin cəlb edilməsində dəstək',
    'Maliyyə sabitliyi və öhdəliklərin davamlı yerinə yetirilməsi'
  ],
  reqTitle: 'Əmlaka dair tələblər',
  land: {
    title: 'Torpaq sahələri',
    items: [
      'Əsas yol və ya şosse üzərində olması',
      'Bu yolun kütləvi yaşayış olduğu bir neçə qəsəbəyə aparması',
      'Torpaq sahəsinin ən azı 20 sot olması',
      'Sənədlərinin qaydasında olması (çıxarışın olması arzuolunandır), mülkün girovda olmaması və s.',
      'Görünüş dərəcəsinin yüksək olması'
    ]
  },
  existing: {
    title: 'Mövcud mülklər (obyektlər)',
    items: [
      'Əsas küçədə yerləşməsi (arzuolunandır)',
      '500 metr radiusda ən azı 4000 insanın məskunlaşmış olması',
      'Yüksək piyada axınının olması',
      'İctimai nəqliyyat dayanacaqlarına yaxın yerləşməsi',
      'Parklanma sahəsinin olması (arzuolunandır)',
      'Ticari sahədə yerləşməsi',
      'Ən azı 350 m² ümumi sahənin olması',
      'Görünüş dərəcəsinin yüksək olması'
    ]
  },
  stats: [
    { value: '20 sot', label: 'torpaq sahəsi (ən azı)' },
    { value: '350 m²', label: 'ümumi sahə (ən azı)' },
    { value: '4000+', label: 'sakin, 500 m radiusda' },
    { value: '10–20 il', label: 'əməkdaşlıq müddəti' }
  ],
  formTitle: 'Müraciət formu',
  fields: [
    { name: 'name', label: 'Ad', type: 'text', auto: 'given-name', min: 2, error: 'Adı yazın.' },
    { name: 'surname', label: 'Soyad', type: 'text', auto: 'family-name', min: 2, error: 'Soyadı yazın.' },
    { name: 'email', label: 'E-poçt', type: 'email', auto: 'email', error: 'Düzgün e-poçt ünvanı yazın.' },
    { name: 'phone', label: 'Mobil nömrə', type: 'tel', auto: 'tel', error: 'Nömrəni yazın, məsələn: +994 50 123 45 67.' },
    { name: 'city', label: 'Şəhər', type: 'select', auto: 'off', min: 2, error: 'Şəhəri seçin.' },
    { name: 'district', label: 'Rayon', type: 'select', auto: 'off', min: 2, error: 'Rayonu seçin.' },
    { name: 'street', label: 'Küçə', type: 'select', auto: 'off', min: 2, error: 'Küçəni seçin və ya yazın.' },
    { name: 'area', label: 'Ümumi sahə, m²', type: 'text', auto: 'off', error: 'Sahəni rəqəmlə yazın.' }
  ],
  /** küçə siyahıda yoxdursa: seçiləndə küçə adı əl ilə yazılır */
  streetOther: 'Siyahıda yoxdur – özüm yazacam',
  streetOtherPh: 'Küçənin adı',
  selectPh: 'Seçin…',
  pickCityFirst: 'Əvvəlcə şəhəri seçin',
  pickDistrictFirst: 'Əvvəlcə rayonu seçin',
  fileTitle: 'Fayl əlavə et',
  fileHint: 'Format: .pdf .png .jpeg .jpg (ən çox 10 MB)',
  fileErr: 'Yalnız PDF, PNG və JPG faylları, hər biri 10 MB-dan çox olmamaqla.',
  submit: 'Müraciət göndər',
  sent: 'Müraciətiniz qəbul olundu. Tezliklə sizinlə əlaqə saxlayacağıq.'
} as const;

/** Şəhər → rayon → küçə (nümunəvi siyahı; əsas küçələr). Yeni yer əlavə etmək üçün uyğun yerə sətir artırın. */
export const PLACES: Record<string, Record<string, string[]>> = {
  'Bakı': {
    'Binəqədi': ['Binəqədi şossesi', 'Mir Cəlal küçəsi', 'Akademik Həsən Əliyev küçəsi', '9-cu mikrorayon'],
    'Nərimanov': ['Təbriz küçəsi', 'Atatürk prospekti', 'Əliyar Əliyev küçəsi', 'Ağa Nemətulla küçəsi', 'Fətəli xan Xoyski küçəsi'],
    'Nəsimi': ['Füzuli küçəsi', 'Səməd Vurğun küçəsi', 'Rəşid Behbudov küçəsi', 'Azadlıq prospekti', 'Bülbül prospekti'],
    'Nizami': ['Qara Qarayev prospekti', 'Məhəmməd Hadi küçəsi', 'Fərhad Ağayev küçəsi', 'Elşən Süleymanov küçəsi'],
    'Sabunçu': ['Bakıxanov qəsəbəsi', 'Sabunçu qəsəbəsi', 'Ramana qəsəbəsi', 'Zabrat qəsəbəsi'],
    'Səbail': ['Neftçilər prospekti', 'Üzeyir Hacıbəyov küçəsi', 'İstiqlaliyyət küçəsi', 'Badamdar şossesi'],
    'Suraxanı': ['Hövsan qəsəbəsi', 'Qaraçuxur qəsəbəsi', 'Əhmədli qəsəbəsi', 'Suraxanı qəsəbəsi'],
    'Xətai': ['Xocalı prospekti', 'Nobel prospekti', 'Babək prospekti', 'Mehdi Abbasov küçəsi', 'Səbit Orucov küçəsi'],
    'Xəzər': ['Mərdəkan qəsəbəsi', 'Şüvəlan qəsəbəsi', 'Buzovna qəsəbəsi', 'Türkan qəsəbəsi'],
    'Yasamal': ['Şərifzadə küçəsi', 'Həsən bəy Zərdabi prospekti', 'İnşaatçılar prospekti', 'Hüseyn Cavid prospekti', 'Mətbuat prospekti'],
    'Qaradağ': ['Lökbatan qəsəbəsi', 'Sahil qəsəbəsi', 'Ələt qəsəbəsi'],
    'Pirallahı': ['Pirallahı qəsəbəsi']
  },
  'Sumqayıt': {
    'Sumqayıt şəhəri': ['Heydər Əliyev prospekti', 'Sülh küçəsi', 'Azadlıq küçəsi', 'Nizami küçəsi'],
    'Corat qəsəbəsi': ['Mərkəzi küçə'],
    'H. Z. Tağıyev qəsəbəsi': ['Mərkəzi küçə']
  },
  'Abşeron': {
    'Xırdalan': ['Heydər Əliyev prospekti', '28 May küçəsi', 'Bakı–Sumqayıt şossesi'],
    'Masazır': ['Masazır yolu'],
    'Mehdiabad': ['Mərkəzi küçə']
  },
  'Gəncə': {
    'Kəpəz': ['Heydər Əliyev prospekti', 'Atatürk prospekti', 'Cavad xan küçəsi'],
    'Nizami': ['Nizami Gəncəvi küçəsi', 'Şah İsmayıl Xətai prospekti']
  },
  'Mingəçevir': { 'Mingəçevir şəhəri': ['Heydər Əliyev prospekti', 'Zərifə Əliyeva küçəsi'] },
  'Şəki': { 'Şəki şəhəri': ['Mirzə Fətəli Axundov prospekti', 'Rəşidbəy Əfəndiyev küçəsi'] },
  'Lənkəran': { 'Lənkəran şəhəri': ['Heydər Əliyev prospekti', 'Hüseyn Cavid küçəsi'] },
  'Şirvan': { 'Şirvan şəhəri': ['Heydər Əliyev prospekti', 'Nizami küçəsi'] }
};
