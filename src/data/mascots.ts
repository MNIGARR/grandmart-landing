import type { MascotId } from '@/lib/mascot';

/** "Maskotlarımız" bölməsindəki tanıtım mətnləri. Adlar və mətnlər buradan dəyişdirilir. */
interface MascotProfile {
  name: string;
  role: string;
  about: string;
  traits: string[];
  /** kartın arxa üzü: kimlik, güc, şüar və hekayə (kartı çevirəndə yazılır) */
  back: { alias: string; power: string; motto: string; story: string };
}

export const MASCOT_PROFILES: Record<MascotId, MascotProfile> = {
  oglan: {
    name: 'Kapitan M',
    role: 'Ağır səbətlərin qəhrəmanı',
    about: 'Megastore-un ən güclü qəhrəmanı. Ağır səbətlər, böyük alış-veriş və iri paketlər onun işidir. Səbətiniz nə qədər dolu olsa da, Kapitan M yanınızdadır.',
    traits: ['Polad qollar', 'Ağır yük daşıyıcı', 'Dolu səbət dostu'],
    back: {
      alias: 'Kapitan M · Səbətlərin qoruyucusu',
      power: 'Qeyri-adi qüvvə və qorumaq iradəsi',
      motto: '“Hər səbət yüngül, hər müştəri qəhrəman!”',
      story: 'Kapitan M qalaktikanın ən güclü qoruyucusu idi, amma Dr. PriceChaos qarşısında yorulmuşdu. MegaDost ona Yerdəki Megastore-dan danışanda o, əvvəl şübhələndi. Sonra Yerə enib bir uşağın nənəsinin ağır səbətini daşıdığını gördü və qərarını verdi: burada qalacaq. Murad adı ilə yeni həyatına başladı və artıq hər gün mağazanın qapısında qoruyucu kimi dayanır.'
    }
  },
  qiz: {
    name: 'MegaFlash',
    role: 'Kampaniya bələdçisi',
    about: 'Şimşək sürətli qəhrəman. Yeni kampaniyaları, mövsümi təklifləri və Ozio bonuslarını ilk o xəbər verir – heç bir fürsət gözdən qaçmır.',
    traits: ['Şimşək sürəti', 'Yeni təkliflər', 'Həmişə "əla!"'],
    back: {
      alias: 'MEgaFlash · İldırım sürətli kömək',
      power: 'İldırım sürəti',
      motto: '“Mən çatanda, qiymət də düzəlir!”',
      story: 'MegaFlash qalaktikanın ən sürətlisi idi və MegaDost-un təklifini ilk qəbul edən o oldu. Atmosferə şimşək kimi daxil olub arxasında sarı iz qoyaraq Megastore-un qarşısına endi. İnsanlar heyranlıqla baxdı, o isə gülümsədi, çünki ilk dəfə kimsə ondan sürətini yox, gülüşünü gözləyirdi. Leyla adını seçdi və indi endirim günlərində etiketləri qarışdıran Etiket Əcinnələrinə qarşı ilk çıxan odur.'
    }
  },
  robot: {
    name: 'MegaDost',
    role: 'Ağıllı köməkçi',
    about: 'Megastore-un ağıllı köməkçisi. Siyahınızı yadda saxlayır, qiymətləri müqayisə edir və virtual mağaza oyununda yol yoldaşınız olur.',
    traits: ['Siyahı yaddaşı', 'Qiymət hesablayıcı', 'Ozio bonusları'],
    back: {
      alias: 'MegaDost · Kosmosdan gələn bələdçi',
      power: 'Hər məhsulu saniyələr içində tapır',
      motto: '“Soruş, tapım. Gül, sevinim!”',
      story: 'MegaDost Megastore-un anbarında yığılmış, sınaq üçün kosmosa buraxılmış robot idi. Əlaqə kəsiləndən sonra illərlə qalaktikaları gəzdi. Amma hər gecə mağazanın damındakı sarı “M” siqnalını tuturdu, o siqnal ona evi xatırladırdı. Dr. PriceChaos qiymətləri qarışdıranda MegaDost siqnalın izi ilə qəhrəmanları Yerə gətirdi: “Mənə inanın, ora ev kimidir.” İndi o, hər müştərinin yol göstərən dostudur.'
    }
  }
};

export const MASCOT_TEXT = {
  eyebrow: 'Tanış olun',
  title: 'Maskotlarımız',
  lead: 'Saytda sizi qarşılayan, endirimləri göstərən və oyunda yol yoldaşı olan qəhrəmanlar. Birini seçin – küncdə o sizə kömək etsin.',
  pick: 'Köməkçim olsun',
  current: 'Sizin köməkçiniz',
  flip: 'Hekayəsini oxu',
  flipBack: 'Kartı geri çevir',
  labels: { power: 'Güc', motto: 'Şüar', story: 'Hekayə' },
  pickLabel: (name: string) => `${name} – köməkçi kimi seç`,
  /** AR pəncərəsi (MascotAR.tsx): loading, ready, error – modelin altındakı izah */
  ar: {
    button: 'Otağında gör',
    title: (name: string) => `${name} sizin otağınızda`,
    start: 'Kamerada göstər',
    native: 'Döşəməyə qoy (AR)',
    back: 'Geri',
    liveHint: 'Kamera açıqdır. Qızı barmaqla fırladın, iki barmaqla böyüdün, sonra şəkil çəkin.',
    loading: 'Model yüklənir…',
    ready: 'Modeli barmaqla fırladın. «Kamerada göstər» kameranı açır və qızı kameranın üstündə göstərir; şəkil çəkib paylaşa bilərsiniz. Telefonda «Döşəməyə qoy» düyməsi də ola bilər: o, qızı real döşəməyə və ya masaya yerləşdirir.',
    error: 'Model yüklənmədi. İnternet bağlantısını yoxlayıb pəncərəni yenidən açın.'
  }
};
