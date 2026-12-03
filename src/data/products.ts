import type { Product } from '@/types';

// old – endirimdən əvvəlki qiymət; yoxdursa məhsul endirimdə deyil
export const PRODUCTS: readonly Product[] = [
  { id: 'apple', cat: 'produce', sub: 'Meyvələr', name: 'Qırmızı alma (Quba)', size: '1 kq', price: 2.49, old: 2.99, emoji: '🍎', img: '/products/apple.jpg' },
  { id: 'banana', cat: 'produce', sub: 'Meyvələr', name: 'Banan', size: '1 kq', price: 3.29, emoji: '🍌', img: '/products/banana.jpg' },
  { id: 'tomato', cat: 'produce', sub: 'Tərəvəzlər', name: 'Pomidor', size: '1 kq', price: 2.79, old: 3.49, emoji: '🍅', img: '/products/tomato.jpg' },
  { id: 'orange', cat: 'produce', sub: 'Meyvələr', name: 'Portağal (Lənkəran)', size: '1 kq', price: 2.99, emoji: '🍊', img: '/products/orange.jpg' },
  { id: 'beef', cat: 'dairy', sub: 'Ət məhsulları', name: 'Mal əti, lətli', size: '1 kq', price: 17.9, emoji: '🥩', img: '/products/beef.jpg' },
  { id: 'chicken', cat: 'dairy', sub: 'Ət məhsulları', name: 'Toyuq budu', size: '1 kq', price: 7.49, old: 8.99, emoji: '🍗', img: '/products/chicken.jpg' },
  { id: 'milk', cat: 'dairy', sub: 'Süd məhsulları', name: 'İnək südü 3,2%', size: '1 l', price: 1.95, emoji: '🥛', img: '/products/milk.jpg' },
  { id: 'cheese', cat: 'dairy', sub: 'Süd məhsulları', name: 'Ağ pendir, duzlu', size: '500 q', price: 6.49, old: 7.99, emoji: '🧀', img: '/products/cheese.jpg' },
  { id: 'rice', cat: 'grocery', sub: 'Dənli və makaron', name: 'Basmati düyü', size: '1 kq', price: 4.79, emoji: '🍚', img: '/products/rice.jpg' },
  { id: 'pasta', cat: 'grocery', sub: 'Dənli və makaron', name: 'Spagetti', size: '500 q', price: 1.29, old: 1.59, emoji: '🍝', img: '/products/pasta.jpg' },
  { id: 'honey', cat: 'grocery', sub: 'Bal və şirniyyat', name: 'Dağ balı', size: '500 q', price: 12.9, old: 15.9, emoji: '🍯', img: '/products/honey.jpg' },
  { id: 'chocolate', cat: 'grocery', sub: 'Bal və şirniyyat', name: 'Südlü şokolad', size: '90 q', price: 2.19, emoji: '🍫', img: '/products/chocolate.jpg' },
  { id: 'water', cat: 'drinks', sub: 'Su və şirələr', name: 'Mineral su, qazsız', size: '1,5 l', price: 0.95, emoji: '💧', img: '/products/water.jpg' },
  { id: 'juice', cat: 'drinks', sub: 'Su və şirələr', name: 'Portağal şirəsi', size: '1 l', price: 2.89, old: 3.49, emoji: '🧃', img: '/products/juice.jpg' },
  { id: 'tea', cat: 'drinks', sub: 'Çay və qəhvə', name: 'Lənkəran qara çayı', size: '250 q', price: 4.5, emoji: '🍵', img: '/products/tea.jpg' },
  { id: 'coffee', cat: 'drinks', sub: 'Çay və qəhvə', name: 'Dənəli qəhvə', size: '250 q', price: 9.9, old: 12.5, emoji: '☕', img: '/products/coffee.jpg' },
  { id: 'dishsoap', cat: 'home', sub: 'Təmizlik vasitələri', name: 'Qabyuyan maye', size: '1 l', price: 3.49, old: 4.29, emoji: '🫧', img: '/products/dishsoap.jpg' },
  { id: 'detergent', cat: 'home', sub: 'Təmizlik vasitələri', name: 'Paltaryuyan toz', size: '3 kq', price: 11.9, emoji: '🧺', img: '/products/detergent.jpg' },
  { id: 'towel', cat: 'home', sub: 'Məişət malları', name: 'Kağız dəsmal', size: '4 rulon', price: 3.2, emoji: '🧻', img: '/products/towel.jpg' },
  { id: 'sponge', cat: 'home', sub: 'Məişət malları', name: 'Mətbəx süngəri', size: '5 ədəd', price: 1.6, emoji: '🧽', img: '/products/sponge.jpg' },
  { id: 'shampoo', cat: 'care', sub: 'Saç baxımı', name: 'Şampun, bütün saç tipləri', size: '400 ml', price: 6.9, old: 8.5, emoji: '🧴', img: '/products/shampoo.jpg' },
  { id: 'toothpaste', cat: 'care', sub: 'Gigiyena', name: 'Diş pastası', size: '100 ml', price: 3.4, emoji: '🪥', img: '/products/toothpaste.jpg' },
  { id: 'soap', cat: 'care', sub: 'Gigiyena', name: 'Əl sabunu', size: '4 ədəd', price: 3.1, emoji: '🧼', img: '/products/soap.jpg' },
  { id: 'razor', cat: 'care', sub: 'Qırxılma vasitələri', name: 'Ülgüc dəsti', size: '5 ədəd', price: 5.9, old: 7.4, emoji: '🪒', img: '/products/razor.jpg' }
];

export const PRODUCT_BY_ID: Record<string, Product> = Object.fromEntries(PRODUCTS.map((p) => [p.id, p]));

export const productsOf = (ids: readonly string[]): Product[] =>
  ids.flatMap((id) => (PRODUCT_BY_ID[id] ? [PRODUCT_BY_ID[id]] : []));
