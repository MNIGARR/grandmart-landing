import { compareAz } from '@/lib/az-sort';

/** Filial: ünvan məlum deyilsə yalnız ad göstərilir, xəritə linki adla axtarır. Yeni filialı bura əlavə edin – siyahı özü əlifba ilə düzülür. */
type Store = { name: string; address?: string; open24?: boolean };

const STORES: Store[] = [
  { name: 'Altes Plaza' },
  { name: 'Əhmədli 2', address: 'Sarayevo küçəsi 8C', open24: true },
  { name: 'Bakıxanov', address: 'Muxtar Fətəliyev küçəsi', open24: true },
  { name: 'Bülbülə', address: 'Səttar Bəhlulzadə küçəsi 50, Bülbülə qəsəbəsi', open24: true },
  { name: 'Buzovna' },
  { name: 'Günəşli' },
  { name: 'Hökməli' },
  { name: 'Masazır' },
  { name: 'Neftçilər', address: 'Rüstəm Rüstəmov küçəsi 35' },
  { name: 'Saray' },
  { name: 'Xalqlar Dostluğu', address: 'Bəhruz Nuriyev küçəsi 79' }
].sort((a, b) => compareAz(a.name, b.name));

/* "Müştəri xidmətləri" səhifəsinin mətnləri. FAQ və şərtlər nümunəvidir – yayımdan əvvəl dəqiqləşdirilməlidir. */
export const SERVICE = {
  title: 'Müştəri xidmətləri',
  lead: 'Sizin rəyiniz bizim üçün vacibdir',
  contact: {
    title: 'Əlaqə', addressLabel: 'Baş ofis', address: 'Bəşir Bünyadov küçəsi 134, Bakı (Bakıxanov qəsəbəsi)', callLabel: 'Qaynar xətt', call: '*0000',
    storesTitle: 'Megastore filialları', storesLabel: 'Filial seçin', route: 'Yol tarifi', open24: '24 saat',
    allLabel: 'Bütün Megastore marketləri', allText: (n: number) => `Azərbaycan üzrə ${n} filial · xəritədə hamısı göstərilir`,
    stores: STORES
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
