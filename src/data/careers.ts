/** Karyera səhifəsinin mətnləri və nümunəvi vakansiyalar */
export const CAREER = {
  title: 'Karyera',
  lead: 'Megastore ailəsinə qoşulun',
  email: 'karyera@megastore.az',
  banner: { title: 'İstedadını pərakəndə ticarətdə kəşf etmək istəyirsən?', text: 'Gəl, Megastore ailəsi ilə çalış!', button: 'Vakansiyalara bax' },
  promiseTitle: 'Sizə nələr vəd edirik?',
  promises: [
    { icon: 'store', title: 'Böyüyən şirkət', items: ['Hər gün böyüyən şirkət', 'Pərakəndədə real təcrübə', 'Tanınmış marketlər şəbəkəsində çalışmaq fürsəti'] },
    { icon: 'growth', title: 'İnkişaf imkanı', items: ['Fəaliyyəti irəli aparan iş mühiti', 'Müxtəlif öyrənmə və inkişaf imkanları', 'Karyera inkişafı imkanları'] },
    { icon: 'team', title: 'Güclü komanda', items: ['Mütəxəssislərdən ibarət işçi heyəti', 'Pozitiv və dinamik mühit', 'Səmimi və mehriban kollektiv'] }
  ],
  vacanciesTitle: 'Vakansiyalar',
  sendCv: 'CV göndər',
  apply: 'Müraciət et',
  all: 'Hamısı',
  empty: 'Bu bölmədə hazırda açıq vakansiya yoxdur. CV-nizi göndərin, uyğun vakansiya açılanda sizinlə əlaqə saxlayacağıq.',
  ongoing: 'Davamlı qəbul',
  groups: { head: 'Baş ofis', store: 'Marketlər', logistics: 'Logistika' },
  commitTitle: 'İşə götürən öhdəliklərimiz',
  commitText: 'Megastore illər ərzində böyüyərək, daha yaxşı şirkətə çevrilir və bu uğurun arxasında bizim əməkdaşlarımız dayanır.',
  perksTitle: 'Burada hamı vahid hədəf uğrunda böyük əzmlə çalışır və bu da öz növbəsində onlara aşağıdakı faydaları verir:',
  perks: ['Dinamik mühitdə çalışmaq imkanı', 'Fəaliyyətin inkişafına hədəflənən imtiyaz və müavinətlər paketi', 'Çiyin-çiyinə bacarıqlı, məsuliyyətli, yüksək motivasiyalı mehriban komanda ilə çalışmaq', 'Öyrənmə və inkişaf imkanı', 'Karyera irəliləyişi']
} as const;

export type VacancyGroup = 'head' | 'store' | 'logistics';
interface Vacancy { id: string; group: VacancyGroup; title: string; place: string }

export const VACANCIES: Vacancy[] = [
  { id: 'hr', group: 'head', title: 'İnsan resursları üzrə kiçik inzibatçı', place: 'Bakı' },
  { id: 'buyer', group: 'head', title: 'Satınalma üzrə kiçik mütəxəssis', place: 'Bakı' },
  { id: 'smm', group: 'head', title: 'Rəqəmsal marketinq və kontent mütəxəssisi', place: 'Bakı' },
  { id: 'cashier', group: 'store', title: 'Kassir-satıcı', place: 'Bakı' },
  { id: 'merch', group: 'store', title: 'Zal işçisi (məhsulların rəfə düzülməsi)', place: 'Bakı' },
  { id: 'deputy', group: 'store', title: 'Market direktorunun müavini', place: 'Bakı' },
  { id: 'warehouse', group: 'logistics', title: 'Anbar operatoru', place: 'Bakı' },
  { id: 'driver', group: 'logistics', title: 'Sürücü-ekspeditor', place: 'Bakı' }
];
