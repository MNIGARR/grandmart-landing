import type { Category, CategoryNode } from '@/types';

/** Alt səviyyəsi də olan düyün */
const node = (name: string, ...children: string[]): CategoryNode => ({ name, children: children.map((c) => ({ name: c })) });

export const CATEGORIES: readonly Category[] = [
  {
    id: 'white', name: 'Ağ ət məhsulları', icon: '🍗', children: [
      node('Toyuq əti', 'Bütöv toyuq', 'Toyuq budu', 'Toyuq döşü', 'Toyuq qanadı'),
      node('Hinduşka əti', 'Hinduşka filesi', 'Hinduşka budu'),
      node('Digər quş əti', 'Bildirçin əti', 'Ördək əti')
    ]
  },
  {
    id: 'fish', name: 'Balıq məhsulları', icon: '🐟', children: [
      node('Təzə balıq', 'Dəniz balıqları', 'Çay balıqları'),
      node('Dondurulmuş balıq', 'Balıq filesi', 'Bütöv balıq'),
      node('Dəniz məhsulları', 'Krevet', 'Midiya', 'Kalmar'),
      node('Hazır balıq məhsulları', 'Duzlu balıq', 'Hisə verilmiş balıq', 'Balıq kürüsü')
    ]
  },
  {
    id: 'baby', name: 'Uşaq qidası və qulluq vasitələri', icon: '🍼', children: [
      node('Uşaq qidası', 'Süd qarışıqları', 'Uşaq sıyıqları', 'Uşaq püreləri'),
      node('Uşaq bezləri', 'Bezlər', 'Nəm salfetlər'),
      node('Uşaq qulluğu', 'Uşaq şampunu', 'Uşaq kremi'),
      node('Qidalandırma ləvazimatları', 'Butulkalar', 'Əmziklər')
    ]
  },
  {
    id: 'tobacco', name: 'Tütün və tütün məhsulları', icon: '🚬', children: [
      node('Siqaretlər', 'Qalın siqaretlər', 'Nazik siqaretlər'),
      node('Qəlyan məhsulları', 'Qəlyan tütünü', 'Qəlyan kömürü'),
      node('Tütün aksesuarları', 'Alışqanlar', 'Külqabılar')
    ]
  },
  {
    id: 'hardware', name: 'Xırdavat, elektronika, avto məhsulları', icon: '🔧', children: [
      node('Xırdavat', 'Alətlər', 'Yapışqan və lentlər'),
      node('Elektronika', 'Batareyalar', 'Lampalar', 'Kabel və adapterlər'),
      node('Avto məhsulları', 'Avto kosmetika', 'Avto aksesuarlar')
    ]
  },
  {
    id: 'home', name: 'Təmizlik', icon: '🧽', children: [
      node('Paltar yuma vasitələri', 'Yuyucu tozlar', 'Maye yuyucular', 'Yumşaldıcılar'),
      node('Qab yuma vasitələri', 'Qabyuyan mayelər', 'Qabyuyan maşın üçün'),
      node('Ev təmizliyi', 'Döşəmə təmizləyiciləri', 'Şüşə təmizləyiciləri', 'Hamam və tualet üçün'),
      node('Kağız məhsulları', 'Kağız dəsmallar', 'Tualet kağızı', 'Salfetlər'),
      node('Təmizlik ləvazimatları', 'Süngərlər', 'Zibil torbaları', 'Əlcəklər')
    ]
  },
  {
    id: 'alcohol', name: 'Spirtli içkilər', icon: '🍷', children: [
      node('Şərab', 'Qırmızı şərab', 'Ağ şərab', 'Çəhrayı şərab'),
      node('Pivə', 'Yerli pivə', 'Xarici pivə'),
      node('Güclü içkilər', 'Araq', 'Konyak', 'Viski'),
      { name: 'Köpüklü şərablar' }
    ]
  },
  {
    id: 'sweets', name: 'Şirniyyat', icon: '🍫', children: [
      node('Şokolad', 'Plitka şokolad', 'Şokolad batonları', 'Qutu şokoladları'),
      node('Peçenye və vafli', 'Peçenyelər', 'Vaflilər', 'Kekslər'),
      node('Konfetlər', 'Çəki ilə konfetlər', 'Karamel', 'Marmelad'),
      node('Milli şirniyyatlar', 'Paxlava', 'Şəkərbura'),
      { name: 'Saqqız' }
    ]
  },
  {
    id: 'dairy', name: 'Süd və emal olunmuş ət məhsulları', icon: '🥛', children: [
      node('Süd məhsulları', 'Süd', 'Qatıq və ayran', 'Xama', 'Kəsmik', 'Yoqurt'),
      node('Pendirlər', 'Ağ pendir', 'Sarı pendir', 'Ərimiş pendir'),
      node('Yağlar', 'Kərə yağı', 'Marqarin'),
      node('Emal olunmuş ət məhsulları', 'Kolbasalar', 'Sosislər', 'Vetçina')
    ]
  },
  {
    id: 'health', name: 'Sağlam yaşam', icon: '🥗', children: [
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
    id: 'produce', name: 'Meyvə tərəvəz bitkilər', icon: '🥬', children: [
      node('Meyvələr', 'Alma və armud', 'Sitrus meyvələri', 'Tropik meyvələr', 'Giləmeyvələr'),
      node('Tərəvəzlər', 'Pomidor və xiyar', 'Kartof və soğan', 'Bibər və badımcan'),
      node('Göyərti', 'Şüyüd və keşniş', 'Kahı'),
      { name: 'Güllər və bitkilər' }
    ]
  },
  {
    id: 'catering', name: 'Ketrinq-take away', icon: '🥡', children: [
      node('Hazır yeməklər', 'İsti yeməklər', 'Salatlar'),
      node('Qəlyanaltılar', 'Sendviçlər', 'Dönər və lavaş'),
      { name: 'Yarımfabrikatlar' }
    ]
  },
  {
    id: 'pets', name: 'Heyvan yeməkləri və qulluq məhsulları', icon: '🐾', children: [
      node('Pişiklər üçün', 'Pişik quru yemi', 'Pişik konservi', 'Pişik qumu'),
      node('İtlər üçün', 'İt quru yemi', 'İt konservi'),
      { name: 'Quş və balıqlar üçün' }
    ]
  },
  {
    id: 'houseware', name: 'Ev əşyaları', icon: '🍽️', children: [
      node('Mətbəx ləvazimatları', 'Qazan və tavalar', 'Bıçaqlar', 'Saxlama qabları'),
      node('Süfrə əşyaları', 'Boşqablar', 'Stəkan və fincanlar', 'Qaşıq və çəngəllər'),
      { name: 'Birdəfəlik qablar' },
      { name: 'Ev tekstili' }
    ]
  },
  {
    id: 'frozen', name: 'Donmuş məhsullar', icon: '🧊', children: [
      node('Dondurma', 'Stəkan dondurma', 'Çubuqlu dondurma', 'Ailəvi dondurma'),
      { name: 'Donmuş tərəvəz və meyvə' },
      node('Donmuş yarımfabrikatlar', 'Düşbərə', 'Kotlet və naqqets', 'Pizza'),
      { name: 'Donmuş xəmir' }
    ]
  },
  {
    id: 'bakery', name: 'Çörək və mayalı məmulatlar', icon: '🍞', children: [
      node('Çörək', 'Ağ çörək', 'Qara çörək', 'Təndir çörəyi', 'Lavaş'),
      node('Mayalı məmulatlar', 'Bulkalar', 'Kruassanlar', 'Poğaçalar'),
      { name: 'Tort və piroqlar' }
    ]
  },
  {
    id: 'flour', name: 'Un məmulatları', icon: '🌾', children: [
      node('Un', 'Buğda unu', 'Qarğıdalı unu'),
      node('Xəmir məmulatları', 'Yufka', 'Əriştə', 'Xingal'),
      node('Qənnadı əlavələri', 'Maya', 'Qabartma tozu', 'Vanil')
    ]
  },
  {
    id: 'stationery', name: 'Dəftərxana materialları', icon: '✏️', children: [
      node('Yazı ləvazimatları', 'Qələmlər', 'Karandaşlar', 'Markerlər'),
      node('Kağız ləvazimatları', 'Dəftərlər', 'A4 kağızı', 'Qovluqlar'),
      { name: 'Ofis ləvazimatları' }
    ]
  },
  {
    id: 'meat', name: 'Ət məhsulları', icon: '🥩', children: [
      node('Mal əti', 'Mal əti tikə', 'Mal qiyməsi', 'Mal qabırğası'),
      node('Quzu əti', 'Quzu budu', 'Quzu qabırğası'),
      { name: 'İçalat' }
    ]
  },
  {
    id: 'eggs', name: 'Yumurta', icon: '🥚', children: [
      { name: 'Toyuq yumurtası' },
      { name: 'Bildirçin yumurtası' }
    ]
  },
  {
    id: 'toys', name: 'Dəftərxana oyuncaq şənlik məhsulları', icon: '🎈', children: [
      node('Oyuncaqlar', 'Konstruktorlar', 'Gəlinciklər', 'Maşınlar'),
      node('Şənlik ləvazimatları', 'Şarlar', 'Şamlar', 'Bayram bəzəkləri'),
      { name: 'Hədiyyə qablaşdırması' }
    ]
  },
  {
    id: 'dried', name: 'Quru meyvə və çərəzlər', icon: '🥜', children: [
      node('Quru meyvələr', 'Ərik qurusu', 'Kişmiş', 'Xurma'),
      node('Çərəzlər', 'Fındıq', 'Qoz', 'Badam', 'Püstə'),
      node('Tum və duzlu qəlyanaltılar', 'Tum', 'Çipslər', 'Duzlu krekerlər')
    ]
  },
  {
    id: 'drinks', name: 'Spirtsiz içkilər', icon: '🥤', children: [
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
    id: 'grocery', name: 'Ərzaq məhsulları', icon: '🥫', children: [
      node('Dənli bitkilər', 'Düyü', 'Qarabaşaq', 'Paxlalılar'),
      node('Makaron məmulatları', 'Spagetti', 'Fiqurlu makaron'),
      node('Çay və qəhvə', 'Qara çay', 'Yaşıl çay', 'Dənəli qəhvə', 'Üyüdülmüş qəhvə'),
      node('Yağ və souslar', 'Bitki yağı', 'Zeytun yağı', 'Ketçup və mayonez'),
      { name: 'Konservlər' },
      { name: 'Ədviyyat və duz' }
    ]
  },
  {
    id: 'care', name: 'Şəxsi qulluq', icon: '🧴', children: [
      node('Saç baxımı', 'Şampunlar', 'Balzam və maskalar', 'Saç boyaları'),
      node('Gigiyena', 'Diş pastası və fırçaları', 'Sabunlar', 'Duş gelləri', 'Dezodorantlar'),
      node('Qırxılma vasitələri', 'Ülgüclər', 'Qırxılma köpüyü'),
      node('Bədən və üz qulluğu', 'Kremlər', 'Losyonlar')
    ]
  }
];

export const CATEGORY_BY_ID: Record<string, Category> = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]));
