import Link from 'next/link';
import { Icon } from '@/components/ui/Icon';
import { BRAND } from '@/data/brand';
import { TEXT } from '@/data/text';
import { navUrl } from '@/lib/nav';

export function Footer() {
  return (
    <footer className="footer" id="elaqe">
      <div className="container">
        <div className="footer__grid">
          <div>
            <div className="footer__brand">{BRAND.name}</div>
            <p>{TEXT.footer.about}</p>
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
              {TEXT.nav.map((n) => (
                <li key={n.href}><Link href={navUrl(n.href)}>{n.label}</Link></li>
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
