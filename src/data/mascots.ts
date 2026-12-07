import type { MascotId } from '@/lib/mascot';

/** "Maskotlarımız" bölməsindəki tanıtım mətnləri. Adlar və mətnlər buradan dəyişdirilir. */
export interface MascotProfile {
  name: string;
  role: string;
  about: string;
  traits: string[];
  /** üzərinə gələndə oynanan hərəkət */
  wave: 'talk' | 'thumbs';
}

export const MASCOT_PROFILES: Record<MascotId, MascotProfile> = {
  oglan: {
    name: 'Kapitan M',
    role: 'Ağır səbətlərin qəhrəmanı',
    about: 'Megastore-un ən güclü qəhrəmanı. Ağır səbətlər, böyük alış-veriş və iri paketlər onun işidir – su qabları, un və kartof kisələri ona yüngül gəlir. Səbətiniz nə qədər dolu olsa da, Kapitan M yanınızdadır.',
    traits: ['Polad qollar', 'Ağır yük daşıyıcı', 'Dolu səbət dostu'],
    wave: 'talk'
  },
  qiz: {
    name: 'Flash M',
    role: 'Kampaniya bələdçisi',
    about: 'Şimşək sürətli qəhrəman. Yeni kampaniyaları, mövsümi təklifləri və Ozio bonuslarını ilk o xəbər verir – heç bir fürsət gözdən qaçmır.',
    traits: ['Şimşək sürəti', 'Yeni təkliflər', 'Ozio bonusları'],
    wave: 'talk'
  },
  robot: {
    name: 'Megatron',
    role: 'Ağıllı köməkçi',
    about: 'Megastore-un ağıllı köməkçisi. Siyahınızı yadda saxlayır, qiymətləri müqayisə edir və virtual mağaza oyununda yol yoldaşınız olur.',
    traits: ['Siyahı yaddaşı', 'Qiymət hesablayıcı', 'Həmişə "əla!"'],
    wave: 'thumbs'
  }
};

export const MASCOT_TEXT = {
  eyebrow: 'Tanış olun',
  title: 'Maskotlarımız',
  lead: 'Saytda sizi qarşılayan, endirimləri göstərən və oyunda yol yoldaşı olan qəhrəmanlar. Birini seçin – küncdə o sizə kömək etsin.',
  pick: 'Köməkçim olsun',
  current: 'Sizin köməkçiniz',
  pickLabel: (name: string) => `${name} – köməkçi kimi seç`
};
