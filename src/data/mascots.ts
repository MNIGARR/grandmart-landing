import type { MascotId } from '@/lib/mascot';

/** "Qəhrəmanlarımız" bölməsindəki tanıtım mətnləri. Adlar və mətnlər buradan dəyişdirilir. */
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
    role: 'Ağır alış-verişin qəhrəmanı',
    about: 'Megastore-un ən güclü qəhrəmanı Kapitan M-dir! Böyük alış-verişlərdə və ağır paketləri daşımaqda o, həmişə köməyinizə hazırdır.',
    traits: ['Güclü qollar', 'Ağır yüklərin köməkçisi', 'Alış-veriş dostu'],
    back: {
      alias: 'Murad · gündüz anbarçı, gecə Kapitan M',
      power: 'Qeyri-adi güc: ən ağır yükü qaldırır',
      motto: '“Güc yükü paylaşmaq üçündür!”',
      story: 'Gündüz Murad Megastore-un anbarında çalışan adi əməkdaşdır. Gecə mağazaya təhlükə yaxınlaşanda isə Kapitan M-ə çevrilir. Ən ağır yükü qaldırır, dostlarını və müştəriləri qoruyur. Onun üçün əsl güc başqalarının yükünü yüngülləşdirməkdir.'
    }
  },
  qiz: {
    name: 'MegaFlash',
    role: 'Endirim və kampaniya bələdçisi',
    about: 'MegaFlash ən yeni kampaniyaları, mövsümi təklifləri və Ozio bonuslarını sizə ilk çatdırır. Sərfəli fürsətləri qaçırmayın!',
    traits: ['Şimşək sürəti', 'Yeni təkliflər', 'Həmişə "əla!"'],
    back: {
      alias: 'Leyla · gündüz kassir, gecə MegaFlash',
      power: 'İldırım sürəti',
      motto: '“Hər endirimi vaxtında çatdırarıq!”',
      story: 'Gündüz Leyla müştəriləri gülərüzlə qarşılayan kassirdir. Gecə isə ildırım sürətli MegaFlash-a çevrilir. Qiymətləri qarışdıranlar ondan qaça bilmir: hər endirim vaxtında və yerində olsun deyə o, hamıdan tez hərəkət edir.'
    }
  },
  robot: {
    name: 'MegaDost',
    role: 'Ağıllı köməkçi',
    about: 'Megastore-un ağıllı köməkçisi MegaDost alış-veriş siyahınızı yadda saxlayır, qiymətləri müqayisə etməyə və virtual alış-veriş oyununda irəliləməyə kömək edir.',
    traits: ['Alış-veriş siyahısı', 'Qiymət müqayisəsi', 'Ozio bonusları'],
    back: {
      alias: 'MegaDost · skanerdən qəhrəmana',
      power: 'Skan edir, hesablayır, siqnalın izini tapır',
      motto: '“Hər qiyməti dürüstcə hesablayarıq!”',
      story: 'MegaDost mağazada rəfləri yoxlayan adi skaner robot idi. M nişanının gücü onu əsl komanda dostuna çevirdi. İndi qiymətləri yoxlayır, təhlükəni əvvəlcədən hesablayır və qəhrəmanlara yol göstərir.'
    }
  }
};

export const MASCOT_TEXT = {
  eyebrow: 'Tanış olun',
  title: 'Qəhrəmanlarımız',
  lead: 'Saytda sizi qarşılayan, endirimlərdən xəbərdar edən və oyunlarda sizə kömək edən qəhrəmanlarımızla tanış olun. Seçiminizi edin, qəhrəmanınız sizə yol göstərsin!',
  pick: 'Bu qəhrəmanı seç',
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
