/* Komikslər: hər sayın səhifələri public/comics/<id>/NN.webp (01 – üz qabığı), rəfdəki kiçik üz qabığı cover-sm.webp */
export interface Comic {
  id: string;
  series: string;
  issue: string;
  title: string;
  blurb: string;
  /** səhifə sayı (üz qabığı daxil, cüt olmalıdır: vərəqin iki üzü) */
  pages: number;
  cover: string;
  /** hələ çıxmayıb: rəfdə görünür, açılmır */
  soon?: boolean;
}

export const COMICS: Comic[] = [
  {
    id: 'heroes-1',
    series: 'Megastore Heroes',
    issue: '№1',
    title: 'Qiymət dalğası',
    blurb: 'Dr. PriceChaos mağazadakı qiymətləri qarışdırır! Anbardar Murad və kassir Leyla isə gözlənilmədən Kapitan M və MegaFlash-a çevrilirlər. MegaDostun köməyi ilə mağazanı xilas edə biləcəklərmi?',
    pages: 20,
    cover: '/comics/heroes-1/cover-sm.webp'
  },
  {
    id: 'heroes-2',
    series: 'Megastore Heroes',
    issue: '№2',
    title: 'Ağır səbət qalmaqalı',
    blurb: 'Dr. PriceChaos ikinci raundda yeni planını işə salır: bu dəfə qəhrəmanların gücünü deyil, hərəkətini dayandırmağa çalışacaq.',
    pages: 20,
    cover: '/comics/heroes-1/next-sm.webp',
    soon: true
  }
];

export const comicPage = (c: Comic, n: number) => `/comics/${c.id}/${String(n).padStart(2, '0')}.webp`;

export const COMICS_TEXT = {
  title: 'Komikslər',
  lead: 'Megastore qəhrəmanlarının macəraları səni gözləyir! Komiksi seç, oxumağa başla və səhifələri çevir.',
  shelfLabel: 'Komiks kitabları',
  read: 'Oxumağa başla',
  soon: 'Tezliklə',
  pagesCount: (n: number) => `${n} səhifə`,
  dialog: (t: string) => `${t} – komiks kitabı`,
  close: 'Kitabı bağla',
  prev: 'Əvvəlki səhifə',
  next: 'Növbəti səhifə',
  soundOn: 'Səhifə səsini aç',
  soundOff: 'Səhifə səsini söndür',
  cover: 'Üz qabığı',
  back: 'Son səhifə',
  pageAlt: (n: number, t: string) => `${t}, səhifə ${n}`
};
