import { Reveal } from '@/components/ui/Reveal';
import { OzioStores } from '@/components/ui/OzioStores';
import { TEXT } from '@/data/text';

const L = TEXT.loyalty;

/** Megastore-un ayrıca kartı yoxdur – kart kimi Ozio tətbiqi işləyir */
export function LoyaltyCard() {
  return (
    <Reveal as="section" className="section" id="loyalliq" aria-labelledby="loyalTitle">
      <div className="container">
        <div className="ozio">
          <div className="ozio__hero">
            <div className="ozio__text">
              <span className="ozio__eyebrow">{L.eyebrow}</span>
              <h2 id="loyalTitle">{L.title}</h2>
              <p className="ozio__lead">{L.lead}</p>
              <p>{L.cardText}</p>
              <OzioStores />
            </div>
            {/* bəzək: telefonda kart (real ekran görüntüsü deyil) */}
            <div className="ozio__art" aria-hidden="true">
              <i className="ozio__ring" />
              <div className="ozio__phone">
                <div className="ozio__pass">
                  <span className="ozio__logo" />
                  <i className="ozio__code" />
                  <b>Megastore</b>
                </div>
              </div>
              <i className="ozio__coin">₼</i>
              <i className="ozio__coin">%</i>
              <i className="ozio__coin">₼</i>
            </div>
          </div>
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
    </Reveal>
  );
}
