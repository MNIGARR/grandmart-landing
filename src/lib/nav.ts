/** Menyu ünvanı: səhifələr olduğu kimi, bölmələr ana səhifədə açılır; əlaqə (footer) hər səhifədə var */
export const navUrl = (href: string) => (href.startsWith('#') && href !== '#elaqe' ? `/${href}` : href);

/** Başqa sayta aparan menyu keçidi (məs. rəqəmsal jurnal) yeni pəncərədə açılır */
export const navTarget = (href: string) => (href.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {});
