import { HOME } from '@/lib/nav';
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { Vacancies } from '@/components/career/Vacancies';
import { Icon } from '@/components/ui/Icon';
import { Reveal } from '@/components/ui/Reveal';
import { CAREER } from '@/data/careers';
import { TEXT } from '@/data/text';

export const metadata: Metadata = { title: CAREER.title, description: CAREER.lead };

/** nümunəvi (mock) işçi portretləri (Unsplash, pulsuz lisenziya – public/brand/career/CREDITS.md) – real əməkdaşların şəkilləri ilə əvəz olunmalıdır */
const PEOPLE = [1, 2, 3, 4, 5].map((n) => `/brand/career/staff-${n}.jpg`);
const ROLES = ['Satış məsləhətçisi', 'Mağaza meneceri', 'İnsan resursları', 'Marketoloq', 'Kassir'];
function Person({ n }: { n: number }) {
  return (
    <figure className="career__person">
      <Image src={PEOPLE[n]} alt="" width={300} height={375} />
      <figcaption>{ROLES[n]}</figcaption>
    </figure>
  );
}

export default function CareerPage() {
  return (
    <div className="career">
      <div className="container">
        <nav aria-label={TEXT.listing.crumbsLabel}>
          <ol className="crumbs">
            <li><Link href={HOME}>{TEXT.listing.home}</Link></li>
            <li><span aria-current="page">{CAREER.title}</span></li>
          </ol>
        </nav>
        <header className="career__head">
          <h1>{CAREER.title}</h1>
          <p>{CAREER.lead}</p>
        </header>

        <section className="career__banner" aria-labelledby="careerBanner">
          <div className="career__banner-text">
            <h2 id="careerBanner">{CAREER.banner.title}</h2>
            <p>{CAREER.banner.text}</p>
            <a className="btn btn--light" href="#vakansiyalar">{CAREER.banner.button}</a>
          </div>
          <div className="career__banner-art" aria-hidden="true"><Person n={0} /><Person n={1} /></div>
        </section>

        <Reveal as="section" className="career__block" aria-labelledby="careerPromise">
          <h2 id="careerPromise" className="career__title">{CAREER.promiseTitle}</h2>
          <ul className="career__promises">
            {CAREER.promises.map((p) => (
              <li key={p.icon} className="career__promise">
                <Icon name={p.icon} />
                <h3>{p.title}</h3>
                <ul className="career__checks">{p.items.map((t) => <li key={t}>{t}</li>)}</ul>
              </li>
            ))}
          </ul>
        </Reveal>

        <section className="career__block" id="vakansiyalar" aria-labelledby="careerVac">
          <div className="career__row">
            <h2 id="careerVac" className="career__title">{CAREER.vacanciesTitle}</h2>
            <a className="btn btn--ghost" href={`mailto:${CAREER.email}?subject=${encodeURIComponent('CV')}`}>{CAREER.sendCv}</a>
          </div>
          <Vacancies />
        </section>

        <Reveal as="section" className="career__block career__team" aria-labelledby="careerCommit">
          <div className="career__team-art" aria-hidden="true"><Person n={2} /><Person n={3} /><Person n={4} /></div>
          <div className="career__team-text">
            <h2 id="careerCommit" className="career__title">{CAREER.commitTitle}</h2>
            <p>{CAREER.commitText}</p>
            <p className="career__team-lead">{CAREER.perksTitle}</p>
            <ul className="career__checks">{CAREER.perks.map((t) => <li key={t}>{t}</li>)}</ul>
          </div>
        </Reveal>
      </div>
    </div>
  );
}
