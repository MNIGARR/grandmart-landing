/* eslint-disable @next/next/no-img-element -- şəkillər kiçik webp/png-dir və ya data:/blob: ünvanıdır, optimizasiya lazım deyil */
'use client';

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import type { DecodeHintType as HintType } from '@zxing/library';
import type { FlyerBranch, FlyerBrand, FlyerCampaign, HiddenDrop as Drop } from '@/data/flyer';
import { money, prettyName } from '@/lib/flyer/format';
import { claimDrop, dropStats, logEvent, myClaim, useFlyerState, type Claim } from '@/lib/flyer/store';
import { Ic } from './icons';
import { ProductImage, Sheet, Spinner, useQr } from './ui';

type Notice = { kind: 'miss'; id: number; text: string } | { kind: 'soldout'; id: number };

/** "Gizli məhsul": ipucuna görə rəfdə məhsulu tapıb barkodunu skan et – kassadan pulsuz götür */
export function HiddenDrop({ drop, branch, brand, campaign }: { drop: Drop; branch: FlyerBranch; brand: FlyerBrand; campaign: FlyerCampaign }) {
  const s = useFlyerState();
  const stats = dropStats(drop, branch.id, s);
  const mine = myClaim(drop, branch.id, s);
  const [scanning, setScanning] = useState(false);
  const [gift, setGift] = useState<Claim | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [tries, setTries] = useState(0);
  const pct = stats.limit ? Math.round((stats.claimed / stats.limit) * 100) : 0;

  const onDetect = (code: string) => {
    setTries((n) => n + 1);
    if (code === drop.product.barcode) {
      const r = claimDrop(branch.id);
      if (r.status === 'ok' || r.status === 'mine') {
        logEvent({ type: 'scan', branchId: branch.id, campaignId: campaign.id, source: 'branch' });
        setScanning(false);
        setGift(r.claim);
      } else setNotice({ kind: 'soldout', id: Date.now() });
      return;
    }
    const p = campaign.products.find((x) => x.barcode === code);
    setNotice({ kind: 'miss', id: Date.now(), text: p ? `${prettyName(p.name)} deyil 😉` : 'Bu məhsul deyil 😉' });
  };

  return (
    <>
      <section className="rf-drop" style={{ '--glow': brand.theme.primary } as CSSProperties}>
        <i className="rf-drop__glow" />
        <i className="rf-drop__glow2" />
        <div className="rf-drop__row">
          <div className="rf-drop__box">
            {mine
              ? <div className="rf-drop__thumb"><ProductImage product={drop.product} compact /></div>
              : <span className="rf-drop__q">?</span>}
            <span className="rf-drop__gift"><Ic name="gift" size={18} /></span>
          </div>
          <div className="rf-drop__info">
            <div className="rf-drop__eyebrow">Gizli məhsul</div>
            <div className="rf-drop__title">{mine ? 'Sən tapdın! 🎉' : 'Tap — kassadan pulsuz götür'}</div>
            <div className="rf-drop__bar"><span style={{ width: `${pct}%` }} /></div>
            <div className="rf-drop__left">{stats.left > 0 ? `${stats.limit} hədiyyədən ${stats.left}-i qalıb` : 'Bu filialda hamısı tapılıb'}</div>
          </div>
        </div>
        {!mine && (
          <div className="rf-drop__clue">
            <Ic name="lightbulb" size={16} />
            <span><b>İpucu:</b> {drop.clue}</span>
          </div>
        )}
        <button
          type="button"
          onClick={() => (mine ? setGift(mine) : stats.left > 0 && setScanning(true))}
          disabled={!mine && stats.left <= 0}
          className="rf-drop__btn"
        >
          {mine ? <><Ic name="gift" size={18} /> Hədiyyə QR-ımı göstər</> : <><Ic name="scan-barcode" size={19} /> Barkodları skan et, tap</>}
        </button>
      </section>

      {scanning && (
        <Scanner
          onDetect={onDetect}
          onClose={() => setScanning(false)}
          top={
            <div className="rf-scan__clue">
              <div className="rf-scan__eyebrow"><Ic name="search" size={12} /> Gizli məhsulu axtar</div>
              <div>{drop.clue}</div>
            </div>
          }
          bottom={
            <div className="rf-scan__status">
              {notice?.kind === 'miss' && (
                <div key={notice.id} className="rf-scan__msg rf-shake">
                  <Ic name="circle-x" size={18} className="rf-scan__x" /> {notice.text} Axtarmağa davam et.
                </div>
              )}
              {notice?.kind === 'soldout' && (
                <div key={notice.id} className="rf-scan__msg">Tapdın, amma təəssüf — bu filialda bütün hədiyyələr artıq verilib.</div>
              )}
              {!notice && <div className="rf-scan__hint">Rəflərdəki məhsulların barkodunu çərçivəyə tut</div>}
              {tries > 0 && <div className="rf-scan__count">{tries} məhsul yoxlanıb</div>}
            </div>
          }
        />
      )}

      {gift && <GiftSheet claim={gift} drop={drop} branch={branch} brand={brand} onClose={() => setGift(null)} />}
    </>
  );
}

/** Kamera ilə barkod oxuyucu (EAN-13/8, UPC, Code 128); kamera yoxdursa – barkodu əl ilə yazmaq */
function Scanner({ onDetect, onClose, top, bottom }: { onDetect: (code: string) => void; onClose: () => void; top: ReactNode; bottom: ReactNode }) {
  const video = useRef<HTMLVideoElement>(null);
  const detect = useRef(onDetect);
  useEffect(() => { detect.current = onDetect; });
  const [state, setState] = useState<'starting' | 'live' | 'error'>('starting');
  const [manual, setManual] = useState(false);
  const [typed, setTyped] = useState('');
  const last = useRef({ code: '', t: 0 });

  useEffect(() => {
    let controls: { stop: () => void } | null = null;
    let cancelled = false;
    (async () => {
      try {
        const [{ BrowserMultiFormatReader }, { BarcodeFormat, DecodeHintType }] = await Promise.all([import('@zxing/browser'), import('@zxing/library')]);
        const hints = new Map<HintType, unknown>([
          [DecodeHintType.POSSIBLE_FORMATS, [BarcodeFormat.EAN_13, BarcodeFormat.EAN_8, BarcodeFormat.UPC_A, BarcodeFormat.UPC_E, BarcodeFormat.CODE_128]],
          [DecodeHintType.TRY_HARDER, true]
        ]);
        const reader = new BrowserMultiFormatReader(hints, { delayBetweenScanAttempts: 120 });
        if (cancelled || !video.current) return;
        controls = await reader.decodeFromConstraints(
          { audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } } },
          video.current,
          (result) => {
            if (!result) return;
            const code = result.getText();
            const now = Date.now();
            // eyni barkod 2.5 saniyə ərzində təkrar sayılmır
            if (code === last.current.code && now - last.current.t < 2500) return;
            last.current = { code, t: now };
            navigator.vibrate?.(40);
            detect.current(code);
          }
        );
        if (cancelled) controls.stop();
        else setState('live');
      } catch {
        if (!cancelled) {
          setState('error');
          setManual(true);
        }
      }
    })();
    return () => {
      cancelled = true;
      controls?.stop();
    };
  }, []);

  const submit = () => {
    const code = typed.replace(/\D/g, '');
    if (code.length >= 6) {
      detect.current(code);
      setTyped('');
    }
  };

  return (
    <div className="rf-scan rf-anim-fade" role="dialog" aria-modal="true" aria-label="Barkod skaneri">
      <video ref={video} className="rf-scan__video" playsInline muted />
      <div className="rf-scan__frame-wrap">
        <div className="rf-scan__frame">
          <span className="is-tl" /><span className="is-tr" /><span className="is-bl" /><span className="is-br" />
          {state === 'live' && <span className="rf-scan__line" />}
        </div>
      </div>
      <div className="rf-scan__top">
        <div className="rf-scan__top-text">{top}</div>
        <button type="button" onClick={onClose} className="rf-scan__close" aria-label="Bağla"><Ic name="x" size={20} /></button>
      </div>
      <div className="rf-scan__bottom">
        {state === 'starting' && <div className="rf-scan__starting"><Spinner /> Kamera açılır…</div>}
        {state === 'error' && (
          <div className="rf-scan__err"><Ic name="camera-off" size={17} /> Kameraya icazə verilmədi. Barkodu əl ilə yaza bilərsən.</div>
        )}
        {bottom}
        {manual ? (
          <div className="rf-scan__manual">
            <input
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') submit(); }}
              inputMode="numeric"
              placeholder="Barkod (məs. 4690388111250)"
              aria-label="Barkod"
            />
            <button type="button" onClick={submit}>Yoxla</button>
          </div>
        ) : (
          <button type="button" onClick={() => setManual(true)} className="rf-scan__type"><Ic name="keyboard" size={15} /> Barkodu əl ilə yaz</button>
        )}
      </div>
    </div>
  );
}

/** Tapılan hədiyyə: təbrik, konfetti, kassada göstəriləcək birdəfəlik QR */
function GiftSheet({ claim, drop, branch, brand, onClose }: { claim: Claim; drop: Drop; branch: FlyerBranch; brand: FlyerBrand; onClose: () => void }) {
  const current = useFlyerState().claims.find((c) => c.code === claim.code) ?? claim;
  const qr = useQr(`GIFT1|${branch.code}|${claim.code}|${drop.product.barcode}`, '#14101f', 560);
  return (
    <Sheet onClose={onClose} full title={<span className="rf-row-gap"><Ic name="gift" size={18} className="rf-amber" /> Gizli məhsul</span>}>
      <Confetti colors={[brand.theme.primary, brand.theme.accent, '#fbbf24', '#ffffff']} />
      <div className="rf-gift">
        <div className="rf-gift__eyebrow">Təbriklər!</div>
        <h2>Gizli məhsulu tapdın 🎉</h2>
        <div className="rf-gift__product">
          <div className="rf-gift__img"><ProductImage product={drop.product} compact /></div>
          <div>
            <div className="rf-gift__name">{prettyName(drop.product.name)}</div>
            <div className="rf-gift__price"><b>Pulsuz</b> <s className="rf-tab">{money(drop.product.oldPrice)}</s></div>
          </div>
        </div>
        {current.redeemedAt ? (
          <div className="rf-gift__done">
            <Ic name="circle-check" size={40} />
            <div className="rf-gift__done-title">Kassada təhvil verilib</div>
            <div>Nuş olsun! Növbəti gizli məhsulu da qaçırma.</div>
          </div>
        ) : (
          <>
            <div className="rf-gift__qr">{qr ? <img src={qr} alt="Hədiyyə QR" /> : <div className="rf-skel" />}</div>
            <div className="rf-label rf-mt-3">Hədiyyə kodu</div>
            <div className="rf-gift__code rf-tab">{claim.code}</div>
            <p className="rf-gift__note">Məhsulu kassaya apar və bu QR-ı göstər — kassir pulsuz təhvil verəcək. QR yalnız bir dəfə işləyir.</p>
          </>
        )}
        <div className="rf-gift__where">{brand.name} · {branch.name} filialı</div>
      </div>
    </Sheet>
  );
}

function Confetti({ colors }: { colors: string[] }) {
  const [pieces] = useState(() =>
    Array.from({ length: 36 }, (_, i) => ({
      left: Math.random() * 100,
      size: 6 + Math.random() * 7,
      dur: 2.2 + Math.random() * 1.8,
      delay: Math.random() * 0.6,
      color: colors[i % colors.length],
      round: Math.random() < 0.4
    }))
  );
  return (
    <div className="rf-confetti" aria-hidden="true">
      {pieces.map((p, i) => (
        <span
          key={i}
          style={{
            left: `${p.left}%`,
            width: p.size,
            height: p.size * (p.round ? 1 : 0.5),
            background: p.color,
            borderRadius: p.round ? 999 : 2,
            animationDuration: `${p.dur}s`,
            animationDelay: `${p.delay}s`
          }}
        />
      ))}
    </div>
  );
}
