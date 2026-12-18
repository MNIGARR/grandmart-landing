import Link from 'next/link';
import { CameraButton } from '@/components/camera/CameraButton';
import { ProductImage } from '@/components/ui/ProductImage';
import { CAMERA_TEXT } from '@/data/camera';
import { GAME_LEVELS } from '@/data/game';
import { PRODUCT_BY_ID } from '@/data/products';
import { money } from '@/lib/format';
import { Glyph, Star } from './Glyph';
import { clock, name, starsFor, type Picked } from './util';

type Level = (typeof GAME_LEVELS)[number];

/** Məhsul şəkilli çip: "2 × Borjomi" */
function Chips({ items, bad }: { items: readonly (readonly [string, number])[]; bad?: boolean }) {
  return (
    <ul className={`game__need${bad ? ' is-bad' : ''}`}>
      {items.map(([id, n]) => (
        <li key={id}>
          <span className="game__thumb"><ProductImage product={PRODUCT_BY_ID[id]} size={40} /></span>
          {n} × {name(id)}
        </li>
      ))}
    </ul>
  );
}

export function LoadingCard() {
  return (
    <>
      <span className="game__spin" aria-hidden="true" />
      <h2 id="gameCardTitle">Mağaza açılır…</h2>
    </>
  );
}

export function FailedCard() {
  return (
    <>
      <span className="game__check game__check--warn" aria-hidden="true"><Glyph name="alert" /></span>
      <h2 id="gameCardTitle">Oyun bu cihazda açılmadı</h2>
      <Link className="btn btn--primary" href="/"><Glyph name="home" /> Ana səhifəyə qayıt</Link>
    </>
  );
}

interface IntroProps { level: number; data: Level; need: (readonly [string, number])[]; onPlay: () => void; onRestart: () => void }

export function IntroCard({ level, data, need, onPlay, onRestart }: IntroProps) {
  return (
    <>
      <small>Mərhələ {level + 1}</small>
      <ol className="game__pips" aria-hidden="true">
        {GAME_LEVELS.map((_, i) => <li key={i} className={i < level ? 'is-done' : i === level ? 'is-current' : undefined} />)}
      </ol>
      <h2 id="gameCardTitle">{data.title}</h2>
      <p>{data.story}</p>
      <Chips items={need} />
      <ul className="game__how game__how--touch">
        <li><b>Gəzmək:</b> cövstika (<Glyph name="swap" className="gl gl--inline" /> düyməsi ilə sağa/sola keçirin)</li>
        <li><b>Baxmaq:</b> ekranı barmaqla çəkin</li>
        <li><b>Götürmək:</b> məhsula toxunun, sonra “Arabaya at”</li>
        <li><b>Geri qaytarmaq:</b> səbətdəki şəklə toxunun</li>
        <li><b>Ödəniş:</b> sarı zonada dayanıb “Kassada yoxlat” düyməsinə basın</li>
      </ul>
      <ul className="game__keys">
        <li><span className="game__k"><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></span><span><b>Gəzmək</b></span></li>
        <li><span className="game__k"><kbd className="game__kbd-ico"><Glyph name="mouse" /></kbd></span><span><b>Baxmaq</b><em>siçanı tərpədin</em></span></li>
        <li><span className="game__k"><kbd>Klik</kbd></span><span><b>Götürmək</b><em>nişangahı məhsula tuşlayın</em></span></li>
        <li><span className="game__k"><kbd>Enter</kbd></span><span><b>Arabaya atmaq</b><em>klik də eyni işi görür</em></span></li>
        <li><span className="game__k"><kbd>Backspace</kbd></span><span><b>Rəfə qaytarmaq</b><em>sağ klik – sonuncunu qaytarır</em></span></li>
        <li><span className="game__k"><kbd>Esc</kbd></span><span><b>Fasilə</b></span></li>
        <li className="is-wide"><span className="game__k game__k--zone" aria-hidden="true" /><span><b>Ödəniş</b><em>piştaxtanın qarşısındakı sarı zonada dayanın – kassir barkodları oxudur</em></span></li>
      </ul>
      <button className="btn btn--primary" type="button" onClick={onPlay}><Glyph name="play" /> Başla</button>
      {level > 0 && <button className="btn btn--ghost" type="button" onClick={onRestart}><Glyph name="retry" /> Birinci mərhələdən</button>}
      <CameraButton className="btn btn--ghost" />
    </>
  );
}

export function PauseCard({ seconds, onResume }: { seconds: number; onResume: () => void }) {
  return (
    <>
      <span className="game__check game__check--pause" aria-hidden="true"><Glyph name="pause" /></span>
      <h2 id="gameCardTitle">Oyun dayandırıldı</h2>
      <p>Vaxt: <b>{clock(seconds)}</b></p>
      <button className="btn btn--primary" type="button" onClick={onResume}><Glyph name="play" /> Davam et</button>
      <Link className="btn btn--ghost" href="/" replace><Glyph name="exit" /> Çıxış</Link>
    </>
  );
}

interface WrongProps { missing: (readonly [string, number])[]; extra: (readonly [string, number])[]; onRetry: () => void }

export function WrongCard({ missing, extra, onRetry }: WrongProps) {
  return (
    <>
      <span className="game__check game__check--warn" aria-hidden="true"><Glyph name="alert" /></span>
      <h2 id="gameCardTitle">{missing.length > 0 ? 'Bəzi məhsullar çatışmır' : 'Səbətdə artıq məhsul var'}</h2>
      <p>{missing.length > 0
        ? 'Siyahıdakı hər şey səbətdə olmadan ödəniş tamamlanmır. Rəflərə qayıdıb çatışanları götürün və yenidən cəhd edin.'
        : 'Siyahıda olmayan məhsullar səbətdədir. Onları rəfə qaytarın və yenidən cəhd edin.'}</p>
      {missing.length > 0 && <><h3>Çatışmır</h3><Chips items={missing} /></>}
      {extra.length > 0 && <><h3>Artıqdır (səbətdə üstünə klikləyib qaytarın)</h3><Chips items={extra} bad /></>}
      <button className="btn btn--primary" type="button" onClick={onRetry}><Glyph name="retry" /> Yenidən cəhd et</button>
    </>
  );
}

interface WonProps { last: boolean; seconds: number; basket: Picked[]; addedToCart: boolean; onNext: () => void; onAddReal: () => void }

export function WonCard({ last, seconds, basket, addedToCart, onNext, onAddReal }: WonProps) {
  const stars = starsFor(seconds);
  const total = basket.reduce((s, b) => s + PRODUCT_BY_ID[b.id].price, 0);
  const recap = [...basket.reduce((m, b) => m.set(b.id, (m.get(b.id) ?? 0) + 1), new Map<string, number>())];
  return (
    <>
      <span className="game__check" aria-hidden="true"><Glyph name="check" /></span>
      <h2 id="gameCardTitle">{last ? 'Siz alış-veriş ustasısınız!' : 'Ödənişiniz qəbul olundu!'}</h2>
      <div className="game__stars" role="img" aria-label={`${stars} ulduz`}>
        {[0, 1, 2].map((i) => <Star key={i} className={i < stars ? 'is-on' : 'is-off'} />)}
      </div>
      <dl className="game__stats">
        <div><dt>Vaxt</dt><dd>{clock(seconds)}</dd></div>
        <div><dt>Məhsul</dt><dd>{basket.length}</dd></div>
        <div><dt>Səbətin dəyəri</dt><dd>{money(total)}</dd></div>
      </dl>
      <ul className="game__recap" aria-label="Alınan məhsullar">
        {recap.map(([id, n]) => (
          <li key={id}>
            <span className="game__thumb"><ProductImage product={PRODUCT_BY_ID[id]} size={40} /></span>
            <span className="game__li-name">{name(id)}</span>
            <em>× {n}</em>
            <b>{money(PRODUCT_BY_ID[id].price * n)}</b>
          </li>
        ))}
      </ul>
      <button className="btn btn--primary" type="button" onClick={onNext}><Glyph name={last ? 'retry' : 'play'} /> {last ? 'Yenidən oyna' : 'Növbəti mərhələ'}</button>
      <button className="btn btn--ghost" type="button" disabled={addedToCart} onClick={onAddReal}>
        <Glyph name={addedToCart ? 'check' : 'bag'} /> {addedToCart ? 'Saytın səbətinə əlavə olundu' : 'Bu məhsulları real səbətə at'}
      </button>
      <p className="game__cam">{CAMERA_TEXT.gameText}</p>
      <CameraButton className="btn btn--ghost" />
      <Link className="btn btn--ghost" href="/" replace><Glyph name="home" /> Sayta geri dön</Link>
    </>
  );
}
