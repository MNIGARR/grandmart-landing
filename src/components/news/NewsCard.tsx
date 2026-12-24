import Image from 'next/image';
import Link from 'next/link';
import { Arrow } from '@/components/ui/Arrow';
import { NEWS, newsDate } from '@/data/news';
import { TEXT } from '@/data/text';

type Item = (typeof NEWS)[number];

interface Props {
  item: Item;
  /** başlığın səviyyəsi: siyahıda h2, xəbərin altındakı "Digər xəbərlər" bölməsində h3 */
  heading?: 'h2' | 'h3';
}

/** Xəbər kartı: xəbərlər siyahısında və xəbərin sonundakı tövsiyələrdə */
export function NewsCard({ item, heading: H = 'h2' }: Props) {
  return (
    <Link href={`/xeberler/${item.id}`} className="news__card">
      <Image src={item.image} alt="" width={640} height={400} sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" />
      <span className="news__body">
        <span className="news__meta">
          <span className="news__tag">{item.tag}</span>
          <time dateTime={item.iso}>{newsDate(item.iso)}</time>
        </span>
        <H>{item.title}</H>
        <span className="news__text">{item.text}</span>
        <b>{TEXT.news.more} <Arrow /></b>
      </span>
    </Link>
  );
}

/** Xəbərin altında təklif olunanlar: əvvəl eyni mövzulu, sonra ən yeni xəbərlər */
export function otherNews(current: Item, count = 3): Item[] {
  const rest = NEWS.filter((n) => n.id !== current.id);
  return [...rest.filter((n) => n.tag === current.tag), ...rest.filter((n) => n.tag !== current.tag)].slice(0, count);
}
