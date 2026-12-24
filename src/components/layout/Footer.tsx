import Link from 'next/link';
import { Icon } from '@/components/ui/Icon';
import { BRAND } from '@/data/brand';
import { MARK_FRAME as FRAME, MARK_LEGS, MARK_TICK as TICK, MARK_VIEWBOX } from '@/data/logo-mark';
import { TEXT } from '@/data/text';
import { navTarget, navUrl } from '@/lib/nav';


export function Footer() {
  return (
    <footer className="footer" id="elaqe">
      {/* fon: marka nişanı özünü çəkir və yellənir (bəzək); solğun kontur həmişə bütöv qalır */}
      <svg className="footer__logo" viewBox={MARK_VIEWBOX} preserveAspectRatio="xMaxYMax meet" aria-hidden="true">
        {/* quş işarəsi loqodakı kimi iti uclu fiqurdur; CSS onu uzadaraq "çəkir" */}
        <rect className="footer__ghost" {...FRAME} />
        <path className="footer__ghost-tick" d={TICK} />
        <rect className="footer__frame" pathLength={1} {...FRAME} />
        <path className="footer__legs" d={MARK_LEGS} />
        <path className="footer__tick" d={TICK} />
      </svg>
      <div className="container">
        <div className="footer__grid">
          <div>
            <div className="footer__brand">{BRAND.name}</div>
            <p>{TEXT.footer.about}</p>
            <ul className="footer__social" aria-label="Sosial şəbəkələr">
              {BRAND.socials.map((s) => (
                <li key={s.href}>
                  <a href={s.href} target="_blank" rel="noopener noreferrer" aria-label={`Megastore – ${s.label}`} title={s.label}><Icon name={s.icon} /></a>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h4>{TEXT.footer.contactTitle}</h4>
            <ul id="footerContacts">
              {BRAND.contacts.map((c) => (
                <li key={c.href}>
                  <Icon name={c.icon} />
                  <a href={c.href}>{c.label}</a>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h4>{TEXT.footer.hoursTitle}</h4>
            <ul>{BRAND.hours.map((h) => <li key={h}>{h}</li>)}</ul>
          </div>
          <div>
            <h4>{TEXT.footer.linksTitle}</h4>
            <ul>
              {/* Ozio footer-də göstərilmir: başlıq menyusunda qalır */}
              {TEXT.nav.filter((n) => n.href !== '#loyalliq').map((n) => (
                <li key={n.href}><Link href={navUrl(n.href)} {...navTarget(n.href)}>{n.label}</Link></li>
              ))}
              <li><Link href="/partnyor">{TEXT.partner.button}</Link></li>
            </ul>
          </div>
        </div>
        <p className="footer__note">
          <span>{TEXT.footer.copy(new Date().getFullYear())}</span>
          <span>{TEXT.footer.note}</span>
        </p>
      </div>
    </footer>
  );
}
