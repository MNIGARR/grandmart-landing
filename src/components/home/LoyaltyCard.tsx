import { Section } from '@/components/ui/Section';
import { OZIO } from '@/data/brand';
import { TEXT } from '@/data/text';

const L = TEXT.loyalty;

/** Ozio-nun yazı loqosu: maska kimi istifadə olunur ki, rəngi fondan asılı dəyişsin */
const Wordmark = () => <span className="ozio__logo" role="img" aria-label="Ozio" />;

/** Megastore-un ayrıca kartı yoxdur – kart kimi Ozio tətbiqi işləyir */
export function LoyaltyCard() {
  return (
    <Section id="loyalliq" titleId="loyalTitle" eyebrow={L.eyebrow} title={L.title} lead={L.lead}>
      <div className="ozio">
        <div className="ozio__card">
          <Wordmark />
          <p>{L.cardText}</p>
          <div className="ozio__stores">
            <a href={OZIO.android} target="_blank" rel="noreferrer">Google Play</a>
            <a href={OZIO.ios} target="_blank" rel="noreferrer">App Store</a>
          </div>
        </div>
        <div>
          <h3>{L.stepsTitle}</h3>
          <ol className="ozio__steps">
            {L.steps.map((s, i) => (
              <li key={s.t}>
                <span aria-hidden="true">{i + 1}</span>
                <div><b>{s.t}</b><p>{s.d}</p></div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </Section>
  );
}
