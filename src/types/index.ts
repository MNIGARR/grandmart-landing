export type CategoryId =
  | 'white' | 'fish' | 'baby' | 'tobacco' | 'hardware' | 'home' | 'alcohol' | 'sweets' | 'dairy' | 'health' | 'produce' | 'catering'
  | 'pets' | 'houseware' | 'frozen' | 'bakery' | 'flour' | 'stationery' | 'meat' | 'eggs' | 'toys' | 'dried' | 'drinks' | 'grocery' | 'care';

/** Kateqoriya ağacının düyünü; ad bir kateqoriya daxilində təkrarlanmır */
export interface CategoryNode {
  name: string;
  children?: readonly CategoryNode[];
}

export interface Category {
  id: CategoryId;
  name: string;
  icon: string;
  children: readonly CategoryNode[];
}

export interface Product {
  id: string;
  cat: CategoryId;
  /** Kateqoriya ağacındakı düyünün adı (mega menyu və siyahı səhifəsi) */
  sub: string;
  name: string;
  size: string;
  price: number;
  /** Endirimdən əvvəlki qiymət; yoxdursa məhsul endirimdə deyil */
  old?: number;
  emoji: string;
  /** public/ altında şəkil ünvanı */
  img: string;
}

/** Hero, kampaniya və 3D mağaza düymələrinin ediləcək işi */
export type ActionId = 'virtual' | 'catalog' | 'sale' | 'deals' | 'loyalty' | 'b2b' | 'cart' | `cat:${string}`;

