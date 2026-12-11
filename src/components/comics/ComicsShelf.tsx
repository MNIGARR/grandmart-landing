'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { COMICS, COMICS_TEXT as C, comicPage, type Comic } from '@/data/comics';
import { ComicReader } from './ComicReader';
import { unlockSound } from '@/lib/pageSound';

/** Komiks rəfi: kitabın üzünə basanda o, ekranın ortasına gəlir və real kitab kimi açılır (ComicReader) */
export function ComicsShelf() {
  const [open, setOpen] = useState<Comic | null>(null);
  const covers = useRef<Record<string, HTMLElement | null>>({});

  // kitab açılanda üz qabığı dərhal çevrilir: altındakı ilk səhifələr əvvəlcədən yüklənsin ki, ağ kağız görünməsin
  useEffect(() => {
    const keep: HTMLImageElement[] = [];
    const warm = () => COMICS.filter((c) => !c.soon).forEach((c) => [1, 2, 3, 4].forEach((n) => { const im = new window.Image(); im.src = comicPage(c, n); keep.push(im); }));
    const id = window.setTimeout(warm, 600);
    return () => window.clearTimeout(id);
  }, []);

  return (
    <>
      <ul className="comics__shelf" aria-label={C.shelfLabel}>
        {COMICS.map((c) => {
          const body = (
            <>
              <span className="cbook" data-soon={c.soon ? '' : undefined}>
                <span className="cbook__side" aria-hidden="true" />
                <span className="cbook__pages" aria-hidden="true" />
                <span className="cbook__cover" ref={(el) => { covers.current[c.id] = el; }} style={open?.id === c.id ? { visibility: 'hidden' } : undefined}>
                  <Image src={c.cover} alt="" width={560} height={791} priority={!c.soon} unoptimized />
                  {c.soon && <i className="cbook__ribbon">{C.soon}</i>}
                </span>
              </span>
              <span className="cmeta">
                <span className="eyebrow">{c.series} {c.issue}</span>
                <b>{c.title}</b>
                <span className="cmeta__text">{c.blurb}</span>
                <span className="cmeta__foot">
                  <span>{C.pagesCount(c.pages)}</span>
                  {c.soon ? <em>{C.soon}</em> : <span className="btn btn--primary btn--sm">{C.read}</span>}
                </span>
              </span>
            </>
          );
          return (
            <li key={c.id} className="comics__item">
              {c.soon
                ? <div className="comics__card comics__card--soon">{body}</div>
                : <button type="button" className="comics__card" onClick={() => { unlockSound(); setOpen(c); }} aria-haspopup="dialog">{body}</button>}
            </li>
          );
        })}
      </ul>
      {open && (
        <ComicReader
          key={open.id}
          comic={open}
          getFrom={() => covers.current[open.id]?.getBoundingClientRect() ?? null}
          onClose={() => setOpen(null)}
        />
      )}
    </>
  );
}
