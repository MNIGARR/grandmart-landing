interface GameLevel {
  title: string;
  story: string;
  /** məhsul id → lazım olan say */
  need: Readonly<Record<string, number>>;
}

export const GAME_LEVELS: readonly GameLevel[] = [
  { title: 'Səhər yeməyi', story: 'Ailə oyanır – səhər süfrəsi üçün lazım olanları tapın.', need: { milk: 1, cheese: 1, honey: 1, tea: 1 } },
  { title: 'Plov axşamı', story: 'Axşama plov bişəcək. Düyü, toyuq, pomidor və 2 su götürün.', need: { rice: 1, chicken: 1, tomato: 1, water: 2 } },
  { title: 'Təmizlik günü', story: 'Evi bayrama hazırlayırıq.', need: { fairy: 1, chaika: 1, 'sun-dispenser': 2, 'aura-towel': 1, 'pure-sense-soap': 1 } },
  { title: 'Bayram süfrəsi', story: 'Qonaqlar gəlir! Siyahını diqqətlə oxuyun.', need: { apple: 2, orange: 2, banana: 1, merci: 2, juice: 1, 'nescafe-classic-jar': 1, beef: 1 } }
];

type ShelfKind = 'produce' | 'shelf' | 'fridge';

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
  { kind: 'fridge', x: 0, z: -12.9, facing: '+z', length: 16, sign: 'ƏT VƏ SÜD', color: '#a80f16', ids: ['milk', 'cheese', 'beef', 'chicken'] },
  { kind: 'shelf', x: -5.6, z: -2, facing: '-x', length: 12, sign: 'DÜYÜ & MAKARON', color: '#d71920', ids: ['rice', 'pasta'] },
  { kind: 'shelf', x: -4.4, z: -2, facing: '+x', length: 12, sign: 'ŞİRNİYYAT', color: '#a80f16', ids: ['honey', 'merci'] },
  { kind: 'shelf', x: -0.6, z: -2, facing: '-x', length: 12, sign: 'ÇAY & QƏHVƏ', color: '#d71920', ids: ['tea', 'nescafe-classic-jar'] },
  { kind: 'shelf', x: 0.6, z: -2, facing: '+x', length: 12, sign: 'İÇKİLƏR', color: '#a80f16', ids: ['water', 'juice'] },
  { kind: 'shelf', x: 4.4, z: -2, facing: '-x', length: 12, sign: 'TƏMİZLİK', color: '#d71920', ids: ['fairy', 'chaika', 'aura-towel', 'sun-dispenser'] },
  { kind: 'shelf', x: 5.6, z: -2, facing: '+x', length: 12, sign: 'ŞƏXSİ BAXIM', color: '#a80f16', ids: ['gliss-liquid-silk', 'rexona-invisible', 'pure-sense-soap', 'garnier-color'] }
];

/** Kassa piştaxtasının yeri */
export const CHECKOUT = { x: 7.4, z: 7.4 } as const;
