import type { ActionId } from '@/types';

export interface VirtualStop {
  /** Kameranın dayandığı nöqtə (z oxu boyunca) */
  z: number;
  /** Kameranın yana dönməsi (radian) */
  yaw: number;
  title: string;
  text: string;
  /** Bu rəfdə duran məhsulların id-ləri */
  ids: readonly string[];
  /** Tavandan asılan lövhənin yazısı və rəngi */
  sign: string;
  signColor: string;
  actions: readonly { label: string; action: ActionId; primary?: boolean }[];
}

export const VIRTUAL_STOPS: readonly VirtualStop[] = [
  {
    z: -4, yaw: 0.3, title: 'Meyvə-Tərəvəz',
    text: 'Hər gün təzə gətirilən meyvə və tərəvəz. Məhsulu klikləyin – arabaya düşsün, ya da sürüşdürüb özünüz buraxın.',
    ids: ['apple', 'orange', 'tomato'], sign: 'MEYVƏ-TƏRƏVƏZ', signColor: '#1e8f4e',
    actions: [{ label: 'Meyvə-Tərəvəz rəfi', action: 'cat:produce' }]
  },
  {
    z: -20, yaw: -0.3, title: 'Süd və qida',
    text: 'Süd, makaron, düyü və içkilər – gündəlik süfrənin əsasları bir yerdə.',
    ids: ['milk', 'pasta', 'rice', 'juice'], sign: 'SÜD & QİDA', signColor: '#2368b5',
    actions: [{ label: 'Qida rəfi', action: 'cat:grocery' }]
  },
  {
    z: -36, yaw: 0.3, title: 'Həftənin endirimi',
    text: 'Bu həftənin kampaniya məhsulları. Kart sahibləri əlavə 3% keşbek qazanır.',
    ids: ['coffee', 'honey', 'chocolate', 'tea', 'water'], sign: 'HƏFTƏNİN ENDİRİMİ', signColor: '#d9531e',
    actions: [{ label: 'Kampaniyalara bax', action: 'deals' }]
  },
  {
    z: -52, yaw: 0, title: 'Kassa',
    text: 'Səbətinizə baxın, sifarişi rəsmiləşdirin və ya kataloqda davam edin.',
    ids: [], sign: 'KASSA', signColor: '#7a2fa8',
    actions: [{ label: 'Səbətə bax', action: 'cart', primary: true }, { label: 'Kataloqa keç', action: 'catalog' }]
  }
];
