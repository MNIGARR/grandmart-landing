/**
 * Azərbaycan əlifbası: hər cütdə böyük və kiçik hərf eyni sıradadır.
 * Intl.Collator-un 'az' sıralaması Node və brauzerdə fərqli çıxır (ü, ö, ş…), bu da SSR hidratasiya xətası yaradır –
 * ona görə sıra sabit cədvələ görə qurulur.
 */
const ALPHABET = ['Aa', 'Bb', 'Cc', 'Çç', 'Dd', 'Ee', 'Əə', 'Ff', 'Gg', 'Ğğ', 'Hh', 'Xx', 'Iı', 'İi', 'Jj', 'Kk', 'Qq', 'Ll', 'Mm', 'Nn', 'Oo', 'Öö', 'Pp', 'Rr', 'Ss', 'Şş', 'Tt', 'Uu', 'Üü', 'Vv', 'Yy', 'Zz'];

const RANK = new Map<string, number>();
ALPHABET.forEach((pair, i) => { for (const ch of pair) RANK.set(ch, i); });

const rank = (ch: string) => RANK.get(ch) ?? 100 + ch.codePointAt(0)!;

/** Azərbaycan əlifbası ilə müqayisə (yerli parametrlərdən asılı deyil) */
export function compareAz(a: string, b: string): number {
  const n = Math.min(a.length, b.length);
  for (let i = 0; i < n; i++) {
    const d = rank(a[i]) - rank(b[i]);
    if (d) return d;
  }
  return a.length - b.length;
}
