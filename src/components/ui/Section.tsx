import type { ReactNode } from 'react';
import { Reveal } from './Reveal';

interface SectionProps {
  id: string;
  titleId: string;
  eyebrow: string;
  title: string;
  lead: string;
  children: ReactNode;
  /** false: bölmə görünəndə yumşaq peyda olma animasiyası olmasın (məs., sticky 3D mağaza) */
  reveal?: boolean;
  className?: string;
  /** başlığın sağında (məzmunun sağ yuxarısında) göstərilən keçid, məs. "Bütün ... imkanları" */
  action?: ReactNode;
}

/** Ana səhifə bölməsi: eyebrow + başlıq + izah və məzmun */
export function Section({ id, titleId, eyebrow, title, lead, children, reveal = true, className = '', action }: SectionProps) {
  const inner = (
    <div className="container">
      <div className="section__head">
        <div>
          <span className="eyebrow">{eyebrow}</span>
          <h2 id={titleId}>{title}</h2>
          {lead && <p>{lead}</p>}
        </div>
        {action}
      </div>
      {children}
    </div>
  );
  return reveal ? (
    <Reveal as="section" className={`section ${className}`.trim()} id={id} aria-labelledby={titleId}>{inner}</Reveal>
  ) : (
    <section className={`section ${className}`.trim()} id={id} aria-labelledby={titleId}>{inner}</section>
  );
}
