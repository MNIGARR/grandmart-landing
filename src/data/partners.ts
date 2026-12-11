export type PartnerArt = 'sign' | 'gift' | 'media' | 'supply' | 'supplier' | 'wholesale' | 'rent';

export interface PartnerOffer {
  id: PartnerArt;
  title: string;
  text: string;
  /** varsa, kartın arxa fonu kimi real foto göstərilir (SVG rəsm əvəzinə) */
  photo?: string;
}

export const PARTNER_OFFERS: readonly PartnerOffer[] = [
  { id: 'sign', title: 'Reklam yerlərinin icarəsi', text: 'Filiallarımızdakı reklam sahələrindən brendinizi tanıtmaq üçün istifadə edin.', photo: '/partner/reklam.webp' },
  { id: 'gift', title: 'Korporativ hədiyyə', text: 'Əməkdaşlarınız üçün hədiyyə təklifləri barədə bizə yazın.', photo: '/partner/hediyye.jpeg' },
  { id: 'media', title: 'Media', text: 'KİV nümayəndələri üçün müsahibə, açıqlama və birgə layihə təklifləri.', photo: '/partner/media.jpeg' },
  { id: 'supply', title: 'Təchizat', text: 'Məhsullarınızı Megastore rəflərində sərgiləmək üçün müraciət edin.', photo: '/partner/techizat.jpeg' },
  { id: 'supplier', title: 'Tədarükçü müraciət forması', text: 'Megastore tədarükçüləri sırasına qoşulmaq istəyirsinizsə, bizə yazın.', photo: '/partner/tedarukcu.jpeg' },
  { id: 'wholesale', title: 'Topdansatış', text: 'Qida və qeyri-qida məhsullarını xüsusi şərtlərlə topdan əldə edin.', photo: '/partner/topdansatis.jpeg' },
  { id: 'rent', title: 'İcarə', text: 'Megastore filiallarında ticarət və xidmət üçün yer icarəyə götürün.', photo: '/partner/icare.jpeg' }
];
