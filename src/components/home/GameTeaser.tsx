'use client';

import Image from 'next/image';
import Link from 'next/link';
import type { CSSProperties } from 'react';
import { Reveal } from '@/components/ui/Reveal';

/** Səhnədə arabaya uçan məhsullar (qablaşdırma şəkilləri) və səbət qeydindəki adları */
const SAMPLE = [
  { name: 'Ariel Color, 3 kq', img: '/teaser/ariel-cut.webp' },
  { name: 'Final mətbəx yağı, 1 kq', img: '/teaser/final-cut.webp' },
  { name: 'Kamar salami pizza, 250 q', img: '/teaser/kamar-cut.webp' }
] as const;
/** Məhsulların səhnədəki yeri (mərkəz, %): qeydin sırası ilə */
const SPOTS: readonly [number, number][] = [[24, 14], [7, 46], [21, 77]];
/** Parıltıların yeri (%) */
const SPARKS: readonly [number, number][] = [[26, 6], [72, 80], [97, 40], [3, 42], [66, 3], [30, 86]];

/** Oyundakı alış-verişin addımları (real marketdəki kimi) */
const STEPS = [
  { title: 'Rəfdən seçin', text: 'istədiyiniz məhsulu' },
  { title: 'Kisəyə yığın', text: 'meyvə-tərəvəzi' },
  { title: 'Tərəzidə çəkdirin', text: 'işçi etiket yapışdırır' },
  { title: 'Kassada ödəyin', text: 'barkod oxunur' }
] as const;

/** Ana səhifədəki oyun dəvəti: məhsullar növbə ilə arabaya uçur; altda alış-verişin addımları (oyun /oyun səhifəsindədir) */
export function GameTeaser() {

  return (
    <Reveal as="section" className="section" id="virtual" aria-labelledby="gameTitle">
      <div className="container">
        <div className="quest">
          <div className="quest__floor" aria-hidden="true" />

          <div className="quest__intro">
            <span className="quest__badge">Virtual alış-veriş oyunu</span>
            <h2 id="gameTitle">Megastore-da<br /><em>virtual alış-veriş</em></h2>
            <p>Rəflər arasında gəzin, istədiyinizi arabaya atın. Meyvə-tərəvəzi kisəyə yığıb tərəzidə çəkdirin, barkodlu etiketlə kassada ödəyin – eynilə real marketdəki kimi.</p>
            <Link className="quest__play" href="/oyun">
              <span className="quest__play-icon" aria-hidden="true">▶</span>
              Mağazaya gir
            </Link>
          </div>

          <div className="quest__scene" aria-hidden="true">
            <span className="quest__rays" />
            {SPARKS.map(([x, y], i) => <span key={i} className="quest__spark" style={{ left: `${x}%`, top: `${y}%`, '--i': i } as CSSProperties} />)}
            <div className="quest__note">
              <b>Səbət</b>
              <ul>
                {SAMPLE.map((p, i) => (
                  <li key={p.name} style={{ '--i': i } as CSSProperties}><i />{p.name}</li>
                ))}
              </ul>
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

          <ol className="quest__path" aria-label="Alış-verişin addımları">
            {STEPS.map((step, i) => (
              <li key={step.title}>
                <span className="quest__node" aria-hidden="true">{i + 1}</span>
                <span><b>{step.title}</b><small>{step.text}</small></span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </Reveal>
  );
}
