/* eslint-disable @next/next/no-img-element -- şəkillər kiçik webp/png-dir və ya data:/blob: ünvanıdır, optimizasiya lazım deyil */
'use client';

import { useEffect, useRef, useState, type ClipboardEvent, type KeyboardEvent } from 'react';
import { OZIO } from '@/data/brand';
import { branchUrlPath, type FlyerBranch, type FlyerBrand, type FlyerCampaign } from '@/data/flyer';
import { downloadUrl, qrCard } from '@/lib/flyer/canvas';
import { money } from '@/lib/flyer/format';
import {
  convertPoints, lookupOzio, pointsFor, randomId, referralStats, registerReferral, scanReferral, sendOtp, useFlyerState, verifyOtp,
  type OzioAccount
} from '@/lib/flyer/store';
import { formatLocal, isMobile } from '@/lib/ozio';
import { Ic, type IconName } from './icons';
import { OzioMark, Sheet, Spinner, useQr, type ShowToast } from './ui';

type Step = 'intro' | 'phone' | 'notfound' | 'otp' | 'done';

const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const storeLink = () => (isIos() ? OZIO.ios : OZIO.android);

/** Yazılan nömrədən yerli 9 rəqəm: +994 yapışdırılanda atılır, əvvəldəki 0 silinir */
function phoneDigits(raw: string) {
  let d = raw.replace(/\D/g, '');
  if (d.length > 9 && d.startsWith('994')) d = d.slice(3);
  return d.replace(/^0/, '').slice(0, 9);
}
const maskPhone = (d: string) => `+994 ${d.slice(0, 2)} *** ** ${d.slice(7, 9)}`;
export const referralLink = (branchId: string, code: string) => `${location.origin}${branchUrlPath(branchId)}?ref=${code}`;

function HowStep({ n, icon, title, text }: { n: number; icon: IconName; title: string; text: string }) {
  return (
    <li className="rf-how">
      <span className="rf-how__ico">
        <Ic name={icon} size={20} />
        <span className="rf-how__n">{n}</span>
      </span>
      <span>
        <span className="rf-how__title">{title}</span>
        <span className="rf-how__text">{text}</span>
      </span>
    </li>
  );
}

interface Props {
  onClose: () => void;
  branch: FlyerBranch;
  brand: FlyerBrand;
  campaign: FlyerCampaign;
  toast: ShowToast;
}

/** "Ozio ilə xal qazan": Ozio nömrəsi → SMS kodu → şəxsi xal QR-ı */
export function CashbackSheet({ onClose, branch, brand, campaign, toast }: Props) {
  const { myRefs, settings } = useFlyerState();
  const myCode = myRefs[branch.id];
  const [step, setStep] = useState<Step>(() => (myCode ? 'done' : 'intro'));
  const [digits, setDigits] = useState('');
  const [busy, setBusy] = useState(false);
  const [account, setAccount] = useState<OzioAccount | null>(null);
  const [sms, setSms] = useState<{ code: string; id: number } | null>(null);
  const [otp, setOtp] = useState('');
  const [otpError, setOtpError] = useState(false);
  const [wait, setWait] = useState(0);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  // SMS bildirişi 10 saniyədən sonra itir (animasiya söndürülübsə də)
  useEffect(() => {
    if (!sms) return;
    const t = setTimeout(() => setSms((s) => (s?.id === sms.id ? null : s)), 10_000);
    return () => clearTimeout(t);
  }, [sms]);

  const phone = `+994${digits}`;
  const valid = isMobile(digits);

  const sendCode = async () => {
    if (!valid || busy) return;
    setBusy(true);
    const acc = await lookupOzio(phone);
    if (!acc) {
      setBusy(false);
      setStep('notfound');
      return;
    }
    setAccount(acc);
    const code = await sendOtp(phone);
    setBusy(false);
    setStep('otp');
    setWait(59);
    setTimeout(() => setSms({ code, id: Date.now() }), 1200);
  };

  const resend = async () => {
    if (wait > 0) return;
    const code = await sendOtp(phone);
    setWait(59);
    setSms({ code, id: Date.now() });
  };

  const check = async (code: string) => {
    if (!account) return;
    setBusy(true);
    const ok = await verifyOtp(phone, code);
    setBusy(false);
    if (!ok) {
      setOtpError(true);
      setOtp('');
      return;
    }
    setSms(null);
    registerReferral(account, branch.id, campaign.id);
    setStep('done');
    toast('Ozio hesabınız təsdiqləndi');
  };

  const back = () => setStep(step === 'otp' || step === 'notfound' ? 'phone' : 'intro');

  return (
    <>
      <Sheet
        onClose={onClose}
        full={step === 'done'}
        title={
          <span className="rf-row-gap">
            {step !== 'intro' && step !== 'done' && (
              <button type="button" onClick={back} className="rf-back" aria-label="Geri"><Ic name="arrow-left" size={18} /></button>
            )}
            <OzioMark className="rf-fs-20" />
            <span className="rf-muted">·</span>
            <span>Xal topla</span>
          </span>
        }
      >
        {step === 'intro' && (
          <div className="rf-pad">
            <div className="rf-ozio-hero">
              <i />
              <div className="rf-ozio-hero__k">Hər yeni skan üçün</div>
              <div className="rf-ozio-hero__v rf-tab">+{settings.pointsPerScan} xal</div>
              <div className="rf-ozio-hero__s">{settings.pointsPerAzn} xal = 1 ₼ Ozio balansı</div>
            </div>
            <ol className="rf-how-list">
              <HowStep n={1} icon="phone" title="Ozio nömrənizi yazın" text="Ozio tətbiqində istifadə etdiyiniz nömrə." />
              <HowStep n={2} icon="message-square" title="SMS kodu ilə təsdiqləyin" text="Kod Ozio-dan gəlir." />
              <HowStep
                n={3}
                icon="qr-code"
                title="Şəxsi QR kodunuzu paylaşın"
                text={`Dostlarınız skan etdikcə xal yığılır, xalları Ozio balansına köçürürsünüz. ${brand.name} ${branch.name} endirimləri açılır.`}
              />
            </ol>
            <button type="button" onClick={() => setStep('phone')} className="rf-btn rf-btn--ozio rf-btn--xl">Ozio nömrəmlə davam et</button>
            <p className="rf-note">Davam etməklə Ozio-nun istifadə şərtlərini qəbul edirsiniz.</p>
          </div>
        )}

        {step === 'phone' && (
          <div className="rf-pad rf-pad--top">
            <h2 className="rf-h2">Mobil nömrəniz</h2>
            <p className="rf-sub">Ozio hesabınıza bağlı nömrəni daxil edin.</p>
            <label className={`rf-phone${digits ? ' is-filled' : ''}`}>
              <span className="rf-phone__cc"><span className="emoji" aria-hidden="true">🇦🇿</span> +994</span>
              <input
                autoFocus
                inputMode="numeric"
                autoComplete="tel-national"
                aria-label="Mobil nömrə"
                value={formatLocal(digits)}
                onChange={(e) => setDigits(phoneDigits(e.target.value))}
                onKeyDown={(e) => { if (e.key === 'Enter') void sendCode(); }}
                placeholder="50 123 45 67"
                className="rf-tab"
              />
            </label>
            {digits.length === 9 && !valid && <div className="rf-error">Operator kodu yanlışdır</div>}
            <button type="button" disabled={!valid || busy} onClick={() => void sendCode()} className="rf-btn rf-btn--ozio rf-btn--xl">
              {busy ? <><Spinner /> Ozio hesabı yoxlanılır…</> : 'Kod göndər'}
            </button>
            <div className="rf-safe"><Ic name="shield-check" size={14} /> Nömrəniz yalnız təsdiq üçün istifadə olunur</div>
          </div>
        )}

        {step === 'notfound' && (
          <div className="rf-pad rf-center">
            <div className="rf-badge-ico is-rose"><Ic name="user-x" size={28} /></div>
            <h2 className="rf-h2 rf-mt-4">Ozio hesabı tapılmadı</h2>
            <p className="rf-sub">
              <b>{phone.replace('+994', '+994 ')}</b> nömrəsi ilə Ozio-da qeydiyyat yoxdur. Əvvəlcə Ozio tətbiqində qeydiyyatdan keçin.
            </p>
            <a href={storeLink()} target="_blank" rel="noreferrer" className="rf-btn rf-btn--ozio rf-btn--xl">
              <Ic name="smartphone" size={18} /> Ozio-nu yüklə
            </a>
            <button type="button" onClick={() => setStep('phone')} className="rf-btn rf-btn--text-ozio">Başqa nömrə yaz</button>
          </div>
        )}

        {step === 'otp' && account && (
          <div className="rf-pad rf-pad--top">
            <h2 className="rf-h2">Salam, {account.maskedName}</h2>
            <p className="rf-sub">Ozio təsdiq kodunu <b>{maskPhone(digits)}</b> nömrəsinə göndərdik.</p>
            <OtpInput
              value={otp}
              error={otpError}
              disabled={busy}
              onChange={(v) => {
                setOtpError(false);
                setOtp(v);
                if (v.length === 4) void check(v);
              }}
            />
            {otpError && <div className="rf-error rf-center">Kod yanlışdır, yenidən yoxlayın</div>}
            {busy && <div className="rf-checking"><Spinner size={15} /> Yoxlanılır…</div>}
            <div className="rf-resend">
              {wait > 0
                ? <span>Kodu yenidən göndər: <b className="rf-tab">0:{String(wait).padStart(2, '0')}</b></span>
                : <button type="button" onClick={() => void resend()}>Kodu yenidən göndər</button>}
            </div>
          </div>
        )}

        {step === 'done' && myCode && <MyQr code={myCode} branch={branch} brand={brand} campaign={campaign} toast={toast} />}
      </Sheet>

      {sms && (
        <button
          key={sms.id}
          type="button"
          className="rf-sms rf-anim-sms"
          onClick={() => {
            setOtp(sms.code);
            setSms(null);
            void check(sms.code);
          }}
          onAnimationEnd={() => setSms(null)}
        >
          <span className="rf-sms__ico"><Ic name="message-square" size={18} /></span>
          <span className="rf-sms__body">
            <span className="rf-sms__top"><span>MESAJLAR · OZIO</span><span>indi</span></span>
            <span className="rf-sms__text">Ozio təsdiq kodunuz: <b>{sms.code}</b>. Kodu heç kimlə paylaşmayın.</span>
            <span className="rf-sms__tap">Toxunun — kodu avtomatik daxil et</span>
          </span>
        </button>
      )}
    </>
  );
}

/** 4 xanalı SMS kodu: avtomatik növbəti xanaya keçir, yapışdırma və Backspace dəstəklənir */
function OtpInput({ value, onChange, error, disabled }: { value: string; onChange: (v: string) => void; error: boolean; disabled: boolean }) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const cells = [0, 1, 2, 3].map((i) => value[i] ?? '');
  const len = useRef(value.length);
  useEffect(() => { len.current = value.length; });

  useEffect(() => {
    const t = setTimeout(() => refs.current[Math.min(len.current, 3)]?.focus(), 250);
    return () => clearTimeout(t);
  }, []);
  useEffect(() => { if (error) refs.current[0]?.focus(); }, [error]);

  const put = (i: number, raw: string) => {
    let v = raw.replace(/\D/g, '');
    if (!v) return;
    // dolu xanada yeni rəqəm: köhnəni əvəz et
    if (cells[i] && v.length === 2) v = v.startsWith(cells[i]) ? v.slice(1) : v.slice(0, 1);
    if (v.length > 1) {
      const next = (value.slice(0, i) + v).slice(0, 4);
      onChange(next);
      refs.current[Math.min(next.length, 3)]?.focus();
      return;
    }
    const arr = cells.slice();
    arr[i] = v;
    onChange(arr.join('').slice(0, 4));
    if (i < 3) refs.current[i + 1]?.focus();
    else refs.current[i]?.blur();
  };

  const onKey = (i: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace') {
      e.preventDefault();
      if (cells[i]) onChange(value.slice(0, i) + value.slice(i + 1));
      else if (i > 0) {
        onChange(value.slice(0, i - 1));
        refs.current[i - 1]?.focus();
      }
    } else if (e.key === 'ArrowLeft' && i > 0) refs.current[i - 1]?.focus();
    else if (e.key === 'ArrowRight' && i < 3) refs.current[i + 1]?.focus();
  };

  return (
    <div className={`rf-otp${error ? ' is-error' : ''}`}>
      {cells.map((c, i) => (
        <input
          key={i}
          ref={(el) => { refs.current[i] = el; }}
          value={c}
          disabled={disabled}
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete={i === 0 ? 'one-time-code' : 'off'}
          maxLength={4}
          aria-label={`Kodun ${i + 1}-ci rəqəmi`}
          onFocus={(e) => e.target.select()}
          onChange={(e) => put(i, e.target.value)}
          onKeyDown={(e) => onKey(i, e)}
          onPaste={(e: ClipboardEvent<HTMLInputElement>) => { e.preventDefault(); put(i, e.clipboardData.getData('text')); }}
          className={`rf-tab${c ? ' is-filled' : ''}`}
        />
      ))}
    </div>
  );
}

function Action({ onClick, icon, label }: { onClick: () => void; icon: IconName; label: string }) {
  return (
    <button type="button" onClick={onClick} className="rf-qr-action">
      <Ic name={icon} size={19} /> {label}
    </button>
  );
}

/** Şəxsi xal QR-ı: skan sayı, balans, Ozio-ya köçürmə, paylaşma */
function MyQr({ code, branch, brand, campaign, toast }: { code: string; branch: FlyerBranch; brand: FlyerBrand; campaign: FlyerCampaign; toast: ShowToast }) {
  const s = useFlyerState();
  const { settings } = s;
  const link = referralLink(branch.id, code);
  const qr = useQr(link, '#b0103f', 640);
  const stats = referralStats(code, s);
  const ref = s.referrals.find((r) => r.code === code);
  const pts = ref ? pointsFor(ref.phone, s) : { converted: 0, balance: stats.points, aznValue: stats.points / settings.pointsPerAzn };
  const per = settings.pointsPerAzn;
  const canConvert = pts.balance >= per;
  const [copied, setCopied] = useState(false);
  const [converting, setConverting] = useState(false);

  const convert = async () => {
    if (!ref || !canConvert || converting) return;
    setConverting(true);
    const c = await convertPoints(ref.phone);
    setConverting(false);
    if (c) toast(`${c.points} xal → ${money(c.azn)} Ozio balansına köçürüldü`);
  };

  const copy = async () => {
    try { await navigator.clipboard.writeText(link); } catch { /* icazə yoxdur */ }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const share = async () => {
    if (!navigator.share) return copy();
    try {
      await navigator.share({ title: `${brand.name} endirimləri`, text: `${brand.name} ${branch.name} endirimləri — bu linklə bax:`, url: link });
    } catch { /* paylaşma ləğv edildi */ }
  };

  const save = async () => {
    if (!qr) return;
    const png = await qrCard({
      qr,
      logo: brand.logo,
      title: `${brand.name} endirimləri`,
      subtitle: `${branch.name} filialı · Ozio xal`,
      code,
      color: '#ee2562',
      footer: 'Kameranı QR-a tut və endirimləri gör'
    });
    downloadUrl(png, `ozio-xal-${code}.png`);
  };

  /** Demo: başqa cihazlardan gələn dost skanlarını təqlid edir */
  const simulate = (n: number) => {
    let ok = 0;
    for (let i = 0; i < n; i++) if (scanReferral(code, branch.id, campaign.id, `sim-${randomId()}`) === 'ok') ok++;
    if (ok) toast(`${ok} dost skanı qəbul olundu: +${ok * settings.pointsPerScan} xal`);
  };

  return (
    <div className="rf-pad">
      <div className="rf-myqr">
        <div className="rf-myqr__top">
          <OzioMark light className="rf-fs-22" />
          <div className="rf-myqr__brand">
            <img src={brand.logo} alt="" />
            {brand.name} · {branch.name}
          </div>
        </div>
        <div className="rf-myqr__label">Sənin xal QR-ın{ref ? ` · ${ref.name.split(' ')[0]}` : ''}</div>
        <div className="rf-myqr__card">
          {qr ? <img src={qr} alt="Xal QR" /> : <div className="rf-skel" />}
          <div className="rf-myqr__code">{code}</div>
        </div>
        <div className="rf-myqr__stats">
          <div>
            <div className="rf-myqr__k"><Ic name="users" size={13} /> Skan sayı</div>
            <div className="rf-myqr__v rf-tab">{stats.ok}</div>
          </div>
          <div>
            <div className="rf-myqr__k">Xal balansı</div>
            <div className="rf-myqr__v rf-tab">{pts.balance} <small>≈ {money(pts.aznValue)}</small></div>
          </div>
        </div>
        <div className="rf-myqr__convert">
          <button type="button" onClick={() => void convert()} disabled={!canConvert || converting}>
            {converting ? <Spinner size={16} /> : <Ic name="coins" size={16} />}
            {canConvert
              ? `${Math.floor(pts.balance / per) * per} xal → ${money(Math.floor(pts.balance / per))} Ozio balansına köçür`
              : `Köçürmək üçün ${per - (pts.balance % per)} xal qalıb`}
          </button>
          {pts.converted > 0 && <div className="rf-myqr__done">İndiyədək köçürülüb: {pts.converted} xal · {money(pts.converted / per)}</div>}
        </div>
      </div>

      <div className="rf-qr-actions">
        <Action onClick={() => void share()} icon="share-2" label="Paylaş" />
        <Action onClick={() => void save()} icon="download" label="Yüklə" />
        <Action onClick={() => void copy()} icon={copied ? 'check' : 'copy'} label={copied ? 'Kopyalandı' : 'Linki kopyala'} />
      </div>

      <div className="rf-rules">
        <div className="rf-rules__title"><Ic name="shield-check" size={15} /> Qaydalar</div>
        Hər <b>unikal cihazdan</b> edilən ilk skan üçün <b>+{settings.pointsPerScan} xal</b> yazılır. Eyni cihazdan təkrar skanlar və öz QR-ınızı skan etmək sayılmır. {per} xal = 1 ₼ — xalları istədiyiniz vaxt Ozio balansına köçürürsünüz.
      </div>

      <div className="rf-demo">
        <button type="button" onClick={() => simulate(1)}><Ic name="wand-sparkles" size={14} /> Demo: 1 dost skanı</button>
        <button type="button" onClick={() => simulate(50)}><Ic name="wand-sparkles" size={14} /> Demo: 50 dost skanı</button>
      </div>
    </div>
  );
}
