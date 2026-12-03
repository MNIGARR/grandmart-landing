export interface GameLevel {
  title: string;
  story: string;
  /** məhsul id → lazım olan say */
  need: Readonly<Record<string, number>>;
}

export const GAME_LEVELS: readonly GameLevel[] = [
  { title: 'Səhər yeməyi', story: 'Ailə oyanır – səhər süfrəsi üçün lazım olanları tapın.', need: { milk: 1, cheese: 1, honey: 1, tea: 1 } },
  { title: 'Plov axşamı', story: 'Axşama plov bişəcək. Düyü, toyuq, pomidor və 2 su götürün.', need: { rice: 1, chicken: 1, tomato: 1, water: 2 } },
  { title: 'Təmizlik günü', story: 'Evi bayrama hazırlayırıq.', need: { dishsoap: 1, detergent: 1, sponge: 2, towel: 1, soap: 1 } },
  { title: 'Bayram süfrəsi', story: 'Qonaqlar gəlir! Siyahını diqqətlə oxuyun.', need: { apple: 2, orange: 2, banana: 1, chocolate: 2, juice: 1, coffee: 1, beef: 1 } }
];

export type ShelfKind = 'produce' | 'shelf' | 'fridge';

/** Rəf üzü: hansı divarda/gondolada hansı məhsullar durur */
export interface ShelfFace {
  kind: ShelfKind;
  /** üzün mərkəzi */
  x: number;
  z: number;
  /** alıcıya baxan istiqamət */
  facing: '+x' | '-x' | '+z';
  length: number;
  sign: string;
  color: string;
  ids: readonly string[];
}

export const SHELF_FACES: readonly ShelfFace[] = [
  { kind: 'produce', x: -10.4, z: -2, facing: '+x', length: 14, sign: 'MEYVƏ-TƏRƏVƏZ', color: '#d71920', ids: ['apple', 'banana', 'tomato', 'orange'] },
  { kind: 'fridge', x: 0, z: -12.9, facing: '+z', length: 16, sign: 'ƏT VƏ SÜD', color: '#2368b5', ids: ['milk', 'cheese', 'beef', 'chicken'] },
  { kind: 'shelf', x: -5.6, z: -2, facing: '-x', length: 12, sign: 'DÜYÜ & MAKARON', color: '#b45309', ids: ['rice', 'pasta'] },
  { kind: 'shelf', x: -4.4, z: -2, facing: '+x', length: 12, sign: 'ŞİRNİYYAT', color: '#9d174d', ids: ['honey', 'chocolate'] },
  { kind: 'shelf', x: -0.6, z: -2, facing: '-x', length: 12, sign: 'ÇAY & QƏHVƏ', color: '#a50f15', ids: ['tea', 'coffee'] },
  { kind: 'shelf', x: 0.6, z: -2, facing: '+x', length: 12, sign: 'İÇKİLƏR', color: '#c2410c', ids: ['water', 'juice'] },
  { kind: 'shelf', x: 4.4, z: -2, facing: '-x', length: 12, sign: 'TƏMİZLİK', color: '#0e7490', ids: ['dishsoap', 'detergent', 'towel', 'sponge'] },
  { kind: 'shelf', x: 5.6, z: -2, facing: '+x', length: 12, sign: 'ŞƏXSİ BAXIM', color: '#6d28d9', ids: ['shampoo', 'toothpaste', 'soap', 'razor'] }
];

/** Kassa piştaxtasının yeri */
export const CHECKOUT = { x: 7.4, z: 7.4 } as const;
