import Link from 'next/link';
import { PartnerGrid } from '@/components/partner/PartnerGrid';
import { Section } from '@/components/ui/Section';
import type { PartnerArt } from '@/data/partners';
import { TEXT } from '@/data/text';

const P = TEXT.partner;
/** ana səhifədə göstərilən istiqamətlər: ziyarətçi saytda belə bölmə olduğunu bilsin, hamısı /partnyor səhifəsindədir */
const SHOWN: readonly PartnerArt[] = ['sign', 'supplier', 'wholesale'];

/** Ana səhifədə "Tərəfdaşlıq" bölməsi: bir neçə əməkdaşlıq istiqaməti və bütün siyahıya keçid */
export function HomePartner() {
  return (
    <Section id="terefdasliq" titleId="homePartnerTitle" eyebrow={P.button} title={P.title} lead={P.lead} className="home-partner">
      <PartnerGrid heading="h3" only={SHOWN} />
      <p className="home-more"><Link className="btn btn--ghost" href="/partnyor">{TEXT.home.allPartner}</Link></p>
    </Section>
  );
}
