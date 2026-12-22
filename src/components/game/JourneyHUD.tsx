'use client';

import Link from 'next/link';
import { useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import { canPhone, outfits, roadX, routeLength, type Control, type Journey, type Phase } from './journey';
import { Glyph } from './hud/Glyph';
import { name } from './hud/util';
import { FREE, goals, titleFor, TRIAL } from './shopping';

const prompts: Partial<Record<Phase, [string, string, string]>> = {
  sleep: ['Sabahın xeyir!', 'Oyan', 'sun'],
  room: ['Geyimini seç', 'Dolabı aç', 'shirt'],
  wardrobe: ['Geyim dolabı', 'Geyin', 'check'],
  dressed: ['Yola hazırlaş', 'Açarları götür', 'key'],
  keys: ['Açarlar səndədir', 'Evdən çıx', 'exit'],
  street: ['Maşının hazırdır', 'Maşına min', 'car'],
  car: ['Hara gedirik?', 'Naviqatoru aç', 'pin'],
  navigator: ['Ünvanı seç', 'Megastore', 'pin'],
  route: ['Megastore', 'Marşrutu başlat', 'up'],
  arrived: ['Megastore-a çatdın', 'Maşından düş', 'exit'],
  entrance: ['Megastore', 'Marketə gir', 'cart'],
};
const keys: Record<string, Control> = {
  KeyW: 'gas', ArrowUp: 'gas', KeyS: 'brake', ArrowDown: 'brake',
  KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
};
const route = Array.from({ length: 71 }, (_, i) => {
  const m = i * routeLength / 70;
  return (68 + roadX(m) * 3) + ',' + (104 - 88 * m / routeLength);
}).join(' ');

function MapView({ remaining }: { remaining: number }) {
  const m = routeLength - remaining;
  return <svg className="trip-map" viewBox="0 0 180 120" aria-label="Evdən Megastore-a marşrut" role="img">
    <rect width="180" height="120" fill="#244944" />
    <path d="M0 18H180M0 57H180M0 104H180M26 0V120M145 0V120M110 0L122 39L180 80M0 99L85 0" fill="none" stroke="#39645d" strokeWidth="5" />
    <polyline points={route} fill="none" stroke="#ffd557" strokeWidth="5" strokeLinecap="round" />
    <circle cx="68" cy="16" r="6" fill="#f34b38" stroke="white" strokeWidth="2"/>
    <g transform={`translate(${68 + roadX(m) * 3} ${104 - 88 * m / routeLength})`}>
      <circle r="9" fill="white" />
      <path d="M0 -6 L5 5 L0 3 L-5 5Z" fill="#14896a"/>
    </g>
  </svg>;
}

interface Props {
  trip: Journey;
  level: number;
  resume?: () => void;
  start: (level: number) => void;
  rotate: ReactNode;
  enableSound: () => void;
}

export function JourneyHUD({ trip, level, resume, start, rotate, enableSound }: Props) {
  const { phase, overlay, outfit, remaining, kmh } = useSyncExternalStore(trip.subscribe, trip.snapshot, trip.snapshot);
  const [mode, setMode] = useState(level);
  const prompt = prompts[phase];
  const driving = phase === 'driving';
  const gps = phase === 'navigator' || phase === 'route';
  const clock = phase === 'sleep' ? '08:00' : remaining === 0 ? '08:15' : phase === 'room' ? '08:01' : '08:10';
  const modeName = (n: number) => n === TRIAL ? 'Məşq' : titleFor(n);
  useEffect(() => {
    if (phase === 'inside') start(mode);
  }, [phase, mode, start]);
  useEffect(() => {
    const clear = () => trip.controls.clear();
    const hide = () => {
      if (document.hidden && driving) trip.overlay('menu');
    };
    const down = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      if (e.code === 'Escape' && !e.repeat) trip.overlay(overlay ? null : 'menu');
      if (e.code === 'KeyP' && overlay === 'phone' && !e.repeat) trip.overlay(null);
      if (overlay) return;
      if (driving && keys[e.code]) {
        e.preventDefault();
        trip.controls.add(keys[e.code]);
      } else if (!e.repeat) {
        if (e.code === 'KeyE') { enableSound(); trip.act(); }
        if (e.code === 'KeyP') trip.overlay('phone');
        if (phase === 'wardrobe' && /^Digit[123]$/.test(e.code)) trip.choose(Number(e.key) - 1);
      }
    };
    const up = (e: KeyboardEvent) => trip.controls.delete(keys[e.code]);
    window.addEventListener('blur', clear);
    document.addEventListener('visibilitychange', hide);
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('blur', clear);
      document.removeEventListener('visibilitychange', hide);
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, [trip, overlay, driving, phase, enableSound]);

  function pedal(control: Control, label: string) {
    return <button className={'mk-glass trip-' + control} aria-label={label}
      onPointerDown={(e) => {
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        trip.controls.add(control);
      }}
      onContextMenu={(e) => e.preventDefault()}
      onLostPointerCapture={() => trip.controls.delete(control)}
      onPointerUp={() => trip.controls.delete(control)}
      onPointerCancel={() => trip.controls.delete(control)}
    >{control === 'left' || control === 'right' ? <Glyph name={control}/> : label}</button>;
  }

  return <div className={'trip trip-' + phase}>
    {!overlay && <>
      <div className="trip-top">
        {driving ? <div className="trip-gps mk-glass">
          <MapView remaining={remaining} />
          <div><strong>Megastore</strong><small>{remaining} m</small></div>
        </div> : <button className="mk-glass trip-mode" onClick={() => trip.overlay('menu')}>
          <Glyph name="list" /><span><small>Oyun rejimi</small>{modeName(mode)}</span>
        </button>}
        <div className="trip-tools">
          {canPhone(phase) && <button className="mk-glass" aria-label="Telefona bax" onClick={() => trip.overlay('phone')}>
            <Glyph name="phone" /><span>Telefon</span>
          </button>}
          {rotate}
          <button className="mk-glass" aria-label="Fasilə" onClick={() => trip.overlay('menu')}><Glyph name="pause" /></button>
        </div>
      </div>
      {prompt && <section className={'trip-prompt' + (gps || phase === 'wardrobe' ? ' trip-panel mk-glass' : '')}>
        <small>{gps ? 'NAVİQATOR' : clock + '  ·  ' + (remaining === 0 ? 'MEGASTORE' : ['street','car'].includes(phase) ? 'BAKI' : 'EV')}</small>
        <h1>{prompt[0]}</h1>
        {phase === 'wardrobe' && <div className="trip-outfits">
          {outfits.map((o, i) => <button key={o.name} aria-pressed={outfit === i} onClick={() => trip.choose(i)}>
            <span style={{ color: o.shirt }}><Glyph name="shirt" /></span>{o.name}
            {outfit === i && <Glyph name="check" />}
          </button>)}
        </div>}
        {gps && <><MapView remaining={remaining} /><p>Ev → Megastore · {remaining} m</p></>}
        <div className="trip-buttons">
          <button className="mk-cta" onClick={() => { enableSound(); trip.act(); }}>
            <Glyph name={prompt[2]} />{prompt[1]}<kbd>E</kbd>
          </button>
          {phase === 'sleep' && resume && <button className="mk-glass" onClick={resume}>Alışa davam et</button>}
        </div>
      </section>}
      {driving && <div className="trip-controls">
        <div>{pedal('left', 'Sola')}{pedal('right', 'Sağa')}</div>
        <div className="mk-glass trip-speed">
          <strong>{kmh} <small>km/saat</small></strong>
          <span>W A S D · Ox düymələri</span>
          {!kmh && <b>Qazı basılı saxla</b>}
        </div>
        <div>{pedal('brake', 'Əyləc')}{pedal('gas', 'Qaz')}</div>
      </div>}
    </>}
    {overlay && <div className={'mk-back trip-' + overlay}>
      <section role="dialog" aria-modal="true" aria-label={overlay === 'phone' ? 'Telefon' : 'Oyun menyusu'} className="mk-panel">
        {overlay === 'phone' ? <>
          <small>{clock} · Qeydlər</small>
          <h2>Alış-veriş siyahısı</h2>
          <p>{titleFor(mode)} · Megastore</p>
          {mode === FREE && <p>Siyahı boşdur. İstədiyin məhsulları seçə bilərsən.</p>}
          {goals(mode).map((g) => <div className="trip-item" key={g.id}>
            <span>{name(g.id)}</span><b>{g.range ? g.range.join('–') + ' q' : g.n + ' ədəd'}</b>
          </div>)}
          <button className="mk-cta" onClick={() => trip.overlay(null)}>Telefonu bağla</button>
        </> : <>
          <h2>Oyun rejimi</h2>
          {[level, TRIAL, FREE].map((n) => <button key={n} aria-pressed={n === mode}
            className={mode === n ? 'selected' : ''} onClick={() => setMode(n)}>
            {n === mode && <Glyph name="check"/>}{n >= 0 && 'Mərhələ ' + (n + 1) + ' · '}{modeName(n)}
          </button>)}
          <p>{mode === TRIAL ? 'Araba götür, 550–700 q xiyar seç, tərəzidə çək və kassada ödə.' :
            mode === FREE ? 'Mağazanı sərbəst gəz və istədiklərini al.' : 'Telefonda siyahıya bax və Megastore-da alış-verişi tamamla.'}</p>
          <button className="mk-cta" onClick={() => trip.overlay(null)}>Oyuna qayıt</button>
          {resume && <button onClick={resume}>Saxlanmış alışa davam et</button>}
          <Link href="/" replace>Çıxış</Link>
        </>}
      </section>
    </div>}
  </div>;
}
