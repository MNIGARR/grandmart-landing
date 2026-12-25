import Link from 'next/link';
import { PartnerGrid } from '@/components/partner/PartnerGrid';
import { Arrow } from '@/components/ui/Arrow';
import { Section } from '@/components/ui/Section';
import type { PartnerArt } from '@/data/partners';
import { TEXT } from '@/data/text';

const P = TEXT.partner;
/** ana səhifədə göstərilən 5 istiqamət (karuseldə, bu sırayla: İcarə, Reklam, Korporativ hədiyyə, ...); hamısı /partnyor səhifəsindədir */
const SHOWN: readonly PartnerArt[] = ['rent', 'sign', 'gift', 'supplier', 'wholesale'];

/** Ana səhifədə "Tərəfdaşlıq" bölməsi: sürüşdürülən kartlar, sağ yuxarıda isə bütün siyahıya (/partnyor) keçid */
export function HomePartner() {
  return (
    <Section
      id="terefdasliq" titleId="homePartnerTitle" eyebrow={P.button} title={P.title} lead={P.lead} className="home-partner"
      action={<Link className="section__link" href="/partnyor">{TEXT.home.allPartner}<Arrow /></Link>}
    >
      <PartnerGrid heading="h3" only={SHOWN} carousel />
    </Section>
  );
}
