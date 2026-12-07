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
    { name: 'city', label: 'Şəhər', type: 'text', auto: 'address-level2', min: 2, error: 'Şəhəri yazın.' },
    { name: 'district', label: 'Rayon', type: 'text', auto: 'off', min: 2, error: 'Rayonu yazın.' },
    { name: 'street', label: 'Küçə', type: 'text', auto: 'street-address', min: 2, error: 'Küçəni yazın.' },
    { name: 'area', label: 'Ümumi sahə, m²', type: 'text', auto: 'off', error: 'Sahəni rəqəmlə yazın.' }
  ],
  fileTitle: 'Fayl əlavə et',
  fileHint: 'Format: .pdf .png .jpeg .jpg (ən çox 10 MB)',
  fileErr: 'Yalnız PDF, PNG və JPG faylları, hər biri 10 MB-dan çox olmamaqla.',
  submit: 'Müraciət göndər',
  sent: 'Müraciətiniz qəbul olundu. Tezliklə sizinlə əlaqə saxlayacağıq.'
} as const;
