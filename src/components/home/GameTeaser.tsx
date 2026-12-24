'use client';

import Image from 'next/image';
import type { CSSProperties } from 'react';
import { Reveal } from '@/components/ui/Reveal';

/** Səhnədə arabaya uçan məhsullar (qablaşdırma şəkilləri) və siyahıdakı adları */
const SAMPLE = [
  { name: 'Ariel Color, 3 kq', img: '/teaser/ariel-cut.webp' },
  { name: 'Final mətbəx yağı, 1 kq', img: '/teaser/final-cut.webp' },
  { name: 'Kamar salami pizza, 250 q', img: '/teaser/kamar-cut.webp' }
] as const;
/** Siyahıdakı məhsulların səhnədəki yeri (mərkəz, %): siyahının sırası ilə */
const SPOTS: readonly [number, number][] = [[24, 14], [7, 46], [21, 77]];
/** Parıltıların yeri (%) */
const SPARKS: readonly [number, number][] = [[26, 6], [72, 80], [97, 40], [3, 42], [66, 3], [30, 86]];

/** Ana səhifədəki oyun dəvəti: məhsullar növbə ilə arabaya uçur, siyahı işarələnir (oyun /oyun ünvanındadır) */
export function GameTeaser() {
  return (
    <Reveal as="section" className="section" id="virtual" aria-labelledby="gameTitle">
      <div className="container">
        <div className="quest">
          <div className="quest__floor" aria-hidden="true" />

          <div className="quest__intro">
            <span className="quest__badge">Virtual alış-veriş oyunu</span>
            <h2 id="gameTitle">Alış-veriş siyahınızı<br /><em>tamamlaya bilərsiniz?</em></h2>
            <p>Evdə oyanın, geyiminizi seçin və telefonda alış-veriş siyahısına baxın. Açarları götürüb maşınla Megastore-a gedin və siyahıdakı məhsulları tapın.</p>
            {/* oyun ayrıca statik səhifədir (public/oyun), ona görə Link yox, adi keçid */}
            <a className="quest__play" href="/oyun">
              <span className="quest__play-icon" aria-hidden="true">▶</span>
              Oyuna başla
            </a>
          </div>

          <div className="quest__scene" aria-hidden="true">
            <span className="quest__rays" />
            {SPARKS.map(([x, y], i) => <span key={i} className="quest__spark" style={{ left: `${x}%`, top: `${y}%`, '--i': i } as CSSProperties} />)}
            <div className="quest__note">
              <b>Alış-veriş siyahısı</b>
              <ul>
                {SAMPLE.map((p, i) => (
                  <li key={p.name} style={{ '--i': i } as CSSProperties}><i />{p.name}</li>
                ))}
              </ul>
              <span className="quest__stars">{[0, 1, 2].map((i) => <span key={i} style={{ '--i': i } as CSSProperties}>★</span>)}</span>
            </div>
            <svg className="quest__cart" viewBox="0 0 64 56" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 5h9l7 31h31l8-23H15" />
              <path d="M27 13l2 23M42 13l-1 23M17 24h37" strokeWidth="2.5" />
              <circle cx="24" cy="48" r="4.5" />
              <circle cx="46" cy="48" r="4.5" />
            </svg>
            {SAMPLE.map((p, i) => (
              <span key={p.name} className="quest__item" style={{ '--x': `${SPOTS[i][0]}%`, '--y': `${SPOTS[i][1]}%`, '--i': i } as CSSProperties}>
                <Image src={p.img} alt="" fill sizes="120px" draggable={false} />
              </span>
            ))}
          </div>
        </div>
      </div>
    </Reveal>
  );
}
