/** Megastore-un ana səhifəsi (/ – brendləri göstərən qarşılama səhifəsidir) */
export const HOME = '/megastore';

/** Menyu ünvanı: səhifələr olduğu kimi, bölmələr ana səhifədə açılır; əlaqə (footer) hər səhifədə var */
export const navUrl = (href: string) => (href.startsWith('#') && href !== '#elaqe' ? `${HOME}${href}` : href);

/** Başqa sayta aparan menyu keçidi (məs. rəqəmsal jurnal) yeni pəncərədə açılır */
export const navTarget = (href: string) => (href.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {});
