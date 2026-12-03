'use client';

import Image from 'next/image';
import Link from 'next/link';
import type { CSSProperties } from 'react';
import { Reveal } from '@/components/ui/Reveal';
import { GAME_LEVELS } from '@/data/game';
import { PRODUCT_BY_ID } from '@/data/products';
import { useClientValue } from '@/hooks/useClientValue';
import { readStorage } from '@/lib/storage';

/** Səhnədə üzən məhsullar: [id, sol %, yuxarı %, ölçü px, gecikmə s] */
const FLOATING: readonly [string, number, number, number, number][] = [
  ['apple', 2, 8, 104, 0],
  ['honey', 74, 0, 92, 1.1],
  ['coffee', 82, 56, 112, 0.5],
  ['cheese', 0, 66, 88, 1.7]
];
const SAMPLE = Object.entries(GAME_LEVELS[0].need);

/** Ana səhifədəki oyun dəvəti: nümunə siyahı, üzən məhsullar və mərhələ yolu (oyun /oyun səhifəsindədir) */
export function GameTeaser() {
  // yadda saxlanmış mərhələ (0-dan)
  const reached = useClientValue(() => Math.min(Math.max(0, Number(readStorage('game-level', 0)) || 0), GAME_LEVELS.length - 1), 0);

  return (
    <Reveal as="section" className="section" id="virtual" aria-labelledby="gameTitle">
      <div className="container">
        <div className="quest">
          <div className="quest__floor" aria-hidden="true" />

          <div className="quest__intro">
            <span className="quest__badge">Virtual mağaza oyunu</span>
            <h2 id="gameTitle">Siyahını yığa<br /><em>bilərsiniz?</em></h2>
            <p>Rəflər arasında gəzin, düzgün məhsulları tapın və kassaya çatdırın. Bir səhv – və növbəti mərhələ bağlı qalır.</p>
            <Link className="quest__play" href="/oyun">
              <span className="quest__play-icon" aria-hidden="true">▶</span>
              {reached > 0 ? `Davam et: Mərhələ ${reached + 1}` : 'Oyuna başla'}
            </Link>
          </div>

          <div className="quest__scene" aria-hidden="true">
            {FLOATING.map(([id, x, y, size, delay]) => (
              <span key={id} className="quest__item" style={{ left: `${x}%`, top: `${y}%`, width: size, height: size, '--d': `${delay}s` } as CSSProperties}>
                <Image src={PRODUCT_BY_ID[id].img} alt="" fill sizes="120px" />
              </span>
            ))}
            <div className="quest__note">
              <b>{GAME_LEVELS[0].title}</b>
              <ul>
                {SAMPLE.map(([id], i) => (
                  <li key={id} style={{ '--i': i } as CSSProperties}><i />{PRODUCT_BY_ID[id].name.split(', ')[0]}</li>
                ))}
              </ul>
              <span className="quest__stars">★★★</span>
            </div>
          </div>

          <ol className="quest__path" aria-label="Mərhələlər">
            {GAME_LEVELS.map((level, i) => {
              const state = i < reached ? 'done' : i === reached ? 'current' : 'locked';
              return (
                <li key={level.title} className={`is-${state}`}>
                  <span className="quest__node" aria-hidden="true">{state === 'done' ? '✓' : state === 'current' ? i + 1 : '🔒'}</span>
                  <span><b>{level.title}</b><small>{Object.values(level.need).reduce((a, b) => a + b, 0)} məhsul{state === 'locked' ? ' · kilidli' : ''}</small></span>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </Reveal>
  );
}
