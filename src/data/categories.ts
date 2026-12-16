import type { Category, CategoryNode } from '@/types';

/** Alt səviyyəsi də olan düyün */
const node = (name: string, ...children: string[]): CategoryNode => ({ name, children: children.map((c) => ({ name: c })) });

export const CATEGORIES: readonly Category[] = [
  {
    id: 'meat', name: 'Ət məhsulları', children: [
      {
        name: 'Ağ ət', children: [
          node('Toyuq əti', 'Bütöv toyuq', 'Toyuq budu', 'Toyuq döşü', 'Toyuq qanadı', 'Toyuq içalatı'),
          node('Hinduşka əti', 'Hinduşka filesi', 'Hinduşka budu'),
          node('Digər quş əti', 'Bildirçin əti', 'Ördək əti')
        ]
      },
      {
        name: 'Qırmızı ət', children: [
          node('Mal əti', 'Mal əti tikə', 'Mal qiyməsi', 'Mal qabırğası'),
          node('Quzu əti', 'Quzu budu', 'Quzu qabırğası'),
          { name: 'Mal və quzu içalatı' }
        ]
      }
    ]
  },
  {
    id: 'fish', name: 'Balıq məhsulları', children: [
      node('Təzə balıq', 'Dəniz balıqları', 'Çay balıqları'),
      node('Dondurulmuş balıq', 'Balıq filesi', 'Bütöv balıq'),
      node('Dəniz məhsulları', 'Krevet', 'Midiya', 'Kalmar'),
      node('Hazır balıq məhsulları', 'Duzlu balıq', 'Hisə verilmiş balıq', 'Balıq kürüsü', 'Balıq pastaları')
    ]
  },
  {
    id: 'baby', name: 'Uşaq qidası və qulluq vasitələri', children: [
      node('Uşaq qidası', 'Süd qarışıqları', 'Uşaq sıyıqları', 'Uşaq püreləri'),
      node('Uşaq bezləri', 'Bezlər', 'Nəm salfetlər'),
      node('Uşaq qulluğu', 'Uşaq şampunu', 'Uşaq kremi', 'Uşaq sabunu', 'Uşaq yuyucu vasitələri'),
      node('Qidalandırma ləvazimatları', 'Butulkalar', 'Əmziklər')
    ]
  },
  {
    id: 'tobacco', name: 'Tütün və tütün məhsulları', children: [
      node('Siqaretlər', 'Qalın siqaretlər', 'Nazik siqaretlər'),
      node('Qəlyan məhsulları', 'Qəlyan tütünü', 'Qəlyan kömürü'),
      node('Tütün aksesuarları', 'Alışqanlar', 'Külqabılar')
    ]
  },
  {
    id: 'hardware', name: 'Xırdavat, elektronika, avto məhsulları', children: [
      node('Xırdavat', 'Alətlər', 'Yapışqan və lentlər', 'Alışqan və kibrit', 'Birdəfəlik qab-qacaq'),
      node('Elektronika', 'Batareyalar', 'Lampalar', 'Kabel və adapterlər'),
      node('Avto məhsulları', 'Avto kosmetika', 'Avto aksesuarlar')
    ]
  },
  {
    id: 'home', name: 'Təmizlik', children: [
      node('Paltar yuma vasitələri', 'Yuyucu tozlar', 'Maye yuyucular', 'Yumşaldıcılar'),
      node('Qab yuma vasitələri', 'Qabyuyan mayelər', 'Qabyuyan maşın üçün'),
      node('Ev təmizliyi', 'Döşəmə təmizləyiciləri', 'Şüşə təmizləyiciləri', 'Hamam və tualet üçün', 'Ağardıcılar', 'Mebel təmizləyiciləri', 'Havasaflaşdırıcılar'),
      node('Kağız məhsulları', 'Kağız dəsmallar', 'Tualet kağızı', 'Salfetlər'),
      node('Təmizlik ləvazimatları', 'Süngərlər', 'Zibil torbaları', 'Əlcəklər')
    ]
  },
  {
    id: 'alcohol', name: 'Spirtli içkilər', children: [
      node('Şərab', 'Qırmızı şərab', 'Ağ şərab', 'Çəhrayı şərab'),
      node('Pivə', 'Yerli pivə', 'Xarici pivə', 'Alkoqolsuz pivə'),
      node('Güclü içkilər', 'Araq', 'Konyak', 'Viski'),
      { name: 'Köpüklü şərablar' }
    ]
  },
  {
    id: 'sweets', name: 'Şirniyyat', children: [
      node('Şokolad', 'Plitka şokolad', 'Şokolad batonları', 'Qutu şokoladları'),
      node('Peçenye və vafli', 'Peçenyelər', 'Vaflilər', 'Kekslər'),
      node('Konfetlər', 'Çəki ilə konfetlər', 'Karamel', 'Marmelad'),
      node('Milli şirniyyatlar', 'Paxlava', 'Şəkərbura'),
      { name: 'Saqqız' }
    ]
  },
  {
    id: 'dairy', name: 'Süd və emal olunmuş ət məhsulları', children: [
      node('Süd məhsulları', 'Süd', 'Qatıq və ayran', 'Xama', 'Kəsmik', 'Yoqurt', 'Pudinq və desertlər'),
      node('Pendirlər', 'Ağ pendir', 'Sarı pendir', 'Ərimiş pendir', 'Labne və krem pendir'),
      node('Yağlar', 'Kərə yağı', 'Marqarin'),
      node('Emal olunmuş ət məhsulları', 'Kolbasalar', 'Sosislər', 'Vetçina')
    ]
  },
  {
    id: 'health', name: 'Sağlam yaşam', children: [
      {
        name: 'Sağlam yaşam qidaları', children: [
          node('Vegeterian və vegan məhsulları', 'Vegeterian qidalar', 'Vegan qidalar'),
          node('Laktozasız məhsullar', 'Laktozasız süd', 'Laktozasız pendir'),
          node('Qlütensiz məhsullar', 'Qlütensiz un', 'Qlütensiz peçenye'),
          node('Qida əlavələri', 'Vitaminlər', 'Zülal tozları'),
          node('Fitnes qidaları', 'Protein batonları', 'Yulaf və müsli'),
          node('Dietik məhsullar', 'Dietik çörəklər', 'Şəkərsiz içkilər'),
          node('Arıcılıq məhsulları', 'Bal', 'Arı mumu və güləm')
        ]
      },
      node('Diabetik qidalar', 'Diabetik şirniyyat', 'Şəkər əvəzediciləri'),
      node('Bio məhsullar', 'Bio süd məhsulları', 'Bio ərzaq')
    ]
  },
  {
    id: 'produce', name: 'Meyvə tərəvəz bitkilər', children: [
      node('Meyvələr', 'Alma və armud', 'Sitrus meyvələri', 'Tropik meyvələr', 'Giləmeyvələr'),
      node('Tərəvəzlər', 'Pomidor və xiyar', 'Kartof və soğan', 'Bibər və badımcan', 'Kök', 'Kələm və brokoli', 'Qabaq və balqabaq'),
      node('Göyərti', 'Şüyüd və keşniş', 'Kahı', 'Tərxun'),
      { name: 'Güllər və bitkilər' }
    ]
  },
  {
    id: 'catering', name: 'Ketrinq-take away', children: [
      node('Hazır yeməklər', 'İsti yeməklər', 'Salatlar'),
      node('Qəlyanaltılar', 'Sendviçlər', 'Dönər və lavaş'),
      { name: 'Yarımfabrikatlar' }
    ]
  },
  {
    id: 'pets', name: 'Heyvan yeməkləri və qulluq məhsulları', children: [
      node('Pişiklər üçün', 'Pişik quru yemi', 'Pişik konservi', 'Pişik qumu'),
      node('İtlər üçün', 'İt quru yemi', 'İt konservi'),
      { name: 'Quş və balıqlar üçün' }
    ]
  },
  {
    id: 'houseware', name: 'Ev əşyaları', children: [
      node('Mətbəx ləvazimatları', 'Qazan və tavalar', 'Bıçaqlar', 'Saxlama qabları'),
      node('Süfrə əşyaları', 'Boşqablar', 'Stəkan və fincanlar', 'Qaşıq və çəngəllər'),
      { name: 'Birdəfəlik qablar' },
      { name: 'Ev tekstili' }
    ]
  },
  {
    id: 'frozen', name: 'Donmuş məhsullar', children: [
      node('Dondurma', 'Stəkan dondurma', 'Çubuqlu dondurma', 'Ailəvi dondurma'),
      { name: 'Donmuş tərəvəz və meyvə' },
      node('Donmuş yarımfabrikatlar', 'Düşbərə', 'Kotlet və naqqets', 'Pizza'),
      { name: 'Donmuş xəmir' },
      { name: 'Donmuş ət və quş' }
    ]
  },
  {
    id: 'bakery', name: 'Çörək və mayalı məmulatlar', children: [
      node('Çörək', 'Ağ çörək', 'Qara çörək', 'Təndir çörəyi', 'Lavaş'),
      node('Mayalı məmulatlar', 'Bulkalar', 'Kruassanlar', 'Poğaçalar'),
      { name: 'Tort və piroqlar' }
    ]
  },
  {
    id: 'flour', name: 'Un məmulatları', children: [
      node('Un', 'Buğda unu', 'Qarğıdalı unu'),
      node('Xəmir məmulatları', 'Yufka', 'Əriştə', 'Xingal'),
      node('Qənnadı əlavələri', 'Maya', 'Qabartma tozu', 'Vanil')
    ]
  },
  {
    id: 'stationery', name: 'Dəftərxana materialları', children: [
      node('Yazı ləvazimatları', 'Qələmlər', 'Karandaşlar', 'Markerlər'),
      node('Kağız ləvazimatları', 'Dəftərlər', 'A4 kağızı', 'Qovluqlar'),
      { name: 'Ofis ləvazimatları' }
    ]
  },
  {
    id: 'eggs', name: 'Yumurta', children: [
      { name: 'Toyuq yumurtası' },
      { name: 'Bildirçin yumurtası' }
    ]
  },
  {
    id: 'toys', name: 'Dəftərxana oyuncaq şənlik məhsulları', children: [
      node('Oyuncaqlar', 'Konstruktorlar', 'Gəlinciklər', 'Maşınlar'),
      node('Şənlik ləvazimatları', 'Şarlar', 'Şamlar', 'Bayram bəzəkləri'),
      { name: 'Hədiyyə qablaşdırması' }
    ]
  },
  {
    id: 'dried', name: 'Quru meyvə və çərəzlər', children: [
      node('Quru meyvələr', 'Ərik qurusu', 'Kişmiş', 'Xurma'),
      node('Çərəzlər', 'Fındıq', 'Qoz', 'Badam', 'Püstə', 'Yerfındığı', 'Qarışıq çərəz'),
      node('Tum və duzlu qəlyanaltılar', 'Tum', 'Çipslər', 'Duzlu krekerlər')
    ]
  },
  {
    id: 'drinks', name: 'Spirtsiz içkilər', children: [
      node('Su', 'Qazsız su', 'Qazlı su', 'Mineral su'),
      {
        name: 'Qazsız içkilər', children: [
          node('Tərəvəz şirələri', 'Şalğam suyu sadə', 'Şalğam suyu acılı', 'Pomidor şirəsi'),
          node('Soyuq kofe', 'Südlü soyuq kofe', 'Sadə soyuq kofe'),
          node('Soyuq çay', 'Limonlu soyuq çay', 'Şaftalılı soyuq çay'),
          node('Meyvə şirələri', 'Portağal şirəsi', 'Alma şirəsi', 'Nar şirəsi'),
          { name: 'Qazsız meyvə aromalı içkilər' },
          { name: 'Kompot' }
        ]
      },
      node('Qazlı içkilər', 'Kola', 'Limonad', 'Energetik içkilər')
    ]
  },
  {
    id: 'grocery', name: 'Ərzaq məhsulları', children: [
      node('Dənli bitkilər', 'Düyü', 'Qarabaşaq', 'Paxlalılar'),
      node('Makaron məmulatları', 'Spagetti', 'Fiqurlu makaron'),
      node('Çay və qəhvə', 'Qara çay', 'Yaşıl çay', 'Bitki və meyvə çayları', 'Dənəli qəhvə', 'Üyüdülmüş qəhvə', 'Həll olan qəhvə'),
      node('Yağ və souslar', 'Bitki yağı', 'Zeytun yağı', 'Ketçup və mayonez'),
      { name: 'Konservlər' },
      { name: 'Şəkər' },
      { name: 'Cem və pastalar' },
      { name: 'Ədviyyat və duz' }
    ]
  },
  {
    id: 'care', name: 'Şəxsi qulluq', children: [
      node('Saç baxımı', 'Şampunlar', 'Balzam və maskalar', 'Saç boyaları'),
      node('Gigiyena', 'Diş pastası və fırçaları', 'Sabunlar', 'Duş gelləri', 'Dezodorantlar', 'Qadın gigiyenası', 'Hamam aksesuarları'),
      node('Qırxılma vasitələri', 'Ülgüclər', 'Qırxılma köpüyü'),
      node('Bədən və üz qulluğu', 'Kremlər', 'Losyonlar')
    ]
  }
];

export const CATEGORY_BY_ID: Record<string, Category> = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]));
