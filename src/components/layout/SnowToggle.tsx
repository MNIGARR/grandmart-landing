'use client';

import { useSyncExternalStore } from 'react';
import { TEXT } from '@/data/text';
import { snowStore } from '@/lib/snow-store';

/** Başlıqdakı kiçik qar dənəciyi: basanda qar kəsilir, yenidən basanda yağır */
export function SnowToggle() {
  const on = useSyncExternalStore(snowStore.subscribe, snowStore.getSnapshot, snowStore.getServerSnapshot);
  const label = on ? TEXT.ui.snowOff : TEXT.ui.snowOn;
  return (
    <button className="icon-btn snow-toggle" type="button" onClick={() => snowStore.set((v) => !v)} aria-pressed={on} aria-label={label} title={label}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {[0, 60, 120, 180, 240, 300].map((a) => <path key={a} d="M12 12V2.5M9.6 4 12 6.4 14.4 4" transform={`rotate(${a} 12 12)`} />)}
        {!on && <path d="M3.5 3.5l17 17" strokeWidth="2.4" />}
      </svg>
    </button>
  );
}
