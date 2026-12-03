/** Menyu ünvanı: səhifələr olduğu kimi, bölmələr ana səhifədə açılır; əlaqə (footer) hər səhifədə var */
export const navUrl = (href: string) => (href.startsWith('#') && href !== '#elaqe' ? `/${href}` : href);
