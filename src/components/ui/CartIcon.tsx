/** Səbət ikonu (🛒 emojisi əvəzinə) – saytın digər xətt ikonları ilə eyni üslubda */
export function CartIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 4h2.2a1 1 0 0 1 .98.8L7 9m0 0 1.3 6.2a1.6 1.6 0 0 0 1.57 1.3h7.1a1.6 1.6 0 0 0 1.55-1.2L20 9H7Z" />
      <circle cx="9.5" cy="20" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="16.5" cy="20" r="1.2" fill="currentColor" stroke="none" />
    </svg>
  );
}
