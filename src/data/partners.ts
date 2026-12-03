export type PartnerArt = 'sign' | 'gift' | 'media' | 'supply' | 'supplier' | 'wholesale' | 'rent';

export interface PartnerOffer {
  id: PartnerArt;
  title: string;
  text: string;
}

export const PARTNER_OFFERS: readonly PartnerOffer[] = [
  { id: 'sign', title: 'Reklam yerlərinin icarəsi', text: 'Filiallarımızdakı reklam sahələrindən brendinizi tanıtmaq üçün istifadə edin.' },
  { id: 'gift', title: 'Korporativ hədiyyə', text: 'Əməkdaşlarınıza hədiyyə etmək üçün Grandmart Kart balansını artırın.' },
  { id: 'media', title: 'Media', text: 'KİV nümayəndələri üçün müsahibə, açıqlama və birgə layihə təklifləri.' },
  { id: 'supply', title: 'Təchizat', text: 'Məhsullarınızı Grandmart rəflərində sərgiləmək üçün müraciət edin.' },
  { id: 'supplier', title: 'Tədarükçü müraciət forması', text: 'Grandmart tədarükçüləri sırasına qoşulmaq istəyirsinizsə, bizə yazın.' },
  { id: 'wholesale', title: 'Topdansatış', text: 'Qida və qeyri-qida məhsullarını xüsusi şərtlərlə topdan əldə edin.' },
  { id: 'rent', title: 'İcarə', text: 'Grandmart filiallarında ticarət və xidmət üçün yer icarəyə götürün.' }
];
