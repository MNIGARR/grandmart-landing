import { useEffect, useState } from 'react';
import Image from 'next/image';
import { catalogue, lookup } from './guide';
import { azn, large, loose, plu } from './shopping';
import { BRAND } from '@/data/brand';

type Props = {
  close: () => void;
  go: (where: string, after?: string) => void;
  suggest?: string;
  canBag: boolean;
  readout: (id: string | null) => void;
};

export function GuideScreen({ close, go, suggest, canBag, readout }: Props) {
  const [query, setQuery] = useState('');
  const [offers, setOffers] = useState(false);
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState('');
  const results = lookup(query, offers);
  const first = page * 4;
  const pick = catalogue.find((p) => p.id === selected);
  const preferred = !offers && !query ? catalogue.find((p) => p.id === suggest) : null;
  if (preferred) results.unshift(...results.splice(results.indexOf(preferred), 1));
  const rows = results.slice(first, first + 4);
  const lcd = pick?.id ?? (query || offers ? rows[0]?.id : null) ?? null;
  useEffect(() => {
    readout(lcd);
  }, [readout, lcd]);
  return (
    <div className="mk-guide">
      <header>
        <div>
          <small>● &nbsp; MƏLUMAT MƏRKƏZİ</small>
          <h2>MegaDost</h2>
        </div>
        <button type="button" onClick={close} aria-label="Məlumat ekranını bağla">
          ✕
        </button>
      </header>
      {pick ? (
        <div className="mk-guide-detail">
          <button onClick={() => setSelected('')}>← Nəticələrə qayıt</button>
          <Image unoptimized width={116} height={116} src={pick.product.img} alt="" />
          <small>{pick.section}</small>
          <h3>{pick.product.name}</h3>
          <strong>{pick.amount}</strong>
          {!loose(pick.id) && <p>{pick.product.size}</p>}
          {loose(pick.id) && (
            <p>
              {large(pick.id)
                ? 'Məhsulu birbaşa tərəziyə qoyun.'
                : 'Eyni növ məhsulları bir torbaya yığın. T1-də işçiyə verin və ya T2-də özünüz çəkin.'}{' '}
              Tərəzi kodu <b>{plu(pick.id)}</b>.
            </p>
          )}
          <button className="mk-cta" onClick={() => go(pick.id)}>
            Rəfə apar →
          </button>
          {loose(pick.id) && !large(pick.id) && canBag && (
            <button onClick={() => go('roll', pick.id)}>Əvvəl torba götür</button>
          )}
        </div>
      ) : (
        <>
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(0);
            }}
            aria-label="Məhsul və ya şöbə axtar"
            placeholder="Məhsul və ya şöbə axtar"
          />
          <div className="mk-switch">
            <button
              aria-pressed={!offers}
              onClick={() => {
                setOffers(false);
                setPage(0);
              }}
            >
              Bütün məhsullar
            </button>
            <button
              aria-pressed={offers}
              onClick={() => {
                setOffers(true);
                setPage(0);
              }}
            >
              Endirimlər
            </button>
          </div>
          <div className="mk-guide-hits">
            {!rows.length && <p>Uyğun məhsul tapılmadı. Məhsulun adını qısaldın və ya başqa şöbə yazın.</p>}
            {rows.map((p) => (
              <button key={p.id} onClick={() => setSelected(p.id)}>
                <Image unoptimized width={42} height={42} src={p.product.img} alt="" />
                <span>
                  {p.product.name}
                  <small>{p.section}</small>
                </span>
                <b>
                  {p.discount && <del>{azn(Math.round(p.product.old! * 100))}</del>}
                  {p.amount}
                </b>
              </button>
            ))}
          </div>
          {results.length > 4 && (
            <nav aria-label="Axtarış nəticələri">
              <button aria-label="Əvvəlki məhsullar" disabled={page === 0} onClick={() => setPage(page - 1)}>
                ←
              </button>
              <span>
                {page + 1} / {Math.ceil(results.length / 4)}
              </span>
              <button
                aria-label="Növbəti məhsullar"
                disabled={first + 4 >= results.length}
                onClick={() => setPage(page + 1)}
              >
                →
              </button>
            </nav>
          )}
          <div className="mk-grid">
            <button onClick={() => go('t2')}>Tərəziyə get</button>
            <button onClick={() => go('k1')}>Kassa 1-ə get</button>
          </div>
          <small>İş saatları · {BRAND.hours[0]}</small>
        </>
      )}
    </div>
  );
}
