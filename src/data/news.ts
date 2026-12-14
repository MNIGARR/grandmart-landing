import { FLYER_URL } from './brand';
import { CAREER } from './careers';

/** Xəbərin sonundakı əsas keçid (düymə) */
interface NewsLink { label: string; href: string; /** başqa sayta aparır: yeni pəncərədə açılır */ external?: boolean }

interface NewsItem {
  id: string;
  tag: string;
  /** yayım tarixi (YYYY-MM-DD): sıralama və <time> üçün; ekranda newsDate() ilə yazılır */
  iso: string;
  image: string;
  /** şəklin təsviri (xəbərin öz səhifəsində göstərilir; siyahıda şəkil bəzəkdir, başlıq artıq keçiddədir) */
  alt: string;
  title: string;
  /** qısa xülasə: siyahıda, xəbərin girişində və axtarış nəticəsində */
  text: string;
  body: readonly string[];
  link?: NewsLink;
}

const MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avqust', 'sentyabr', 'oktyabr', 'noyabr', 'dekabr'];
/** "2026-12-01" → "1 dekabr 2026" */
export const newsDate = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
};

/**
 * Xəbərlər, yenidən köhnəyə. DİQQƏT: hamısı nümunə (mock) yazılardır (filial, tarix və aksiya təfərrüatları uydurmadır) –
 * yayımdan əvvəl real xəbərlərlə əvəz edin.
 */
export const NEWS: readonly NewsItem[] = [
  {
    id: 'holiday-hours', tag: 'Elan', iso: '2026-12-01', image: '/news/new-year.webp', alt: 'Yeni il kampaniyasının maskotu: günəş eynəyi taxmış şən Mega baba',
    title: 'Bayram günlərində iş saatları uzadılır',
    text: 'Dekabrın son həftəsində filiallarımız alıcılar üçün daha gec saata qədər açıq olacaq.',
    body: [
      'Bayram alış-verişini rahat etməyiniz üçün dekabrın son həftəsində filiallarımızın iş saatları uzadılır.',
      'Hər filialın dəqiq iş qrafiki giriş qapısındakı elan lövhəsində yerləşdiriləcək. Növbə və sıxlıqdan qaçmaq üçün alış-verişi günün birinci yarısında etməyi tövsiyə edirik.'
    ],
    link: { label: 'İş saatları və əlaqə', href: '#elaqe' }
  },
  {
    id: 'new-branch', tag: 'Yeni filial', iso: '2026-11-26', image: '/news/store-opening.webp', alt: 'Megastore supermarketin fasadı və işıqlı loqosu',
    title: 'Sumqayıtda yeni Megastore açıldı',
    text: 'Yeni filialda geniş meyvə-tərəvəz rəfi və açılışa özəl qiymətlər sizi gözləyir.',
    body: [
      'Sumqayıtda yeni Megastore filialı alıcıların xidmətinə başladı. Gündəlik ərzaq, ev və şəxsi qulluq məhsulları ilə yanaşı, burada geniş meyvə-tərəvəz rəfi də var.',
      'Açılış günlərində seçilmiş məhsullar özəl qiymətlərlə təklif olunur.'
    ],
    link: { label: 'Endirimli məhsullara bax', href: '/endirimler' }
  },
  {
    id: 'local-farm', tag: 'Tərəfdaşlıq', iso: '2026-11-19', image: '/news/Beynelxalq Perakende Ticaret İshchileri-gunu.png', alt: 'Fermer qadın tarlada tərəvəz yığır',
    title: 'Gələcəkdə rəflərimizdə daha çox yerli məhsul olacaq',
    text: '12 Dekabr – Beynəlxalq Pərakəndə Ticarət İşçiləri Günü .',
    body: [
      'Hər gün alış-veriş edərkən pərakəndə ticarətdə çalışan insanların yalnız bir qismi ilə qarşılaşırıq. Rəfdən götürdüyümüz hər bir məhsulda isə bəlkə də heç vaxt qarşılaşmayacağımız insanların da əməyi var.',
      '12 dekabr – Beynəlxalq Pərakəndə Ticarət İşçiləri Günü münasibətilə ölkəmizin hər bir guşəsində bu sahədə çalışan, milyonlarla insanın gündəlik ehtiyaclarının qarşılanmasına töhfə verən bütün həmkarlarımıza dərin minnətdarlığımızı bildiririk. Əməyinizə, peşəkarlığınıza və fədakarlığınıza görə təşəkkür edirik.'
    ],
    link: { label: 'Partnyorluq səhifəsi', href: '/partnyor' }
  },
  {
    id: 'journal', tag: 'Yenilik', iso: '2026-11-12', image: '/news/journal.jpg', alt: 'Telefonda endirim jurnalına baxan əl',
    title: 'Endirim jurnalı artıq onlayndır',
    text: 'Çap flayerini gözləmədən endirimli məhsullara telefonunuzdan baxın.',
    body: [
      'Endirimli məhsullara indi telefonunuzdan baxa bilərsiniz: rəqəmsal endirim jurnalı çap flayerini əvəz edir.',
      'Jurnalı yuxarı menyudakı “Rəqəmsal jurnal” bölməsindən və ya aşağıdakı düymə ilə aça bilərsiniz.'
    ],
    link: { label: 'Rəqəmsal jurnalı aç', href: FLYER_URL, external: true }
  },
  {
    id: 'charity', tag: 'Sosial layihə', iso: '2026-11-05', image: '/news/sebet.jpeg', alt: 'Könüllülər ərzaq qutularını daşıyır',
    title: '“Bir səbət xeyirxahlıq” aksiyası başladı',
    text: 'Filiallardakı xüsusi səbətlərə qoyduğunuz ərzaq məhsulları ehtiyacı olan ailələrə çatdırılacaq.',
    body: [
      '“Bir səbət xeyirxahlıq” aksiyası çərçivəsində filiallarımızda xüsusi səbətlər yerləşdirilib.',
      'Uzun müddət saxlanılan ərzaq məhsullarını (makaron, düyü, konserv və s.) alıb bu səbətə qoya bilərsiniz. Toplanan məhsullar ehtiyacı olan ailələrə çatdırılacaq.'
    ]
  },
  {
    id: 'vacancy', tag: 'Karyera', iso: '2026-10-28', image: '/news/vacancy.jpg', alt: 'Supermarketin kassa zonası',
    title: 'Komandamıza yeni əməkdaşlar axtarırıq',
    text: 'Kassir-satıcı, zal işçisi və anbar operatoru vakansiyaları üzrə müraciətlər açıqdır.',
    body: [
      'Marketlərimiz və logistika xidmətimiz üçün yeni əməkdaşlar axtarırıq: kassir-satıcı, zal işçisi, anbar operatoru və digər vəzifələr üzrə.',
      `Təcrübəsi olmayan namizədlər üçün işə başlamazdan əvvəl təlim nəzərdə tutulur. Bütün açıq vakansiyalara Karyera səhifəsindən baxa, CV-nizi isə ${CAREER.email} ünvanına göndərə bilərsiniz.`
    ],
    link: { label: 'Vakansiyalara bax', href: '/karyera' }
  }
];
