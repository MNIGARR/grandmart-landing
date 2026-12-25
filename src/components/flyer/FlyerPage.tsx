/* eslint-disable @next/next/no-img-element -- şəkillər kiçik webp/png-dir və ya data:/blob: ünvanıdır, optimizasiya lazım deyil */
'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Select } from '@/components/ui/Select';
import { brandOf, type FlyerBranch, type FlyerBrand, type FlyerProduct } from '@/data/flyer';
import { useClientValue } from '@/hooks/useClientValue';
import { CATEGORIES, categoryOf, dateRange, discount, money, prettyName } from '@/lib/flyer/format';
import { activeCampaign, activeDrop, addToCart, logEvent, pointsFor, scanReferral, useFlyerState } from '@/lib/flyer/store';
import { CashbackSheet } from './Cashback';
import { CartSheet, KassaSheet } from './CartSheets';
import { FeedbackSheet } from './Feedback';
import { FlyerViewer } from './FlyerViewer';
import { HiddenDrop } from './HiddenDrop';
import { Ic } from './icons';
import { OzioOpen } from './OzioOpen';
import { Splash } from './Splash';
import { Deco, HeroArt, OzioMark, ProductImage, themeVars, useFlyerToast } from './ui';

type View = 'cart' | 'kassa' | 'feedback' | 'cashback' | 'flyer' | 'ozio' | null;
type Sort = 'discount' | 'priceAsc' | 'priceDesc';

const SORTS: readonly { value: Sort; label: string }[] = [
  { value: 'discount', label: 'Ən böyük endirim' },
  { value: 'priceAsc', label: 'Qiymət: ucuzdan bahaya' },
  { value: 'priceDesc', label: 'Qiymət: bahadan ucuza' }
];
/** düymədə yer az olduğu üçün qısa ad */
const SORT_SHORT: Record<Sort, string> = { discount: 'Endirim', priceAsc: 'Ucuz', priceDesc: 'Baha' };

/**
 * Filialın rəqəmsal endirim jurnalı. Bütün məzmun brauzerdə qurulur (səbət, xallar localStorage-dadır):
 * server yalnız brend rəngində boş ekran verir, ilk açılışda isə üstündən giriş animasiyası (Splash) oynayır.
 */
export function FlyerPage({ branchId }: { branchId: string }) {
  const mounted = useClientValue(() => true, false);
  // filiallar admin panelində əlavə oluna bilər – ona görə siyahı anbardan götürülür
  const branch = useFlyerState().branches.find((b) => b.id === branchId);
  const brand = brandOf(branch?.brandId);
  if (!mounted) return <div className={`rf${branch ? ' rf-boot' : ''}`} style={branch && themeVars(brand)} />;
  if (!branch) return <BranchMissing />;
  return <FlyerApp branch={branch} brand={brand} />;
}

/** Köhnə və ya səhv QR kod */
function BranchMissing() {
  return (
    <main className="rf rf-missing" id="main">
      <Ic name="store" size={40} />
      <h1>Filial tapılmadı</h1>
      <p>QR kod köhnə və ya səhv ola bilər.</p>
      <Link href="/jurnal">Bütün filiallar</Link>
    </main>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} className={`rf-chip${active ? ' is-active' : ''}`} aria-pressed={active}>
      {children}
    </button>
  );
}

function ProductCard({ p, qty, onAdd }: { p: FlyerProduct; qty: number; onAdd: (d: number) => void }) {
  const pct = discount(p);
  return (
    <div className="rf-card">
      <div className="rf-card__media">
        <div className="rf-card__img"><ProductImage product={p} /></div>
        {pct > 0 && <span className="rf-card__pct">-{pct}%</span>}
      </div>
      <div className="rf-card__body">
        <div className="rf-card__name">{prettyName(p.name)}</div>
        <div className="rf-card__row">
          <div className="rf-card__prices">
            <s className="rf-tab">{money(p.oldPrice)}</s>
            <b className="rf-tab">{money(p.newPrice)}</b>
          </div>
          {qty === 0 && (
            <button type="button" onClick={() => onAdd(1)} className="rf-card__add" aria-label={`${prettyName(p.name)} – səbətə əlavə et`}>
              <Ic name="plus" size={20} strokeWidth={2.6} />
            </button>
          )}
        </div>
        {qty > 0 && (
          <div className="rf-card__qty rf-anim-pop">
            <button type="button" onClick={() => onAdd(-1)} aria-label="Azalt"><Ic name="minus" size={17} strokeWidth={2.6} /></button>
            <span className="rf-tab" aria-live="polite">{qty}</span>
            <button type="button" onClick={() => onAdd(1)} aria-label="Artır"><Ic name="plus" size={17} strokeWidth={2.6} /></button>
          </div>
        )}
      </div>
    </div>
  );
}

function FlyerApp({ branch, brand }: { branch: FlyerBranch; brand: FlyerBrand }) {
  const s = useFlyerState();
  const campaign = activeCampaign(branch.id, s);
  const { show: toast, node: toastNode } = useFlyerToast();
  const [cat, setCat] = useState('all');
  const [sort, setSort] = useState<Sort>('discount');
  const [view, setView] = useState<View>(null);
  const [splash, setSplash] = useState(
    () => !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches && !sessionStorage.getItem(`rf-splash-${branch.id}`)
  );
  const close = useCallback(() => setView(null), []);
  const endSplash = useCallback(() => {
    sessionStorage.setItem(`rf-splash-${branch.id}`, '1');
    setSplash(false);
  }, [branch.id]);

  // filtr paneli yuxarı yapışanda kölgə alır
  const bar = useRef<HTMLDivElement>(null);
  const [stuck, setStuck] = useState(false);
  useEffect(() => {
    const onScroll = () => {
      const el = bar.current;
      if (el) setStuck(el.getBoundingClientRect().top <= 65);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // açılış: dostun xal linki (?ref=KOD) və ya filial QR-ı – sessiyada bir dəfə statistikaya yazılır
  const handled = useRef(false);
  useEffect(() => {
    if (!campaign || handled.current) return;
    handled.current = true;
    const params = new URLSearchParams(window.location.search);
    const ref = params.get('ref');
    const key = `rf-scan-${branch.id}`;
    if (ref) {
      const r = scanReferral(ref, branch.id, campaign.id);
      sessionStorage.setItem(key, '1');
      if (r === 'ok') toast(`Dostunuzun dəvəti qəbul olundu — ona +${s.settings.pointsPerScan} xal yazıldı`, 'ok');
      else toast(r === 'self' ? 'Öz QR kodunuzu skan etdiniz — xal yazılmır' : 'Bu cihazdan bu dəvət artıq sayılıb', 'info');
      params.delete('ref');
      const qs = params.toString();
      window.history.replaceState(null, '', `${window.location.pathname}${qs ? `?${qs}` : ''}`);
    } else if (!sessionStorage.getItem(key)) {
      sessionStorage.setItem(key, '1');
      logEvent({ type: 'scan', branchId: branch.id, campaignId: campaign.id, source: 'branch' });
    }
  }, [campaign, branch.id, toast, s.settings.pointsPerScan]);

  const products = useMemo(() => campaign?.products ?? [], [campaign]);
  const cats = useMemo(() => {
    const ids = new Set(products.map((p) => categoryOf(p.name).id));
    return CATEGORIES.filter((c) => ids.has(c.id));
  }, [products]);
  const list = useMemo(
    () =>
      products
        .filter((p) => cat === 'all' || categoryOf(p.name).id === cat)
        .sort((a, b) => (sort === 'discount' ? discount(b) - discount(a) : sort === 'priceAsc' ? a.newPrice - b.newPrice : b.newPrice - a.newPrice)),
    [products, cat, sort]
  );

  // köhnə kampaniyadan səbətdə qalan məhsullar sayılmır
  const lines = (s.carts[branch.id] ?? []).filter((l) => products.some((p) => p.id === l.productId));
  const count = lines.reduce((n, l) => n + l.qty, 0);
  const total = lines.reduce((n, l) => n + (products.find((p) => p.id === l.productId)?.newPrice ?? 0) * l.qty, 0);
  const top = products.reduce((m, p) => Math.max(m, discount(p)), 0);
  const myCode = s.myRefs[branch.id];
  const phone = myCode ? s.referrals.find((r) => r.code === myCode)?.phone : undefined;
  const pts = phone ? pointsFor(phone, s) : null;
  const drop = activeDrop(branch.id, s);
  const qtyOf = (p: FlyerProduct) => lines.find((l) => l.productId === p.id)?.qty ?? 0;
  const [first, ...rest] = (campaign?.title ?? '').split(' ');

  return (
    <div className={`rf rf-app${count > 0 ? ' has-cart' : ''}`} style={themeVars(brand)}>
      <header className="rf-top rf-glass">
        <div className="rf-top__in">
          <img src={brand.logo} alt={brand.name} className="rf-top__logo" />
          <div className="rf-top__title">
            <div className="rf-top__name">{brand.name}</div>
            <div className="rf-top__branch"><Ic name="map-pin" size={12} /> {branch.name} filialı</div>
          </div>
          <button type="button" onClick={() => setView('cashback')} className="rf-top__xal">
            <Ic name="coins" size={17} />
            <span>Xal</span>
            {pts && <span className="rf-top__bal rf-tab">{pts.balance}</span>}
          </button>
          <button type="button" onClick={() => setView('cart')} className="rf-top__cart" aria-label={`Səbət: ${count} məhsul`}>
            <Ic name="shopping-cart" size={19} />
            {count > 0 && <span key={count} className="rf-top__badge rf-anim-bump rf-tab">{count}</span>}
          </button>
        </div>
      </header>

      {campaign ? (
        <>
          <main id="main">
            <section className="rf-hero">
              <Deco brand={brand} />
              <HeroArt brand={brand} className="rf-hero__art" />
              <div className="rf-hero__in">
                <div className="rf-pill rf-glass-tint"><Ic name="sparkles" size={13} /> {dateRange(campaign.startDate, campaign.endDate)}</div>
                <h1 className="rf-hero__title">
                  {first}
                  {rest.length > 0 && <> <span>{rest.join(' ')}</span></>}
                </h1>
                <div className="rf-hero__deal">
                  <span className="rf-pill rf-glass-tint rf-pill--deal">
                    <b className="rf-tab">-{top}%</b>
                    <span>-dək endirim</span>
                  </span>
                </div>
                <button
                  type="button"
                  className="rf-hero__flyer"
                  onClick={() => {
                    setView('flyer');
                    logEvent({ type: 'flyer_view', branchId: branch.id, campaignId: campaign.id });
                  }}
                >
                  <Ic name="file-text" size={17} /> {campaign.flyerKey ? 'PDF flayerə bax' : 'Flayerə bax'}
                </button>
              </div>
            </section>

            <div className="rf-wrap">
              <button type="button" onClick={() => setView('cashback')} className="rf-promo rf-glass">
                <span className="rf-promo__ico"><Ic name="coins" size={19} /></span>
                <span className="rf-promo__text">
                  <span className="rf-promo__title"><OzioMark className="rf-fs-14" /> ilə xal qazan</span>
                  <span className="rf-promo__sub">
                    {pts
                      ? <><b>{pts.balance} xal</b> · ≈ {money(pts.aznValue)}</>
                      : <>Hər yeni skana <b>+{s.settings.pointsPerScan} xal</b></>}
                  </span>
                </span>
                <span className="rf-promo__go">{pts ? 'QR-ım' : 'Başla'} <Ic name="chevron-right" size={15} /></span>
              </button>

              {drop && <HiddenDrop drop={drop} branch={branch} brand={brand} campaign={campaign} />}

              <div ref={bar} className={`rf-filter${stuck ? ' is-stuck rf-glass' : ''}`}>
                <div className="rf-chips">
                  <Chip active={cat === 'all'} onClick={() => setCat('all')}>
                    Hamısı <span className="rf-chip__n">{products.length}</span>
                  </Chip>
                  {cats.map((c) => (
                    <Chip key={c.id} active={cat === c.id} onClick={() => setCat(c.id)}>
                      <Ic name={c.icon} size={15} /> {c.label}
                    </Chip>
                  ))}
                </div>
                <Select className="rf-sort" aria-label="Sırala" buttonLabel={SORT_SHORT[sort]} value={sort} options={SORTS} onChange={(v) => setSort(v as Sort)} />
              </div>

              {cat !== 'all' && (
                <div className="rf-found">
                  <span><b>{list.length}</b> məhsul tapıldı</span>
                  <button type="button" onClick={() => setCat('all')}>Sıfırla</button>
                </div>
              )}

              {list.length === 0 ? (
                <div className="rf-none">Heç nə tapılmadı</div>
              ) : (
                <div className="rf-grid">
                  {list.map((p) => (
                    <ProductCard key={p.id} p={p} qty={qtyOf(p)} onAdd={(d) => addToCart(branch.id, p.id, d, campaign.id)} />
                  ))}
                </div>
              )}

              <button type="button" onClick={() => setView('feedback')} className="rf-rate">
                <span className="rf-rate__ico"><Ic name="star" size={22} /></span>
                <span className="rf-rate__text">
                  <span className="rf-rate__title">Mağazadan razısınız?</span>
                  <span className="rf-rate__sub">Ulduz verin, qeyd yazın, şəkil və ya video əlavə edin</span>
                </span>
                <Ic name="chevron-right" size={18} className="rf-muted" />
              </button>

              <footer className="rf-foot">
                <img src={brand.logo} alt="" />
                <div>
                  <div className="rf-foot__name">{brand.name} · {branch.name}</div>
                  <div className="rf-foot__addr"><Ic name="map-pin" size={11} /> {branch.address}, {branch.city}</div>
                  <Link href="/jurnal" className="rf-foot__all">Digər filialların jurnalı</Link>
                </div>
              </footer>
            </div>
          </main>

          {count > 0 && (
            <div className="rf-cartbar">
              <button type="button" onClick={() => setView('cart')} className="rf-cartbar__btn rf-anim-pop">
                <span className="rf-cartbar__n rf-tab">{count}</span>
                <span className="rf-cartbar__label">Səbətə bax</span>
                <span className="rf-cartbar__sum rf-tab">{money(total)}</span>
              </button>
            </div>
          )}

          {view === 'cart' && (
            <CartSheet onClose={close} branch={branch} campaign={campaign} onKassa={() => setView('kassa')} onOzio={() => setView('ozio')} />
          )}
          {view === 'kassa' && <KassaSheet onClose={close} branch={branch} brand={brand} campaign={campaign} />}
          {view === 'feedback' && <FeedbackSheet onClose={close} branch={branch} brand={brand} />}
          {view === 'cashback' && <CashbackSheet onClose={close} branch={branch} brand={brand} campaign={campaign} toast={toast} />}
          {view === 'flyer' && <FlyerViewer onClose={close} brand={brand} branch={branch} campaign={campaign} />}
          {view === 'ozio' && (
            <OzioOpen
              count={count}
              override={s.settings.ozioLink || undefined}
              onOpened={() => logEvent({ type: 'ozio_open', branchId: branch.id, campaignId: campaign.id })}
              onCancel={close}
            />
          )}
        </>
      ) : (
        <main id="main" className="rf-nocamp">
          <img src={brand.logo} alt="" />
          <h1>Hazırda aktiv kampaniya yoxdur</h1>
          <p>Yeni endirimlər tezliklə burada olacaq. Bu QR kod dəyişmir, növbəti kampaniyada yenidən skan edin.</p>
        </main>
      )}

      {toastNode}
      {splash && campaign && <Splash brand={brand} onDone={endSplash} />}
    </div>
  );
}
