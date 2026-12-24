type Dir = 'right' | 'left' | 'up' | 'down';

/**
 * Mətn oxları (→ ‹ ›) əvəzinə SVG bucaq ox (düz xətti yoxdur): hər şriftdə eyni görünür, mətnin rəngini və ölçüsünü götürür.
 * Keçid və ya düymənin üzərinə gələndə istiqamətinə doğru azca sürüşür (base.css → .arw).
 */
export function Arrow({ dir = 'right', className }: { dir?: Dir; className?: string }) {
  return (
    <svg className={`arw${className ? ` ${className}` : ''}`} data-dir={dir} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="M9 5l7 7-7 7" />
    </svg>
  );
}
