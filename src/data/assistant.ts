/* Dəstək çatındakı maskot-köməkçinin mətnləri və açar sözləri. */
import { BRAND } from './brand';
import { SERVICE } from './service';
import type { MascotId } from '@/lib/mascot';

type TopicId = 'breakfast' | 'tea' | 'clean' | 'sweet' | 'baby' | 'pet' | 'party' | 'bbq' | 'healthy';

/**
 * keys – diakritiksiz yazılır (ə→e, ş→s ...). 3 hərfə qədər söz dəqiq, uzunu əvvəlindən uyğun gəlir;
 * "=söz" həmişə dəqiq uyğunluqdur; boşluqlu açar cümlənin içində axtarılır.
 * ids – birbaşa axtarılan məhsullar, extra – yanına yaraşanlar.
 */
export interface Rule {
  keys: string[];
  ids: string[];
  extra?: string[];
  topic?: TopicId;
}

export const RULES: Rule[] = [
  // süfrə və mövzular
  { topic: 'breakfast', keys: ['seher yeme', 'seher sufre', 'sehere', 'nahardan evvel'], ids: ['eggs', 'n1-wheat-bread', 'akadia-feta', 'qaymaq-qatiq', 'valio-butter', 'zira-fig', 'ivanovka-kesmik'], extra: ['final-tea', 'lifalif-bar-fruit', 'natura-pomegranate'] },
  { topic: 'tea', keys: ['cay sufre', 'cay ucun', 'qonaq'], ids: ['final-tea', 'raffaello', 'oreo', 'eti-hosbes', 'klyukvennaya'], extra: ['merci', 'raisin', 'walnut'] },
  { topic: 'clean', keys: ['temizlik', 'temizle', 'yigisdir'], ids: ['fairy', 'chaika', 'sun-dispenser', 'aura-towel', 'selpak-toilet'], extra: ['pure-sense-soap'] },
  { topic: 'sweet', keys: ['sirin', 'desert', 'konfet', 'sirniyyat'], ids: ['merci', 'oreo', 'eti-hosbes', 'klyukvennaya', 'raffaello'] },
  { topic: 'baby', keys: ['usaq', 'korpe', 'bebek'], ids: ['huggies-pants-6', 'agusha-puree', 'moya-prelest-shampoo'], extra: ['qaymaq-qatiq', 'chudo-pudding', 'banana'] },
  { topic: 'pet', keys: ['heyvan'], ids: ['purina-one-cat', 'whiskas-chicken', 'gav-dog'] },
  { topic: 'party', keys: ['ad gunu', 'bayram', 'sennik', 'parti'], ids: ['balloon', 'coca-cola-1l', 'merci', 'raffaello'], extra: ['natura-pomegranate', 'chipsim', 'klyukvennaya'] },
  { topic: 'bbq', keys: ['manqal', 'kabab', 'piknik'], ids: ['shirvan-wings', 'toyuq-drumsticks', 'shirvan-quarters', 'yedoy-lavash'], extra: ['tomato', 'greens', 'hookah', 'borjomi', 'salt'] },
  { topic: 'healthy', keys: ['saglam', 'pehriz', 'dieta', 'ariqla', 'fitnes'], ids: ['lifalif-bar-fruit', 'qaymaq-qatiq', 'molodtsy-fitnesline', 'dietfit-buckwheat', 'etimek-unsalted', 'buckwheat'], extra: ['apple', 'oliveoil', 'shirvan-file', 'greens'] },
  { keys: ['sam yeme', 'axsam yeme', 'axsama'], ids: ['shirvan-quarters', 'ankara-spaghetti', 'tomato', 'greens'], extra: ['barilla-fettuccine', 'potato', 'qala-bread', 'natura-pomegranate'] },
  { keys: ['nahar', '=acam', 'acmisam', 'hazir yemek', 'tez yemek'], ids: ['doner', 'sandwich', 'salad'], extra: ['coca-cola-500', 'fanta-orange'] },
  { keys: ['mekteb', 'defterxana', 'ders'], ids: ['notebook', 'pen'] },
  // məhsullar
  { keys: ['=alma', 'almani', 'almalar', 'meyve', 'banan', 'portagal'], ids: ['apple', 'banana', 'orange'], extra: ['moy-orange'] },
  { keys: ['terevez', 'pomidor', 'kartof', 'goyerti', 'suyud'], ids: ['tomato', 'potato', 'greens'], extra: ['oliveoil'] },
  { keys: ['=et', '=eti', '=ete', '=etli', 'qiyme'], ids: ['shirvan-file', 'shirvan-quarters', 'marcan-mince-frozen'], extra: ['potato', 'greens', 'salt'] },
  { keys: ['toyuq', 'toyug'], ids: ['shirvan-quarters', 'toyuq-whole', 'shirvan-file', 'shirvan-wings'], extra: ['ankara-penne', 'greens'] },
  { keys: ['baliq', 'balig', '=kuru'], ids: ['chupra', 'forel-fillet', 'mackerel-smoked', 'salmon-caviar-160'], extra: ['greens', 'oliveoil'] },
  { keys: ['=sud', 'sudu', 'sudlu', 'yoqurt'], ids: ['qaymaq-qatiq', 'ivanovka-kesmik'], extra: ['valio-butter', 'atena-light', 'chudo-pudding'] },
  { keys: ['pendir', 'kere yagi', 'sosis', 'kolbasa'], ids: ['atena-light', 'valio-butter', 'ovqat-russkaya'], extra: ['n1-wheat-bread', 'akadia-feta', 'tomato'] },
  { keys: ['yumurta'], ids: ['eggs'], extra: ['n1-wheat-bread', 'valio-butter', 'tomato'] },
  { keys: ['corek', 'corey', 'lavas', 'bulka', 'burger'], ids: ['n1-wheat-bread', 'yedoy-lavash', 'ejla-rye-bread', 'quickbury-buns'], extra: ['valio-butter', 'atena-light'] },
  { keys: ['=cay', '=cayi', '=caya', '=caylar'], ids: ['final-tea'], extra: ['oreo', 'raffaello', 'merci'] },
  { keys: ['qehve', 'kofe'], ids: ['nescafe-classic-jar', 'jacobs-gold', 'nescafe-gold'], extra: ['merci', 'eti-hosbes'] },
  { keys: ['sokolad', 'pecenye', 'vafli', 'paxlava', 'karamel', 'saqqiz'], ids: ['merci', 'oreo', 'eti-hosbes', 'raffaello', 'klyukvennaya', 'dirol'] },
  { keys: ['donmus'], ids: ['marcan-frozen', 'hicaz-frozen', 'marcan-file-frozen', 'marcan-mince-frozen'] },
  { keys: ['=su', '=suyu', 'icki', 'icmeli', '=sire', 'siresi', 'kola', 'kompot'], ids: ['borjomi', 'natura-pomegranate', 'coca-cola-1l', 'fanta-orange', 'bostan-quince', 'sarikiz-lemon', 'moy-orange'] },
  { keys: ['pive', 'serab', 'spirtli', 'alkoqol'], ids: ['meysari-innabi', 'heritage-merlot', 'efes-zero', 'walker-red-label'], extra: ['chipsim', 'hazelnut'] },
  { keys: ['makaron', 'spagetti', 'qarabasaq', 'eriste', 'erzaq'], ids: ['ankara-spaghetti', 'ankara-penne', 'buckwheat'], extra: ['oliveoil', 'salt'] },
  { keys: ['=duz', '=duzu', 'zeytun'], ids: ['salt', 'oliveoil'] },
  { keys: ['cips', '=qoz', '=qozu', 'findiq', 'findi', 'kismis', 'quru meyve', 'cerez'], ids: ['chipsim', 'walnut', 'hazelnut', 'raisin'] },
  { keys: ['qabyuyan', 'yuyucu', '=toz', 'paltaryuyan', 'sunger', 'desmal', 'tualet'], ids: ['fairy', 'chaika', 'sun-dispenser', 'aura-towel', 'selpak-toilet'] },
  { keys: ['sampun', '=dis', 'dis pastasi', 'sabun', 'ulguc', '=krem', 'dezodorant', 'gigiyena', 'sexsi qulluq'], ids: ['gliss-liquid-silk', 'sensodyne-floss', 'pure-sense-soap', 'rexona-invisible', 'arko-nem-cream', 'duru-shower'] },
  { keys: ['=bez', '=bezi', '=bezler', 'pure'], ids: ['huggies-pants-6', 'agusha-puree'], extra: ['pampers-6'] },
  { keys: ['pisik', 'pisiy'], ids: ['purina-one-cat', 'kitekat-dry', 'felix-salmon'] },
  { keys: ['=it', '=itim', '=itime', '=itin'], ids: ['gav-dog'] },
  { keys: ['=tava', 'qazan', 'bicaq', 'qab-qacaq', 'metbex'], ids: ['pan', 'knife'] },
  { keys: ['lampa', 'batareya', 'uzadici', 'kibrit', 'birdefelik'], ids: ['gp-aa-4', 'smile-led-15w', 'extension-5m', 'matches', 'biotech-picnic-set'] },
  { keys: ['oyuncaq', 'konstruktor', 'lego', 'hediyye'], ids: ['lego'], extra: ['balloon', 'merci'] },
  { keys: ['qelyan', 'alisqan', 'komur'], ids: ['hookah', 'lighter'] }
];

/** Yalnız büdcə yazılanda seçim bu gündəlik məhsullardan yığılır */
export const EVERYDAY = [
  'n1-wheat-bread', 'eggs', 'qaymaq-qatiq', 'akadia-feta', 'tomato', 'potato', 'apple', 'banana', 'shirvan-quarters', 'ankara-penne', 'ankara-spaghetti', 'final-tea',
  'merci', 'natura-pomegranate', 'ivanovka-kesmik', 'valio-butter', 'shirvan-file', 'nescafe-classic-jar', 'zira-fig', 'chaika', 'gliss-liquid-silk', 'oliveoil'
];

interface Voice {
  hello: string;
  found: string[];
  tooLow: (price: string) => string;
  unknown: string;
  thanks: string;
  topics: Record<TopicId, string>;
}

export const VOICES: Record<MascotId, Voice> = {
  oglan: {
    hello: 'Salam! Kapitan M xidmətinizdədir 💪 Büdcənizi və ya nə axtardığınızı yazın, səbətin ağırlığını mənə buraxın.',
    found: [
      'Buyurun! Bunları bir barmağımla qaldırdım, isinmə məşqi oldu.',
      'Tapşırıq yerinə yetirildi! Dr. PriceChaos mane olmaq istədi, amma plaşıma ilişib qaldı.',
      'Qəhrəman seçimi hazırdır. Əzələlərim kimi: artıq heç nə yoxdur.'
    ],
    tooLow: (p) => `Bu büdcəni bir kirpiyimlə qaldıraram, amma içinə heç nə sığmır 😅 Ən ucuz uyğun məhsul ${p}-dir.`,
    unknown: 'Qollarım güclüdür, amma bu sözü qaldıra bilmədim 😅 Büdcə (məs. “15 manat”) və ya məhsul yazın.',
    thanks: 'Dəyməz! Ağır səbət olsa çağırın, məşqdən qalmayım.',
    topics: {
      breakfast: 'Qəhrəman günə səhər yeməyi ilə başlayır! Mən on yumurta yeyirəm, sizə məcburi deyil.',
      tea: 'Qonaq gəlir? Samovarı mən gətirərəm, bir əlimlə!',
      clean: 'Ləkələrlə döyüş başlayır! Bu komanda məndən sonra ən güclüsüdür.',
      sweet: 'Qəhrəmanın da zəif yeri var… mənimki şokoladdır. Heç kimə deməyin.',
      baby: 'Körpə üçün xüsusi missiya! Güc yox, ehtiyatla daşıyacağam.',
      pet: 'Dördayaqlı dostlar da komandadandır. Yem kisəsini mənə verin!',
      party: 'Bayramdır! Tortu daşıyan zaman plaşımı saxlayın, batmasın.',
      bbq: 'Manqal! Kömürü ovcumda yandıra bilərəm… zarafat, alışqan götürün.',
      healthy: 'Əzələ belə yığılır! Bu siyahı ilə tezliklə səbəti özünüz qaldıracaqsınız.'
    }
  },
  qiz: {
    hello: 'Salam! MegaFlash burdadır ⚡ Büdcənizi və ya istəyinizi yazın, cavab ildırımdan tez gələcək!',
    found: [
      'Şimşək sürəti ilə tapdım! Siz hələ “göndər” düyməsindən barmağınızı çəkməmişdiniz.',
      'Rəfləri üç dəfə dövrə vurdum, ən parlaqları bunlardır ⚡',
      'Əla! Etiket Əcinnələri gözünü açmamış sizin üçün seçdim.'
    ],
    tooLow: (p) => `Mən sürətliyəm, sehrbaz deyiləm ⚡ Bu büdcəyə heç nə sığmır, ən ucuz uyğun məhsul ${p}-dir.`,
    unknown: 'O qədər sürətlə oxudum ki, heç nə anlamadım 😄 Büdcə (məs. “15 manat”) və ya məhsul yazın.',
    thanks: 'Əla! Yenə lazım olsam, adımı deyin, “Fla…” deyəndə artıq yanınızdayam.',
    topics: {
      breakfast: 'Gecikirsiniz? Səhər yeməyi 0,5 saniyəyə hazırdır. Bişirməsi isə sizdən!',
      tea: 'Qonaqlar qapıdadır? Süfrə onlardan sürətli gələcək!',
      clean: 'Toz mənim arxamca çata bilmir. Sizin evdə də çatmasın!',
      sweet: 'Şirin enerji = əlavə sürət. Elmi cəhətdən yoxlanmayıb, amma inanıram ⚡',
      baby: 'Körpə ağlayır? Artıq qayıtdım! Hər şey buradadır.',
      pet: 'Pişiklə yarışdım, uduzdum. Mükafat olaraq yemini seçdim.',
      party: 'Bayram! Şamları ildırımla yandıraram, siz sadəcə üfürün.',
      bbq: 'Manqal üçün ildırım gətirmişdim, amma alışqan daha təhlükəsizdir.',
      healthy: 'Yüngül yemək, yüngül qaçış! Mənim sürətimin sirri (demək olar ki).'
    }
  },
  robot: {
    hello: 'Bip-bop, salam! MegaDost onlayndır 🤖 Büdcənizi və ya nə axtardığınızı yazın, hesablayım.',
    found: [
      'Hesablama 0,003 saniyəyə bitdi. Qalan vaxtı gülməyə ayırdım: ha. ha. ha.',
      'Skan tamamlandı ✅ Zarafat modulum da bu siyahını bəyəndi.',
      'Qalaktikanı gəzdim, ən yaxşısı elə öz rəfimizdə imiş.'
    ],
    tooLow: (p) => `Xəta 404: bu büdcəyə məhsul tapılmadı 🤖 Ən ucuz uyğun məhsul ${p}-dir.`,
    unknown: 'Bip… tərcümə modulum çaşdı 🤖 Büdcə (məs. “15 manat”) və ya məhsul yazın.',
    thanks: 'Rica edirəm! Sevinc səviyyəm 100%-ə qalxdı.',
    topics: {
      breakfast: 'Səhər protokolu işə düşdü. Mən cərəyanla qidalanıram, sizə bunları məsləhət görürəm.',
      tea: 'Qonaq aşkarlandı! Qonaqpərvərlik proqramı: 100%.',
      clean: 'Kosmosda toz çox idi, təcrübəm var. Tövsiyəm budur.',
      sweet: 'Xəbərdarlıq: şirinlik səviyyəsi yüksəkdir. Davam edirik? Əlbəttə!',
      baby: 'Zərif rejim aktivdir. Bip səsini də azaltdım, körpə oyanmasın.',
      pet: 'Heyvan dostu aşkarlandı 🐾 Mənə hürməsin, mən robotam.',
      party: 'Əyləncə modu! Rəqs proqramım yüklənir… 3%… hələlik bunlar.',
      bbq: 'İstilik sensorum manqaldan uzaq duracaq. Siyahı isə hazırdır.',
      healthy: 'Sağlamlıq analizi tamamlandı. Batareyanız uzun işləyəcək!'
    }
  }
};

interface SupportAnswer {
  keys: string[];
  text: string;
  /** cavabın altında "Müştəri xidmətləri" keçidi göstərilsin */
  link?: boolean;
}

export const SUPPORT: SupportAnswer[] = [
  { keys: ['saat', 'acilir', 'baglanir', 'ne vaxt'], text: BRAND.hours.join('\n') },
  { keys: ['elaqe', 'telefon', 'nomre', 'operator', 'email', 'unvan', 'zeng'], text: `Qaynar xətt: ${SERVICE.contact.call}\nE-poçt: info@megastore.az\nBaş ofis: ${SERVICE.contact.address}`, link: true },
  { keys: ['ozio', '=kart', '=karti', '=kartim', 'keshbek', 'kesbek', 'bonus'], text: SERVICE.faq[1].a },
  { keys: ['catdirilma', 'catdirma', 'kuryer'], text: `Çatdırılma şərtlərini dəqiqləşdirmək üçün qaynar xəttə (${SERVICE.contact.call}) zəng edin.`, link: true },
  { keys: ['sikayet', 'qaytar', 'deyisdir', 'xarab', 'problem', 'rey', 'destek'], text: `Üzr istəyirik ki, narahatlıq yaranıb. Müraciət formasını doldurun və ya qaynar xəttə (${SERVICE.contact.call}) zəng edin, qəbzi saxlayın.`, link: true }
];

export const ASSISTANT_TEXT = {
  fab: 'Müştəri dəstəyi',
  open: 'Müştəri dəstəyi çatını aç',
  close: 'Müştəri dəstəyi çatını bağla',
  title: (name: string) => `${name} · Müştəri dəstəyi`,
  subtitle: 'Maskot-köməkçi',
  switchTo: (name: string) => `Köməkçini dəyiş: ${name}`,
  inputLabel: 'Mesajınız',
  placeholder: 'Məs: 15 manata səhər yeməyi',
  send: 'Göndər',
  typing: 'Yazır…',
  chips: ['15 ₼ büdcəm var', 'Səhər yeməyi', 'Çay süfrəsi', 'Təmizlik', 'İş saatları'],
  more: 'Başqa variant',
  addAll: (sum: string) => `Hamısını səbətə at · ${sum}`,
  addedAll: (n: number) => `${n} məhsul səbətə əlavə olundu`,
  add: (name: string) => `${name} – səbətə at`,
  total: (sum: string) => `Cəmi: ${sum}`,
  budget: (sum: string, budget: string, left: string) => `Cəmi ${sum}. ${budget} büdcədən ${left} qalır.`,
  missed: 'Büdcəyə hər istədiyiniz sığmadı, ən uyğunlarını seçdim.',
  service: 'Müştəri xidmətləri'
};
