import { FLYER_URL } from '@/data/brand';
import { TEXT } from '@/data/text';

const B = TEXT.brochure;

/** Rəqəmsal broşur: ayrıca flayer saytına keçid */
export function Brochure() {
  return (
    <div className="brochure">
      <div>
        <h3>{B.title}</h3>
        <p>{B.text}</p>
      </div>
      <a href={FLYER_URL} target="_blank" rel="noreferrer">
        {B.cta} <span aria-hidden="true">↗</span>
        <span className="sr-only">{B.newTab}</span>
      </a>
    </div>
  );
}
