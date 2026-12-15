import { TEXT } from '@/data/text';

const L = TEXT.listing;

/** 1 … 4 5 [6] 7 8 … 20 şəklində göstəriləcək səhifə nömrələri (null = "…") */
function pageList(page: number, total: number): (number | null)[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const set = new Set([1, total, page - 1, page, page + 1]);
  if (page <= 3) { set.add(2); set.add(3); set.add(4); }
  if (page >= total - 2) { set.add(total - 1); set.add(total - 2); set.add(total - 3); }
  const nums = [...set].filter((n) => n >= 1 && n <= total).sort((a, b) => a - b);
  const out: (number | null)[] = [];
  nums.forEach((n, i) => {
    if (i && n - nums[i - 1] > 1) out.push(null);
    out.push(n);
  });
  return out;
}

interface Props {
  page: number;
  total: number;
  onChange: (page: number) => void;
}

/** Nömrəli səhifələmə. Cəmi bir səhifə varsa göstərilmir. */
export function Pagination({ page, total, onChange }: Props) {
  if (total <= 1) return null;
  const go = (n: number) => { if (n >= 1 && n <= total && n !== page) onChange(n); };

  return (
    <nav className="pager" aria-label={L.pagination}>
      <ul>
        <li>
          <button className="pager__btn pager__btn--nav" type="button" disabled={page === 1} aria-label={L.prevPage} onClick={() => go(page - 1)}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m15 5-7 7 7 7" /></svg>
          </button>
        </li>
        {pageList(page, total).map((n, i) => (
          <li key={n ?? `gap${i}`}>
            {n === null ? (
              <span className="pager__gap" aria-hidden="true">…</span>
            ) : (
              <button className="pager__btn" type="button" aria-label={L.pageN(n)} aria-current={n === page ? 'page' : undefined} onClick={() => go(n)}>{n}</button>
            )}
          </li>
        ))}
        <li>
          <button className="pager__btn pager__btn--nav" type="button" disabled={page === total} aria-label={L.nextPage} onClick={() => go(page + 1)}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 5 7 7-7 7" /></svg>
          </button>
        </li>
      </ul>
    </nav>
  );
}
