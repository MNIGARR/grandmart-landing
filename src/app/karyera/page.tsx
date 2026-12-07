import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { Vacancies } from '@/components/career/Vacancies';
import { Icon } from '@/components/ui/Icon';
import { CAREER } from '@/data/careers';
import { TEXT } from '@/data/text';

export const metadata: Metadata = { title: CAREER.title, description: CAREER.lead };

/** nümunəvi (mock) işçi portretləri (Unsplash, pulsuz lisenziya – public/brand/career/CREDITS.md) – real əməkdaşların şəkilləri ilə əvəz olunmalıdır */
const PEOPLE = [1, 2, 3, 4, 5, 6].map((n) => `/brand/career/staff-${n}.jpg`);
const ROLES = ['Satış məsləhətçisi', 'Mağaza meneceri', 'İnsan resursları', 'Marketoloq', 'Kassir', 'Regional menecer'];
function Person({ n, caption = true }: { n: number; caption?: boolean }) {
  return (
    <figure className="career__person">
      <Image src={PEOPLE[n]} alt="" width={300} height={375} />
      {caption && <figcaption>{ROLES[n]}</figcaption>}
    </figure>
  );
}

export default function CareerPage() {
  return (
    <div className="career">
      <div className="container">
        <nav aria-label={TEXT.listing.crumbsLabel}>
          <ol className="crumbs">
            <li><Link href="/">{TEXT.listing.home}</Link></li>
            <li><span aria-current="page">{CAREER.title}</span></li>
          </ol>
        </nav>
        <header className="career__head">
          <h1>{CAREER.title}</h1>
          <p>{CAREER.lead}</p>
        </header>

        <section className="career__banner" aria-labelledby="careerBanner">
          <div className="career__banner-art" aria-hidden="true"><Person n={0} /><Person n={1} /></div>
          <div className="career__banner-text">
            <h2 id="careerBanner">{CAREER.banner.title}</h2>
            <p>{CAREER.banner.text}</p>
            <a className="btn btn--light" href="#vakansiyalar">{CAREER.banner.button}</a>
          </div>
        </section>

        <section className="career__block" aria-labelledby="careerPromise">
          <h2 id="careerPromise" className="career__title career__title--center">{CAREER.promiseTitle}</h2>
          <ul className="career__promises">
            {CAREER.promises.map((p) => (
              <li key={p.icon} className="career__promise">
                <Icon name={p.icon} />
                <ul>{p.items.map((t) => <li key={t}>{t}</li>)}</ul>
              </li>
            ))}
          </ul>
        </section>

        <section className="career__block" id="vakansiyalar" aria-labelledby="careerVac">
          <div className="career__row">
            <h2 id="careerVac" className="career__title">{CAREER.vacanciesTitle}</h2>
            <a className="btn btn--ghost" href={`mailto:${CAREER.email}?subject=${encodeURIComponent('CV')}`}>{CAREER.sendCv}</a>
          </div>
          <Vacancies />
        </section>

        <section className="career__commit" aria-labelledby="careerCommit">
          <div className="career__commit-text">
            <h2 id="careerCommit">{CAREER.commitTitle}</h2>
            <p>{CAREER.commitText}</p>
          </div>
          <div className="career__commit-art" aria-hidden="true"><Person n={2} /><Person n={3} /><Person n={4} /></div>
        </section>

        <section className="career__perks" aria-labelledby="careerPerks">
          <div className="career__hex" aria-hidden="true"><Person n={5} caption={false} /></div>
          <div>
            <h2 id="careerPerks">{CAREER.perksTitle}</h2>
            <ul>{CAREER.perks.map((t) => <li key={t}>{t}</li>)}</ul>
          </div>
        </section>
      </div>
    </div>
  );
}
