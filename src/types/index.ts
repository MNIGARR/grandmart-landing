export type CategoryId = 'produce' | 'dairy' | 'grocery' | 'drinks' | 'home' | 'care';

export interface Category {
  id: CategoryId;
  name: string;
  icon: string;
}

export interface Product {
  id: string;
  cat: CategoryId;
  /** Alt kateqoriya (mega menyu və siyahı səhifəsi) */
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

export interface Slide {
  tag: string;
  title: string;
  text: string;
  photos: [string, string, string];
  cta: { label: string; action: ActionId };
  cta2: { label: string; action: ActionId };
  gradient: string;
}
