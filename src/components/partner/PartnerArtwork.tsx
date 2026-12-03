import type { ReactNode } from 'react';
import type { PartnerArt } from '@/data/partners';

const G = '#2fae4e';
const GD = '#1c7c3b';
const O = '#ff9a2e';
const OD = '#d9740f';
const W = '#f4f6f2';
const WOOD = '#d9a15c';
const WOODD = '#a8733a';

/** İzometrik qutu: (x, y) – üst üzün sol küncü */
const Box = ({ x, y, s, top, left, right }: { x: number; y: number; s: number; top: string; left: string; right: string }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M0 12 20 2l20 10-20 10z" fill={top} />
    <path d="M0 12v22l20 10V22z" fill={left} />
    <path d="M40 12v22L20 44V22z" fill={right} />
  </g>
);

const ART: Record<PartnerArt, ReactNode> = {
  sign: (
    <>
      <ellipse cx="70" cy="132" rx="30" ry="5" fill="#000" opacity=".18" />
      <rect x="65" y="76" width="10" height="56" rx="3" fill={OD} />
      <rect x="26" y="8" width="88" height="76" rx="12" fill={OD} />
      <rect x="22" y="4" width="88" height="76" rx="12" fill={O} />
      <rect x="32" y="14" width="68" height="56" rx="7" fill="#ffb866" />
    </>
  ),
  gift: (
    <>
      <ellipse cx="70" cy="132" rx="42" ry="5" fill="#000" opacity=".18" />
      <rect x="30" y="58" width="80" height="70" rx="8" fill={G} />
      <rect x="24" y="44" width="92" height="22" rx="6" fill="#43c463" />
      <rect x="62" y="44" width="16" height="84" fill={O} />
      <path d="M70 44c-8-26-40-24-30-6 6 8 20 6 30 6zm0 0c8-26 40-24 30-6-6 8-20 6-30 6z" fill={OD} />
    </>
  ),
  media: (
    <>
      <path d="M26 56 104 20v92L26 84z" fill={W} />
      <rect x="14" y="54" width="26" height="32" rx="8" fill={O} />
      <ellipse cx="104" cy="66" rx="14" ry="46" fill="#c9d1cc" />
      <ellipse cx="104" cy="66" rx="7" ry="26" fill={G} />
      <path d="M36 86h18l8 36H46z" fill={OD} />
    </>
  ),
  supply: (
    <>
      <ellipse cx="70" cy="134" rx="54" ry="5" fill="#000" opacity=".18" />
      {[[34, 32], [56, 28], [78, 34], [100, 30]].map(([cx, cy]) => <circle key={cx} cx={cx} cy={cy} r="13" fill="#8fce3f" />)}
      {[36, 84].map((y) => (
        <g key={y}>
          <rect x="18" y={y} width="104" height="46" rx="4" fill={WOOD} />
          <path d={`M18 ${y + 15}h104M18 ${y + 31}h104`} stroke={WOODD} strokeWidth="4" />
          <path d={`M26 ${y}v46M114 ${y}v46`} stroke={WOODD} strokeWidth="7" />
        </g>
      ))}
    </>
  ),
  supplier: (
    <>
      <circle cx="70" cy="34" r="22" fill="#f0c19a" />
      <path d="M47 32c0-34 46-34 46 0-10-10-36-10-46 0z" fill="#6b4423" />
      <circle cx="62" cy="36" r="2.5" fill="#33241a" /><circle cx="78" cy="36" r="2.5" fill="#33241a" />
      <path d="M63 45q7 6 14 0" stroke="#33241a" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      <path d="M34 140V82c0-34 72-34 72 0v58z" fill={W} />
      <path d="M48 140V88h44v52z" fill={G} />
      <path d="M52 88 46 62M88 88l6-26" stroke={GD} strokeWidth="7" strokeLinecap="round" />
      <rect x="60" y="100" width="20" height="16" rx="3" fill={GD} />
    </>
  ),
  wholesale: (
    <>
      <ellipse cx="70" cy="134" rx="52" ry="5" fill="#000" opacity=".18" />
      <Box x={14} y={72} s={1.4} top="#e8bd84" left={WOOD} right={WOODD} />
      <Box x={70} y={72} s={1.4} top="#e8bd84" left={WOOD} right={WOODD} />
      <Box x={42} y={36} s={1.4} top="#e8bd84" left={WOOD} right={WOODD} />
      <Box x={90} y={14} s={0.8} top="#e8bd84" left={WOOD} right={WOODD} />
    </>
  ),
  rent: (
    <>
      <ellipse cx="70" cy="134" rx="52" ry="5" fill="#000" opacity=".18" />
      <rect x="22" y="56" width="96" height="76" rx="6" fill={G} />
      <rect x="50" y="10" width="40" height="26" rx="5" fill={O} />
      <path d="M62 36v14M78 36v14" stroke={OD} strokeWidth="5" />
      <rect x="16" y="48" width="108" height="14" rx="4" fill={GD} />
      <path d="M16 62h108v8q-9 12-18 0-9 12-18 0-9 12-18 0-9 12-18 0-9 12-18 0-9 12-18 0z" fill={W} />
      <rect x="36" y="88" width="28" height="44" rx="3" fill={GD} />
      <rect x="76" y="88" width="30" height="24" rx="3" fill="#bfe9cb" />
    </>
  )
};

export function PartnerArtwork({ art }: { art: PartnerArt }) {
  return (
    <svg className="partner-card__art" viewBox="0 0 140 140" aria-hidden="true">
      {ART[art]}
    </svg>
  );
}
