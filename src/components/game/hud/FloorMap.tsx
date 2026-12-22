import { useEffect, useState } from 'react';
import { SHELF_FACES, CHECKOUT, type ShelfFace } from '@/data/game';
import { INNER, STORAGE, SERVICE, CART_BAY, DOOR, DOOR_MID, LANES, SCALES, ROLLS, shelfRect } from '../gfx/layout';
import { STOPS, type Stop } from '../navigation';
import type { Pose } from '../scene';
import { name } from './util';

/** Short map labels for each shelf section. */
const SECTION: Record<string, string> = {
  dairy: 'Süd',
  meat: 'Ət və balıq',
  frozen: 'Dondurulmuş',
  bread: 'Çörək',
  produce: 'Meyvə-tərəvəz',
  dry: 'Bakaleya',
  pasta: 'Konserv, makaron',
  tea: 'Çay, qəhvə',
  drinks: 'İçkilər',
  promo: 'Aksiya',
  home: 'Məişət',
  care: 'Gigiyena',
  pets: 'Heyvan yemi',
  oven: 'Təndir',
};

/** Where a product sits along its shelf face (the face's ids run along its length). */
function spotOf(id: string) {
  const face = SHELF_FACES.find((f) => f.ids.includes(id));
  if (!face) return null;
  const t = (face.ids.indexOf(id) + 0.5) / face.ids.length - 0.5;
  const alongX = face.facing.endsWith('z');
  return { x: face.x + (alongX ? t * face.length : 0), z: face.z + (alongX ? 0 : t * face.length) };
}

const sections = (() => {
  const boxes = new Map<string, { x0: number; x1: number; z0: number; z1: number }>();
  SHELF_FACES.forEach((f: ShelfFace) => {
    const r = shelfRect(f),
      b = boxes.get(f.section);
    if (!b) boxes.set(f.section, { ...r });
    else Object.assign(b, { x0: Math.min(b.x0, r.x0), x1: Math.max(b.x1, r.x1), z0: Math.min(b.z0, r.z0), z1: Math.max(b.z1, r.z1) });
  });
  return [...boxes].map(([key, b]) => ({ key, x: (b.x0 + b.x1) / 2, z: (b.z0 + b.z1) / 2 }));
})();

const box = (r: { x0: number; x1: number; z0: number; z1: number }) => ({ x: r.x0, y: r.z0, width: r.x1 - r.x0, height: r.z1 - r.z0 });

interface Props {
  /** Polled while the map is open: the player can keep walking behind it. */
  pose: () => Pose | undefined;
  stops: Record<Stop, string>;
  goals: { id: string; done: boolean }[];
  go: (where: Stop | string) => void;
  /** Small round preview centred on the player; the whole thing is one button outside. */
  round?: boolean;
}

/** Top-down plan of the hall: shelves by section, service points, the player and the list's goods. */
export function FloorMap({ pose: readPose, stops, goals, go, round = false }: Props) {
  const [pose, setPose] = useState(readPose);
  useEffect(() => {
    const id = window.setInterval(() => {
      const next = readPose();
      setPose((last) =>
        next && last && Math.abs(next.x - last.x) + Math.abs(next.z - last.z) + Math.abs(next.yaw - last.yaw) < 0.02 ? last : next,
      );
    }, 120);
    return () => clearInterval(id);
  }, [readPose]);
  const [x0, z0] = [INNER.x0 - 0.6, INNER.z0 - 0.6];
  const R = 11,
    cx = pose ? Math.min(INNER.x1 - R + 2, Math.max(INNER.x0 + R - 2, pose.x)) : 0,
    cz = pose ? Math.min(INNER.z1 - R + 3, Math.max(INNER.z0 + R - 2, pose.z)) : 0;
  return (
    <svg
      className={round ? 'mk-map mk-map-round' : 'mk-map'}
      viewBox={
        round
          ? `${cx - R} ${cz - R} ${2 * R} ${2 * R}`
          : `${x0} ${z0} ${INNER.x1 - INNER.x0 + 1.2} ${INNER.z1 - INNER.z0 + 2.6}`
      }
      role="img"
      aria-label="Zalın xəritəsi"
    >
      <rect {...box(INNER)} className="mk-map-floor" rx={0.4} />
      <line x1={DOOR.x0} x2={DOOR.x1} y1={INNER.z1} y2={INNER.z1} className="mk-map-door" />
      <text x={DOOR_MID} y={INNER.z1 + 1.35} className="mk-map-note">
        Giriş · Çıxış
      </text>
      <rect {...box(STORAGE)} className="mk-map-block" />
      <text x={(STORAGE.x0 + STORAGE.x1) / 2} y={(STORAGE.z0 + STORAGE.z1) / 2} className="mk-map-note">
        Anbar
      </text>
      <rect {...box(SERVICE)} className="mk-map-block" />
      <rect {...box(CART_BAY)} className="mk-map-block" />
      {LANES.map((x, i) => (
        <rect
          key={x}
          {...box({ x0: x - 0.55, x1: x + 0.55, z0: CHECKOUT.z - CHECKOUT.length / 2, z1: CHECKOUT.z + CHECKOUT.length / 2 })}
          className={i === 2 ? 'mk-map-block is-closed' : 'mk-map-till'}
        />
      ))}
      {SCALES.map((x) => (
        <rect key={x} x={x - 0.45} y={12.5} width={0.9} height={0.8} className="mk-map-till" />
      ))}
      {ROLLS.map((z) => (
        <rect key={z} x={-11.24} y={z - 0.17} width={0.27} height={0.34} className="mk-map-till" />
      ))}
      {SHELF_FACES.map((f, i) => (
        <rect key={i} {...box(shelfRect(f))} fill={f.color} className="mk-map-shelf" onClick={() => go(f.ids[0])}>
          <title>{f.sign}</title>
        </rect>
      ))}
      {sections.map((s) => (
        <text key={s.key} x={s.x} y={s.z} className="mk-map-label">
          {SECTION[s.key] ?? s.key}
        </text>
      ))}
      {(Object.keys(stops) as Stop[])
        .filter((s) => s !== 'k3')
        .map((s) => (
          <g key={s} className="mk-map-stop" transform={`translate(${STOPS[s].x} ${STOPS[s].z})`} onClick={() => go(s)}>
            <title>{stops[s]}</title>
            <circle r={0.55} />
            <text y={-0.85}>{stops[s].split(' · ')[0]}</text>
          </g>
        ))}
      {goals.map((g, i) => {
        const p = spotOf(g.id);
        if (!p) return null;
        return (
          <g
            key={g.id}
            className={'mk-map-goal' + (g.done ? ' is-done' : '')}
            transform={`translate(${p.x} ${p.z})`}
            onClick={() => go(g.id)}
          >
            <title>{name(g.id)}</title>
            <circle r={0.75} />
            <text y={0.32}>{g.done ? '✓' : i + 1}</text>
          </g>
        );
      })}
      {pose && (
        <g
          className="mk-map-me"
          transform={`translate(${Math.min(INNER.x1, Math.max(INNER.x0, pose.x))} ${Math.min(INNER.z1 + 1, Math.max(INNER.z0, pose.z))}) rotate(${(-pose.yaw * 180) / Math.PI})`}
        >
          <title>Siz buradasınız</title>
          <circle r={1.1} />
          <path d="M0 -0.95 L0.62 0.6 L0 0.25 L-0.62 0.6 Z" />
        </g>
      )}
    </svg>
  );
}
