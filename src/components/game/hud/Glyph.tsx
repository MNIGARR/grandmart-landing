/** HUD üçün xətt ikonları (emoji əvəzinə, asılılıqsız) */
const PATHS: Record<string, string> = {
  phone: '<rect x="5.5" y="2" width="13" height="20" rx="3"/><path d="M10 18.5h4"/>',
  shirt: '<path d="M8 3a4 4 0 0 0 8 0l6 3-2 6-3-1v10H7V11l-3 1-2-6 6-3Z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5"/>',
  pin: '<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
  key: '<circle cx="16" cy="8" r="5.5"/><path d="m12 12-9 9m3-3 2 2m1-5 2 2"/>',
  car: '<path d="m4 10 2-6h12l2 6M3 11l1-1h16l1 1v7H3zM5 18v2m14-2v2M6 14h2m8 0h2"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  rotate: '<rect x="7.5" y="4.5" width="9" height="15" rx="1.8" transform="rotate(-38 12 12)"/><path d="M14 2a10 10 0 0 1 8 8m0 0V5.8M22 10l-4-1M10 22a10 10 0 0 1-8-8m0 0v4.2M2 14l4 1"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  exit: '<path d="M10 4H5v16h5M15 8l4 4-4 4M19 12H9"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  cart: '<path d="M3 4h2.5l2 11h10l2-8H7"/><circle cx="9.5" cy="19" r="1.4"/><circle cx="17" cy="19" r="1.4"/>',
  alert: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.2M12 16.3v.1"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.2M12 7.8v.1"/>',
  play: '<path d="M8 5.5v13l10-6.5z"/>',
  pause: '<path d="M8.5 5v14M15.5 5v14"/>',
  retry: '<path d="M4 12a8 8 0 1 0 2.6-5.9M4 4v4h4"/>',
  mouse: '<rect x="6.5" y="3" width="11" height="18" rx="5.5"/><path d="M12 7v4"/>',
  list: '<path d="M10 6h10M10 12h10M10 18h10"/><path d="m3.5 6 1.2 1.2L6.8 5M3.5 12l1.2 1.2L6.8 11M3.5 18l1.2 1.2 2.1-2.2"/>',
  bag: '<path d="M5 8h14l-1 12H6zM9 8V6.5a3 3 0 0 1 6 0V8"/>',
  home: '<path d="M4 11 12 4l8 7M6 9.5V20h12V9.5"/>',
  swap: '<path d="M4 8h14l-3-3M20 16H6l3 3"/>',
  up: '<path d="M12 19V5M6 11l6-6 6 6"/>',
  down: '<path d="M12 5v14M6 13l6 6 6-6"/>',
  left: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  right: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  turnLeft: '<path d="M9 5 5 9l4 4"/><path d="M5 9h8a6 6 0 0 1 6 6v3"/>',
  turnRight: '<path d="m15 5 4 4-4 4"/><path d="M19 9h-8a6 6 0 0 0-6 6v3"/>',
  hand: '<path d="M9 11V5.5a1.5 1.5 0 0 1 3 0V11m0-1.5a1.5 1.5 0 0 1 3 0V11m0-.5a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6h-1a5 5 0 0 1-4-2l-3-4.5a1.5 1.5 0 0 1 2.4-1.8L9 15"/>'
};

export function Glyph({ name, className = 'gl' }: { name: string; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: PATHS[name] ?? '' }} />
  );
}

/** Dolu ulduz (mərhələ qiyməti) */
export function Star({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="m12 2.8 2.8 5.8 6.4.9-4.6 4.5 1.1 6.3L12 17.3l-5.7 3 1.1-6.3-4.6-4.5 6.4-.9z" />
    </svg>
  );
}
