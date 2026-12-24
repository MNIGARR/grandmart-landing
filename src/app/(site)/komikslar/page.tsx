import { HOME } from '@/lib/nav';
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { CameraButton } from '@/components/camera/CameraButton';
import { ComicsShelf } from '@/components/comics/ComicsShelf';
import { CAMERA_STAND, CAMERA_TEXT as CT } from '@/data/camera';
import { COMICS_TEXT as C } from '@/data/comics';
import { ORDER } from '@/lib/mascot';
import { TEXT } from '@/data/text';

export const metadata: Metadata = { title: C.title, description: C.lead };

export default function ComicsPage() {
  return (
    <div className="comics">
      <div className="container">
        <nav aria-label={TEXT.listing.crumbsLabel}>
          <ol className="crumbs">
            <li><Link href={HOME}>{TEXT.listing.home}</Link></li>
            <li><span aria-current="page">{C.title}</span></li>
          </ol>
        </nav>
        <header className="comics__head">
          <h1>{C.title}</h1>
          <p>{C.lead}</p>
        </header>
        <ComicsShelf />
        <section className="camera-promo" aria-labelledby="cameraPromoTitle">
          <div className="camera-promo__crew" aria-hidden="true">
            {ORDER.map((id) => <Image key={id} src={CAMERA_STAND[id]} alt="" width={120} height={240} sizes="120px" />)}
          </div>
          <div className="camera-promo__text">
            <h2 id="cameraPromoTitle">{CT.promoTitle}</h2>
            <p>{CT.promoText}</p>
            <CameraButton />
          </div>
        </section>
      </div>
    </div>
  );
}
