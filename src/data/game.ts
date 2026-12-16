interface GameLevel {
  title: string;
  story: string;
  /** məhsul id → lazım olan say */
  need: Readonly<Record<string, number>>;
}

export const GAME_LEVELS: readonly GameLevel[] = [
  { title: 'Səhər yeməyi', story: 'Ailə oyanır – səhər süfrəsi üçün lazım olanları tapın.', need: { 'qaymaq-qatiq': 1, 'akadia-feta': 1, 'zira-fig': 1, 'final-tea': 1 } },
  { title: 'Makaron axşamı', story: 'Axşama toyuqlu makaron bişəcək. Spagetti, toyuq, pomidor və 2 su götürün.', need: { 'ankara-spaghetti': 1, 'shirvan-quarters': 1, tomato: 1, borjomi: 2 } },
  { title: 'Təmizlik günü', story: 'Evi bayrama hazırlayırıq.', need: { fairy: 1, chaika: 1, 'sun-dispenser': 2, 'aura-towel': 1, 'pure-sense-soap': 1 } },
  { title: 'Bayram süfrəsi', story: 'Qonaqlar gəlir! Siyahını diqqətlə oxuyun.', need: { apple: 2, orange: 2, banana: 1, merci: 2, 'natura-pomegranate': 1, 'nescafe-classic-jar': 1, 'shirvan-file': 1 } }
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
  { kind: 'fridge', x: 0, z: -12.9, facing: '+z', length: 16, sign: 'ƏT VƏ SÜD', color: '#a80f16', ids: ['qaymaq-qatiq', 'akadia-feta', 'shirvan-file', 'shirvan-quarters'] },
  { kind: 'shelf', x: -5.6, z: -2, facing: '-x', length: 12, sign: 'MAKARON', color: '#d71920', ids: ['ankara-spaghetti', 'barilla-fettuccine'] },
  { kind: 'shelf', x: -4.4, z: -2, facing: '+x', length: 12, sign: 'ŞİRNİYYAT', color: '#a80f16', ids: ['zira-fig', 'merci'] },
  { kind: 'shelf', x: -0.6, z: -2, facing: '-x', length: 12, sign: 'ÇAY & QƏHVƏ', color: '#d71920', ids: ['final-tea', 'nescafe-classic-jar'] },
  { kind: 'shelf', x: 0.6, z: -2, facing: '+x', length: 12, sign: 'İÇKİLƏR', color: '#a80f16', ids: ['borjomi', 'natura-pomegranate'] },
  { kind: 'shelf', x: 4.4, z: -2, facing: '-x', length: 12, sign: 'TƏMİZLİK', color: '#d71920', ids: ['fairy', 'chaika', 'aura-towel', 'sun-dispenser'] },
  { kind: 'shelf', x: 5.6, z: -2, facing: '+x', length: 12, sign: 'ŞƏXSİ BAXIM', color: '#a80f16', ids: ['gliss-liquid-silk', 'rexona-invisible', 'pure-sense-soap', 'garnier-color'] }
];

/** Kassa piştaxtasının yeri */
export const CHECKOUT = { x: 7.4, z: 7.4 } as const;
