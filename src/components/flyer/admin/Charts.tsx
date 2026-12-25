'use client';

import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { num } from '@/lib/flyer/format';

const GRID = '#eaecf0';
const AXIS = '#98a2b3';

/** Qrafik konteynerin eninə uyğunlaşır */
function useWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(Math.floor(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return { ref, width };
}

/** Ox üçün yuvarlaq addım (4 bölgü) */
function niceStep(max: number) {
  const raw = Math.max(max, 4) / 4;
  const p = 10 ** Math.floor(Math.log10(raw));
  return ([1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find((k) => k * p >= raw && Number.isInteger(k * p)) ?? 10) * p;
}

interface Tip { x: number; title: string; rows: { label: string; value: number; color?: string }[] }

function Tooltip({ tip, width }: { tip: Tip; width: number }) {
  const right = tip.x > width - 170;
  return (
    <div className="ra-tip" style={right ? { right: width - tip.x + 12 } : { left: tip.x + 12 }}>
      <b>{tip.title}</b>
      {tip.rows.map((r) => <div key={r.label}>{r.color && <i style={{ background: r.color }} />}<span>{r.label}</span><strong className="rf-tab">{num(r.value)}</strong></div>)}
    </div>
  );
}

export interface Series { id: string; name: string; color: string }

export function LineChart({ data, series, height = 260 }: { data: { label: string; values: Record<string, number> }[]; series: Series[]; height?: number }) {
  const { ref, width } = useWidth();
  const [hover, setHover] = useState<number | null>(null);
  const L = 38, R = 8, T = 8, B = 26;
  const step = niceStep(Math.max(0, ...data.flatMap((d) => series.map((s) => d.values[s.id] ?? 0))));
  const w = Math.max(0, width - L - R);
  const h = height - T - B;
  const x = (i: number) => L + (data.length > 1 ? (i / (data.length - 1)) * w : w / 2);
  const y = (v: number) => T + h - (v / (step * 4)) * h;
  const every = Math.max(1, Math.ceil(data.length / Math.max(1, Math.floor(w / 56))));
  const move = (e: PointerEvent<SVGSVGElement>) => {
    const px = e.clientX - e.currentTarget.getBoundingClientRect().left - L;
    setHover(data.length ? Math.max(0, Math.min(data.length - 1, Math.round((px / Math.max(1, w)) * (data.length - 1)))) : null);
  };
  const at = hover !== null ? data[hover] : undefined;
  return (
    <div ref={ref} className="ra-chart" style={{ height }}>
      {width > 0 && (
        <svg width={width} height={height} onPointerMove={move} onPointerDown={move} onPointerLeave={() => setHover(null)} role="img" aria-label="Günlük skanlar qrafiki">
          {[0, 1, 2, 3, 4].map((i) => (
            <g key={i}>
              <line x1={L} x2={width - R} y1={y(i * step)} y2={y(i * step)} stroke={GRID} />
              <text x={L - 8} y={y(i * step) + 4} textAnchor="end" fontSize="11" fill={AXIS}>{num(i * step)}</text>
            </g>
          ))}
          {data.map((d, i) => i % every === 0 && <text key={i} x={x(i)} y={height - 8} textAnchor={i === 0 ? 'start' : 'middle'} fontSize="11" fill={AXIS}>{d.label}</text>)}
          {at && <line x1={x(hover!)} x2={x(hover!)} y1={T} y2={T + h} stroke="#d0d5dd" />}
          {series.map((s) => <polyline key={s.id} points={data.map((d, i) => `${x(i)},${y(d.values[s.id] ?? 0)}`).join(' ')} fill="none" stroke={s.color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />)}
          {(at || data.length === 1) && series.map((s) => <circle key={s.id} cx={x(hover ?? 0)} cy={y((at ?? data[0]).values[s.id] ?? 0)} r="5" fill={s.color} stroke="#fff" strokeWidth="2" />)}
        </svg>
      )}
      {at && <Tooltip width={width} tip={{ x: x(hover!), title: at.label, rows: series.map((s) => ({ label: s.name, value: at.values[s.id] ?? 0, color: s.color })) }} />}
    </div>
  );
}

export function HourChart({ data, color, height = 220 }: { data: { h: number; n: number }[]; color: string; height?: number }) {
  const { ref, width } = useWidth();
  const [hover, setHover] = useState<number | null>(null);
  const L = 36, T = 8, B = 26;
  const step = niceStep(Math.max(0, ...data.map((d) => d.n)));
  const w = Math.max(0, width - L);
  const h = height - T - B;
  const slot = w / data.length;
  const at = hover !== null ? data[hover] : undefined;
  return (
    <div ref={ref} className="ra-chart" style={{ height }}>
      {width > 0 && (
        <svg width={width} height={height} onPointerLeave={() => setHover(null)} role="img" aria-label="Saatlar üzrə skanlar">
          {[0, 1, 2, 3, 4].map((i) => (
            <g key={i}>
              <line x1={L} x2={width} y1={T + h - (i / 4) * h} y2={T + h - (i / 4) * h} stroke={GRID} />
              <text x={L - 8} y={T + h - (i / 4) * h + 4} textAnchor="end" fontSize="11" fill={AXIS}>{num(i * step)}</text>
            </g>
          ))}
          {data.map((d, i) => {
            const bh = (d.n / (step * 4)) * h;
            const bw = Math.max(2, slot - 4);
            const bx = L + i * slot + (slot - bw) / 2;
            const r = Math.min(4, bh, bw / 2);
            return (
              <g key={d.h} onPointerEnter={() => setHover(i)} onPointerDown={() => setHover(i)}>
                <rect x={L + i * slot} y={T} width={slot} height={h} fill={hover === i ? '#f2f4f7' : 'transparent'} />
                {bh > 0 && <path d={`M${bx},${T + h}v${-(bh - r)}q0,${-r} ${r},${-r}h${bw - 2 * r}q${r},0 ${r},${r}v${bh - r}z`} fill={color} />}
                {i % 2 === 0 && <text x={L + (i + 0.5) * slot} y={height - 8} textAnchor="middle" fontSize="11" fill={AXIS}>{d.h}</text>}
              </g>
            );
          })}
        </svg>
      )}
      {at && <Tooltip width={width} tip={{ x: L + (hover! + 0.5) * slot, title: `${at.h}:00–${at.h}:59`, rows: [{ label: 'Skan', value: at.n }] }} />}
    </div>
  );
}
