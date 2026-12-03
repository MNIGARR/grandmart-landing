import { ICON_PATHS } from '@/data/icons';

/** Xətt ikonu (emoji əvəzinə). name – src/data/icons.ts açarı */
export function Icon({ name }: { name: string }) {
  return (
    <span className="ico" aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" dangerouslySetInnerHTML={{ __html: ICON_PATHS[name] ?? '' }} />
    </span>
  );
}
