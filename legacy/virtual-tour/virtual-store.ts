import type { ActionId } from '@/types';

export interface VirtualStop {
  /** Kameranın dayandığı nöqtə (z oxu boyunca) */
  z: number;
  /** Kameranın yana dönməsi (radian) */
  yaw: number;
  title: string;
  text: string;
  /** Bu rəfdə duran tapşırıq məhsulları (endirimli olmalıdır) */
  ids: readonly string[];
  /** Tavandan asılan lövhənin yazısı və rəngi */
  sign: string;
  signColor: string;
  actions: readonly { label: string; action: ActionId; primary?: boolean }[];
}

export const VIRTUAL_STOPS: readonly VirtualStop[] = [
  {
    z: -4, yaw: 0.3, title: 'Meyvə-Tərəvəz',
    text: 'Salat üçün alma və pomidor götürün. İşıqlanan məhsulu klikləyin və ya arabaya sürüşdürün.',
    ids: ['apple', 'tomato'], sign: 'MEYVƏ-TƏRƏVƏZ', signColor: '#1e8f4e', actions: []
  },
  {
    z: -20, yaw: -0.3, title: 'Süfrənin əsası',
    text: 'Əsas yemək və içki: spagetti ilə portağal şirəsi.',
    ids: ['pasta', 'juice'], sign: 'QİDA & İÇKİ', signColor: '#2368b5', actions: []
  },
  {
    z: -36, yaw: 0.3, title: 'Şirin sonluq',
    text: 'Çay süfrəsi üçün dağ balı və dənəli qəhvə.',
    ids: ['honey', 'coffee'], sign: 'ŞİRİN GUŞƏ', signColor: '#d9531e', actions: []
  },
  {
    z: -52, yaw: 0, title: 'Kassa',
    text: '',
    ids: [], sign: 'KASSA', signColor: '#7a2fa8',
    actions: [{ label: 'Səbəti rəsmiləşdir', action: 'cart', primary: true }, { label: 'Grandmart Kart', action: 'loyalty' }]
  }
];

/** "Bayram süfrəsi" siyahısı – bütün dayanacaqlardakı məhsullar */
export const QUEST_IDS: readonly string[] = VIRTUAL_STOPS.flatMap((s) => s.ids);
