import { compareAz } from '@/lib/az-sort';
import { PORTAL_BRANDS } from '@/data/brands';

/**
 * Filial: ünvan məlum deyilsə yalnız ad göstərilir. Yeni filialı bura əlavə edin – siyahı özü əlifba ilə düzülür.
 * Ünvanlar Google Maps-dəki Megastore kartlarından, `at` – xəritədəki yer [uzunluq, en] OpenStreetMap-dən (ev nömrəsi və ya OSM-dəki Megastore nöqtəsi).
 * `approx` – ev nömrəsi tapılmadı, küçə/qəsəbə üzrə təxmini yer: xəritə bina səviyyəsinə enmir.
 * `city` – Bakıdan kənardakı filiallar üçün: Waze / Google Maps axtarışı ona görə qurulur (standart: Bakı).
 */
type Store = { name: string; address?: string; city?: string; open24?: boolean; at: [lng: number, lat: number]; approx?: boolean };

/** Xəritədəki şəbəkə: Megastore + qrupun digər marketləri. Rəng qarşılama səhifəsindəki brend rəngidir (brands.ts) */
export type StoreBrandId = 'megastore' | 'grandmart' | 'bolmart' | 'novashome';
/** Siyahıda və xəritədə brendlərin sırası: Megastore həmişə birinci */
export const STORE_BRAND_ORDER: readonly StoreBrandId[] = ['megastore', 'grandmart', 'bolmart', 'novashome'];
const brandColor = (id: string) => PORTAL_BRANDS.find((b) => b.id === id)!.color;
/**
 * mark: pində və filial siyahısında nişan – loqodan kəsilmiş simvol (public/brand/pin). plate: rəngli nişan ağ dairədə, ağ nişan birbaşa brend rəngində.
 * Xəritədə Megastore-un pini öz vektor "M" nişanı ilə çəkilir (StoreMap); şəkli siyahı üçündür.
 */
export const STORE_BRANDS: Record<StoreBrandId, { name: string; color: string; mark: { src: string; plate: boolean } }> = {
  megastore: { name: 'Megastore', color: brandColor('megastore'), mark: { src: '/brand/pin/megastore.png', plate: true } },
  grandmart: { name: 'Grandmart', color: brandColor('grandmart'), mark: { src: '/brand/pin/grandmart.png', plate: true } },
  bolmart: { name: 'Bolmart', color: brandColor('bolmart'), mark: { src: '/brand/pin/bolmart.png', plate: true } },
  novashome: { name: 'Novas Home', color: brandColor('novashome'), mark: { src: '/brand/pin/novashome.png', plate: false } }
};
export type NetworkStore = Store & { brand: StoreBrandId };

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

/**
 * Grandmart, Bolmart və Novas Home filialları – OpenStreetMap-dəki market nöqtələri (2026-12).
 * Megastore-a çevrilmiş köhnə Grandmart nöqtələri (Altes Plaza, AF Mall) buraya daxil edilməyib.
 * Novas Home-un Ayna Sultanova və Xalqlar Dostluğu mağazaları kataloq ünvanına görədir: Megastore ilə eyni binada,
 * pinlər üst-üstə düşməsin deyə bir az yana çəkilib. Siyahını yayımdan əvvəl brendlərlə dəqiqləşdirin.
 */
const GROUP: Record<Exclude<StoreBrandId, 'megastore'>, Store[]> = {
  grandmart: [
    { name: 'Bakıxanov', address: 'Əli Kərim küçəsi, Bakıxanov qəsəbəsi', at: [49.95733, 40.42165] },
    { name: 'Dərnəgül', address: 'Cəfər Xəndan küçəsi 26/1, Binəqədi rayonu', at: [49.83386, 40.41623] },
    { name: 'Həsən Məcidov', address: 'Həsən Məcidov küçəsi, Yasamal rayonu', at: [49.81007, 40.38362] },
    { name: 'Mərdəkan 1', address: 'Almas İldırım küçəsi, Mərdəkan', at: [50.13222, 40.48665] },
    { name: 'Mərdəkan 2', address: 'Nüsrət Məmmədov küçəsi, Mərdəkan', at: [50.12974, 40.48640] },
    { name: 'Nərimanov', address: 'Aşıq Alı küçəsi 2, Nərimanov rayonu', at: [49.86020, 40.39860] },
    { name: 'Novxanı', address: 'Heydər Əliyev küçəsi, Novxanı', city: 'Abşeron', at: [49.78346, 40.54089] },
    { name: 'Suraxanı', address: 'Əli İsazadə küçəsi, Suraxanı rayonu', at: [50.10754, 40.41776] },
    { name: 'Şıxəli Qurbanov', address: 'Şıxəli Qurbanov küçəsi, Yasamal rayonu', at: [49.83123, 40.37804] },
    { name: 'Xırdalan', address: 'Heydər Əliyev prospekti, Xırdalan', city: 'Xırdalan', at: [49.73906, 40.45412] },
    { name: 'Zabrat', address: 'Zabrat şossesi, Zabrat qəsəbəsi', at: [49.95436, 40.49153] }
  ],
  bolmart: [
    { name: 'Aşıq Molla Cümə', address: 'Aşıq Molla Cümə küçəsi 46C, Nərimanov rayonu', at: [49.85756, 40.41067] },
    { name: 'Binəqədi', address: 'Mir Cəlal küçəsi 314, Binəqədi qəsəbəsi', at: [49.81521, 40.42129] },
    { name: 'Əhmədli', address: 'Nəsrəddin Tusi küçəsi, Əhmədli', at: [49.96080, 40.37546] },
    { name: 'Gəncə 1', address: 'Şah İsmayıl Xətai prospekti', city: 'Gəncə', at: [46.38614, 40.68857] },
    { name: 'Gəncə 2', address: '3-cü mikrorayon, Sadıllı', city: 'Gəncə', at: [46.37374, 40.69766] },
    { name: 'Haqverdiyev', address: 'Əbdürrəhim bəy Haqverdiyev küçəsi, Yasamal rayonu', at: [49.81021, 40.38010] },
    { name: 'Kamil Balakişiyev', address: 'Kamil Balakişiyev küçəsi, Nizami rayonu', at: [49.94019, 40.40956] },
    { name: 'Mehdiabad', address: 'Səməd Vurğun küçəsi, Mehdiabad', city: 'Abşeron', at: [49.85598, 40.50164] },
    { name: 'Mirzə Qədim İrəvani', address: 'Mirzə Qədim İrəvani küçəsi 53, Nərimanov rayonu', at: [49.86230, 40.39389] },
    { name: 'Qaraçuxur', address: 'Cəlal Qurbanov küçəsi, Qaraçuxur', at: [49.97634, 40.39968] },
    { name: 'Sabunçu', address: 'Sabunçu–Zabrat şossesi, Sabunçu rayonu', at: [49.93498, 40.44679] },
    { name: 'Salamzadə', address: 'Əbdülvahab Salamzadə küçəsi, Nəsimi rayonu', at: [49.81620, 40.39855] },
    { name: 'Səməd Vurğun', address: 'Səməd Vurğun küçəsi 109, Nəsimi rayonu', at: [49.83803, 40.38307] },
    { name: 'Təbriz', address: 'Təbriz küçəsi, Nərimanov rayonu', at: [49.85064, 40.38531] },
    { name: 'Xırdalan', address: 'Heydər Əliyev prospekti, Xırdalan', city: 'Xırdalan', at: [49.73062, 40.45948] },
    { name: 'Yeni Yasamal', address: 'Əsəd Əhmədov küçəsi 19, Yasamal rayonu', at: [49.79450, 40.39423] }
  ],
  novashome: [
    { name: 'Ayna Sultanova', address: 'Səttar Bəhlulzadə küçəsi 10A', at: [49.84320, 40.41440] },
    { name: 'Novxanı', address: 'Vəli Məmmədov küçəsi, Novxanı', city: 'Abşeron', at: [49.78281, 40.53677] },
    { name: 'Xalqlar Dostluğu', address: 'Bəhruz Nuriyev küçəsi 79', at: [49.95053, 40.39907] }
  ]
};

/** Xəritə və siyahı üçün bütün şəbəkə: brendlər STORE_BRAND_ORDER sırası ilə, hər brendin filialları əlifba ilə */
const NETWORK: NetworkStore[] = STORE_BRAND_ORDER.flatMap((brand) =>
  (brand === 'megastore' ? STORES : [...GROUP[brand]].sort((a, b) => compareAz(a.name, b.name))).map((s) => ({ ...s, brand })));

/* "Müştəri xidmətləri" səhifəsinin mətnləri. FAQ və şərtlər nümunəvidir – yayımdan əvvəl dəqiqləşdirilməlidir. */
export const SERVICE = {
  title: 'Müştəri xidmətləri',
  lead: 'Sizin rəyiniz bizim üçün vacibdir',
  contact: {
    title: 'Əlaqə', addressLabel: 'Baş ofis', address: 'Bəşir Bünyadov küçəsi 134, Bakı (Bakıxanov qəsəbəsi)', callLabel: 'Qaynar xətt', call: '*0000',
    storesTitle: 'Filiallarımız', storesLabel: 'Filial seçin', route: 'Yol tarifi', open24: '24 saat',
    allLabel: 'Bütün marketlər', allText: (n: number) => `Megastore, Grandmart, Bolmart, Novas Home · ${n} filial`,
    /** Megastore filialları (sifarişi götürmə yeri də bunlardır) */
    stores: STORES,
    /** Xəritədəki bütün filiallar, brendi ilə */
    network: NETWORK,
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
