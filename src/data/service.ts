import { compareAz } from '@/lib/az-sort';

/**
 * Filial: ünvan məlum deyilsə yalnız ad göstərilir. Yeni filialı bura əlavə edin – siyahı özü əlifba ilə düzülür.
 * Ünvanlar Google Maps-dəki Megastore kartlarından, `at` – xəritədəki yer [uzunluq, en] OpenStreetMap-dən (ev nömrəsi və ya OSM-dəki Megastore nöqtəsi).
 * `approx` – ev nömrəsi tapılmadı, küçə/qəsəbə üzrə təxmini yer: xəritə bina səviyyəsinə enmir.
 * `city` – Bakıdan kənardakı filiallar üçün: Waze / Google Maps axtarışı ona görə qurulur (standart: Bakı).
 */
type Store = { name: string; address?: string; city?: string; open24?: boolean; at: [lng: number, lat: number]; approx?: boolean };

const STORES = ([
  { name: '28 May', address: 'Nizami küçəsi 129A', at: [49.85490, 40.37743] },
  { name: 'AF Mall', address: 'Səməd Vurğun küçəsi 34, Nəsimi rayonu', open24: true, at: [49.84162, 40.37644] },
  { name: 'Altes Plaza', address: 'İsmayıl Qutqaşınlı küçəsi 507/512', open24: true, at: [49.82104, 40.36816] },
  { name: 'Ayna Sultanova', address: 'Səttar Bəhlulzadə küçəsi 10A', open24: true, at: [49.84280, 40.41425] },
  { name: 'Əhmədli 1', address: 'Sarayevo küçəsi 23', at: [49.96493, 40.38672] },
  { name: 'Əhmədli 2', address: 'Sarayevo küçəsi 8C', open24: true, at: [49.95607, 40.38570] },
  { name: 'Bakıxanov', address: 'Muxtar Fətəliyev küçəsi', open24: true, at: [49.96581, 40.41831] },
  { name: 'Bülbülə', address: 'Səttar Bəhlulzadə küçəsi 50, Bülbülə qəsəbəsi', open24: true, at: [49.98352, 40.43336] },
  { name: 'Buzovna', address: 'Ağaəmi Rəhimov küçəsi 7A, Buzovna qəsəbəsi', open24: true, at: [50.06748, 40.52590] },
  { name: 'Günəşli', address: 'İnqilab İsmayılov küçəsi 5C', at: [49.96937, 40.36298] },
  { name: 'Hökməli', address: 'Koroğlu küçəsi 19, Hökməli qəsəbəsi', city: 'Abşeron', at: [49.73006, 40.43631] },
  { name: 'Masazır', address: 'Əliağa Vahid küçəsi, Masazır', city: 'Abşeron', at: [49.75494, 40.47994] },
  { name: 'Neapol', address: 'Neapol küçəsi 2', open24: true, at: [49.96449, 40.38200] },
  { name: 'Neftçilər', address: 'Rüstəm Rüstəmov küçəsi 35', at: [49.94501, 40.41150] },
  { name: 'Quba', address: 'Tofiq Əhmədov küçəsi 1, Heydər Əliyev prospekti', city: 'Quba', open24: true, at: [48.52873, 41.36314] },
  { name: 'Radiozavod', address: 'Xudu Məmmədov küçəsi 1C', open24: true, at: [49.94470, 40.37294] },
  { name: 'Saray', address: 'Bakı–Quba şossesi, 23-cü km', city: 'Abşeron', open24: true, at: [49.68907, 40.52205] },
  { name: 'Xalqlar Dostluğu', address: 'Bəhruz Nuriyev küçəsi 79', at: [49.95013, 40.39892] },
  { name: 'Xırdalan', address: 'Həzi Aslanov küçəsi, Xırdalan', city: 'Xırdalan', at: [49.74491, 40.45453] }
] satisfies Store[]).sort((a, b) => compareAz(a.name, b.name)) as Store[];

/* "Müştəri xidmətləri" səhifəsinin mətnləri. FAQ və şərtlər nümunəvidir – yayımdan əvvəl dəqiqləşdirilməlidir. */
export const SERVICE = {
  title: 'Müştəri xidmətləri',
  lead: 'Sizin rəyiniz bizim üçün vacibdir',
  contact: {
    title: 'Əlaqə', addressLabel: 'Baş ofis', address: 'Bəşir Bünyadov küçəsi 134, Bakı (Bakıxanov qəsəbəsi)', callLabel: 'Qaynar xətt', call: '*0000',
    storesTitle: 'Megastore filialları', storesLabel: 'Filial seçin', route: 'Yol tarifi', open24: '24 saat',
    allLabel: 'Bütün Megastore marketləri', allText: (n: number) => `Azərbaycan üzrə ${n} filial · xəritədə hamısı göstərilir`,
    stores: STORES,
    map: {
      loading: 'Xəritə yüklənir…', nearest: 'Ən yaxın filial', locating: 'Yeriniz axtarılır…',
      noLocation: 'Yerinizi müəyyən etmək olmadı', you: 'Siz buradasınız', showAll: 'Hamısını göstər',
      onMap: 'Bu xəritədə', routing: 'Marşrut hesablanır…', noRoute: 'Marşrut tapılmadı, Waze və ya Google Maps-i yoxlayın',
      modes: { car: 'Maşınla', foot: 'Piyada' }, modesLabel: 'Hərəkət növü', closeRoute: 'Marşrutu bağla',
      hour: 'saat', min: 'dəq', km: 'km', m: 'm'
    }
  },
  rent: { title: 'İcarəyə verməyə yeriniz var?', text: 'Yeni Megastore filialı üçün uyğun sahəniz varsa, bizə yazın.', more: 'Ətraflı bax' },
  tabsLabel: 'Müştəri xidmətləri bölmələri',
  tabs: { form: 'Rəy bildirmək', faq: 'Tez-tez verilən suallar', rights: 'İstehlakçı hüquqlarının qorunması' },
  form: {
    name: 'Tam ad', email: 'E-poçt', phone: 'Mobil nömrə', type: 'Müraciətin növü', typePh: 'Seçin…',
    types: ['Təklif', 'Şikayət', 'Sual', 'Təşəkkür', 'Digər'],
    message: 'Müraciət barədə məlumat',
    filesTitle: 'Foto və ya sənəd əlavə edə bilərsiniz (ehtiyac varsa)',
    files: ['Məhsulun şəkli', 'Qəbz', 'Əlavə material'],
    format: 'Format: .pdf .png .jpeg .jpg (maks. 5 MB)',
    tooBig: 'Fayl 5 MB-dan böyükdür.',
    submit: 'Göndər',
    errName: 'Adınızı yazın (ən azı 2 simvol).',
    errEmail: 'Düzgün e-poçt yazın.',
    errPhone: 'Mobil nömrəni yazın, məsələn: 050 123 45 67.',
    errType: 'Müraciətin növünü seçin.',
    errMessage: 'Müraciəti qısaca izah edin.',
    successTitle: 'Müraciətiniz qeydə alındı',
    successText: (name: string) => `Təşəkkür edirik, ${name}! Əməkdaşımız sizinlə əlaqə saxlayacaq.`,
    again: 'Yeni müraciət'
  },
  faq: [
    { q: 'Mağazalar hansı saatlarda açıqdır?', a: 'Hər gün 08:00-dan 23:00-dək. Bayram günlərində saatlar dəyişə bilər, bu barədə Xəbərlər bölməsində yazırıq.' },
    { q: 'Megastore-un mağaza kartı var?', a: 'Ayrıca kart yoxdur: kart kimi Ozio tətbiqi işləyir. Tətbiqi yükləyin və kassada təqdim edin.' },
    { q: 'Endirimlər nə vaxt yenilənir?', a: 'Həftəlik endirimlər hər həftə yenilənir. Cari təklifləri Kampaniyalar səhifəsində görə bilərsiniz.' },
    { q: 'Korporativ və topdan sifarişi necə verim?', a: 'Tərəfdaşlıq səhifəsindən müraciət edin və ya b2b@megastore.az ünvanına yazın.' }
  ],
  rightsIntro: 'Alış-verişdə hüquqlarınız qorunur. Bunları bilmək problemi tez həll etməyə kömək edir.',
  rights: [
    { t: 'Qəbzi saxlayın', d: 'Müraciətə baxılarkən qəbz alışı təsdiq edir.' },
    { t: 'Keyfiyyətsiz məhsul', d: 'Keyfiyyətsiz və ya yararlılıq müddəti bitmiş məhsul barədə mağaza əməkdaşına, yaxud qaynar xəttə dərhal məlumat verin.' },
    { t: 'Qiymət fərqi', d: 'Etiketdəki qiymətlə kassadakı qiymət fərqlidirsə, ödənişdən əvvəl kassirə bildirin.' },
    { t: 'Qaytarma və dəyişdirmə', d: '“İstehlakçıların hüquqlarının müdafiəsi haqqında” Azərbaycan Respublikasının Qanununa uyğun aparılır.' }
  ],
  help: { title: 'Hüququnuz pozulub?', text: 'Bizə yazın və ya qaynar xəttə zəng edin.', write: 'Müraciət yaz' }
} as const;
