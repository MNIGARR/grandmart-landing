import { Reveal } from '@/components/ui/Reveal';
import { OZIO } from '@/data/brand';
import { TEXT } from '@/data/text';

const L = TEXT.loyalty;

const AppleIcon = () => (
  <svg viewBox="0 0 384 512" aria-hidden="true" fill="currentColor">
    <path d="M318.7 268.7c-.2-36.7 16.4-64.4 50-84.8-18.800-26.9-47.2-41.7-84.700-44.600-35.500-2.8-74.300 20.700-88.500 20.700-15 0-49.400-19.700-76.400-19.700C63.3 141.200 4 184.8 4 273.5q0 39.3 14.400 81.2c12.8 36.7 59 126.7 107.200 125.2 25.2-.6 43-17.900 75.8-17.900 31.8 0 48.3 17.9 76.4 17.9 48.600-.7 90.400-82.500 102.600-119.300-65.2-30.7-61.700-90-61.700-91.9zm-56.6-164.2c27.3-32.4 24.8-61.9 24-72.500-24.100 1.4-52 16.4-67.900 34.900-17.5 19.8-27.8 44.3-25.6 71.9 26.100 2 49.900-11.4 69.500-34.300z" />
  </svg>
);
const PlayIcon = () => (
  <svg viewBox="0 0 24 26" aria-hidden="true">
    <path fill="#00d4ff" d="M1 .8C.7 1.1.5 1.6.5 2.3v21.4c0 .7.2 1.2.5 1.5l12-12.2z" />
    <path fill="#ffd200" d="M17 17.1 13 13l4-4.1 4.9 2.8c1.4.8 1.4 2 0 2.7z" />
    <path fill="#ff3a44" d="M17 17.1 13 13 1 25.2c.5.5 1.2.5 2.1.1z" />
    <path fill="#00f076" d="M17 8.9 3.100.9C2.2.3 1.500.4 1 .8L13 13z" />
  </svg>
);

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
              <div className="ozio__stores">
                <a href={OZIO.ios} target="_blank" rel="noreferrer">
                  <AppleIcon />
                  <span><small>-dan yükləyin</small><b>App Store</b></span>
                </a>
                <a href={OZIO.android} target="_blank" rel="noreferrer">
                  <PlayIcon />
                  <span><small>-dən yükləyin</small><b>Google Play</b></span>
                </a>
              </div>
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
