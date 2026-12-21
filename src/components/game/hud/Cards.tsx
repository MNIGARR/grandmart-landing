import Link from 'next/link';
import { CameraButton } from '@/components/camera/CameraButton';
import { ProductImage } from '@/components/ui/ProductImage';
import { CAMERA_TEXT } from '@/data/camera';
import { PRODUCT_BY_ID } from '@/data/products';
import { money } from '@/lib/format';
import type { Bag } from '../weigh';
import { Glyph } from './Glyph';
import { PaperReceipt, type ReceiptData } from './PaperReceipt';
import { clock, name } from './util';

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

/** real marketdəki ardıcıllıq */
const STEPS = [
  { glyph: 'hand', title: 'Seçin', text: 'Rəflərdən istədiyiniz məhsulu götürüb arabaya atın.' },
  { glyph: 'bag', title: 'Kisəyə yığın', text: 'Meyvə-tərəvəz çəki ilə satılır: ədədləri kisəyə qoyun.' },
  { glyph: 'scale', title: 'Çəkdirin', text: 'Bölmədəki tərəzidə işçi kisəni çəkib barkodlu etiket yapışdırır.' },
  { glyph: 'barcode', title: 'Ödəyin', text: 'Kassada kassir barkodları, kisədə isə etiketi oxudur.' }
] as const;

export function IntroCard({ onPlay }: { onPlay: () => void }) {
  return (
    <>
      <small>Virtual market</small>
      <h2 id="gameCardTitle">Megastore-da alış-veriş</h2>
      <p>Siyahı yoxdur: mağazada gəzin, istədiyinizi alın.</p>
      <ol className="game__steps">
        {STEPS.map((s, i) => (
          <li key={s.title}>
            <span aria-hidden="true"><Glyph name={s.glyph} /><i>{i + 1}</i></span>
            <b>{s.title}</b>
            <em>{s.text}</em>
          </li>
        ))}
      </ol>
      <ul className="game__how game__how--touch">
        <li><b>Gəzmək:</b> cövstika (<Glyph name="swap" className="gl gl--inline" /> düyməsi ilə sağa/sola keçirin)</li>
        <li><b>Baxmaq:</b> ekranı barmaqla çəkin</li>
        <li><b>Götürmək:</b> məhsula toxunun, sonra “Arabaya at” və ya “Kisəyə qoy”</li>
        <li><b>Geri qaytarmaq:</b> səbətdəki şəklə toxunun</li>
        <li><b>Tərəzi:</b> yaşıl zonada dayanıb “Tərəzidə çəkdir” düyməsinə basın</li>
        <li><b>Ödəniş:</b> sarı zonada dayanıb “Ödəniş et” düyməsinə basın</li>
      </ul>
      <ul className="game__keys">
        <li><span className="game__k"><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></span><span><b>Gəzmək</b></span></li>
        <li><span className="game__k"><kbd className="game__kbd-ico"><Glyph name="mouse" /></kbd></span><span><b>Baxmaq</b><em>siçanı tərpədin</em></span></li>
        <li><span className="game__k"><kbd>Klik</kbd></span><span><b>Götürmək</b><em>nişangahı məhsula tuşlayın</em></span></li>
        <li><span className="game__k"><kbd>Enter</kbd></span><span><b>Arabaya / kisəyə</b><em>klik də eyni işi görür</em></span></li>
        <li><span className="game__k"><kbd>Backspace</kbd></span><span><b>Rəfə qaytarmaq</b><em>sağ klik – sonuncunu qaytarır</em></span></li>
        <li><span className="game__k"><kbd>Esc</kbd></span><span><b>Fasilə</b></span></li>
        <li className="is-wide"><span className="game__k game__k--zone game__k--scale" aria-hidden="true" /><span><b>Tərəzi</b><em>meyvə-tərəvəz bölməsindəki yaşıl zonada dayanın – işçi kisəni çəkib etiket yapışdırır</em></span></li>
        <li className="is-wide"><span className="game__k game__k--zone" aria-hidden="true" /><span><b>Ödəniş</b><em>piştaxtanın qarşısındakı sarı zonada dayanın – kassir barkodları oxudur</em></span></li>
      </ul>
      <button className="btn btn--primary" type="button" onClick={onPlay}><Glyph name="play" /> Mağazaya gir</button>
      <CameraButton className="btn btn--ghost" />
    </>
  );
}

export function PauseCard({ seconds, onResume }: { seconds: number; onResume: () => void }) {
  return (
    <>
      <span className="game__check game__check--pause" aria-hidden="true"><Glyph name="pause" /></span>
      <h2 id="gameCardTitle">Oyun dayandırıldı</h2>
      <p>Mağazada: <b>{clock(seconds)}</b></p>
      <button className="btn btn--primary" type="button" onClick={onResume}><Glyph name="play" /> Davam et</button>
      <Link className="btn btn--ghost" href="/" replace><Glyph name="exit" /> Çıxış</Link>
    </>
  );
}

/** Kassir çəkilməmiş kisəni qəbul etmir: barkod yoxdur, qiyməti bilinmir */
export function UnweighedCard({ bags, onBack }: { bags: Bag[]; onBack: () => void }) {
  return (
    <>
      <span className="game__check game__check--warn" aria-hidden="true"><Glyph name="scale" /></span>
      <h2 id="gameCardTitle">Meyvə-tərəvəz çəkilməyib</h2>
      <p>Kisənin üstündə barkodlu etiket olmadan kassir onu oxuda bilmir. Meyvə-tərəvəz bölməsindəki tərəziyə qayıdın: işçi kisəni çəkib etiket yapışdıracaq.</p>
      <ul className="game__need is-bad">
        {bags.map((b) => (
          <li key={b.id}>
            <span className="game__thumb"><ProductImage product={PRODUCT_BY_ID[b.id]} size={40} /></span>
            {name(b.id)} · {b.keys.length} ədəd
          </li>
        ))}
      </ul>
      <button className="btn btn--primary" type="button" onClick={onBack}><Glyph name="scale" /> Tərəziyə get</button>
    </>
  );
}

interface WonProps { receipt: ReceiptData; addedToCart: boolean; onNext: () => void; onAddReal: () => void }

/** Ödəniş qəbul olundu: kassa aparatından çıxan kağız çek */
export function WonCard({ receipt, addedToCart, onNext, onAddReal }: WonProps) {
  return (
    <>
      <h2 id="gameCardTitle" className="game__paid"><Glyph name="check" /> Ödəniş qəbul olundu · {money(receipt.total)}</h2>
      <PaperReceipt r={receipt} />
      <button className="btn btn--primary" type="button" onClick={onNext}><Glyph name="cart" /> Yeni alış-veriş</button>
      <button className="btn btn--ghost" type="button" disabled={addedToCart} onClick={onAddReal}>
        <Glyph name={addedToCart ? 'check' : 'bag'} /> {addedToCart ? 'Saytın səbətinə əlavə olundu' : 'Bu məhsulları real səbətə at'}
      </button>
      <p className="game__cam">{CAMERA_TEXT.gameText}</p>
      <CameraButton className="btn btn--ghost" />
      <Link className="btn btn--ghost" href="/" replace><Glyph name="home" /> Sayta geri dön</Link>
    </>
  );
}
