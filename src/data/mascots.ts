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
      alias: 'Murad · gündüz anbarçı, gecə Kapitan M',
      power: 'Qeyri-adi güc: ən ağır yükü qaldırır',
      motto: '“Güc yükü paylaşmaq üçündür!”',
      story: 'Gündüz Murad Megastore-un anbarında çalışan adi əməkdaşdır. Gecə mağazaya təhlükə yaxınlaşanda isə Kapitan M-ə çevrilir. Ən ağır yükü qaldırır, dostlarını və müştəriləri qoruyur. Onun üçün əsl güc başqalarının yükünü yüngülləşdirməkdir.'
    }
  },
  qiz: {
    name: 'MegaFlash',
    role: 'Kampaniya bələdçisi',
    about: 'Şimşək sürətli qəhrəman. Yeni kampaniyaları, mövsümi təklifləri və Ozio bonuslarını ilk o xəbər verir – heç bir fürsət gözdən qaçmır.',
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
    about: 'Megastore-un ağıllı köməkçisi. Siyahınızı yadda saxlayır, qiymətləri müqayisə edir və virtual mağaza oyununda yol yoldaşınız olur.',
    traits: ['Siyahı yaddaşı', 'Qiymət hesablayıcı', 'Ozio bonusları'],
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
