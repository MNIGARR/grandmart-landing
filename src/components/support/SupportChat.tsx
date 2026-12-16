'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type FormEvent } from 'react';
import { useToast } from '@/components/providers/ToastProvider';
import { useUI } from '@/components/providers/UIProvider';
import { ProductImage } from '@/components/ui/ProductImage';
import { ASSISTANT_TEXT as T, VOICES } from '@/data/assistant';
import { MASCOT_PROFILES } from '@/data/mascots';
import { productsOf } from '@/data/products';
import { useCartActions } from '@/hooks/useCartActions';
import { answer, priceOf, type Reply } from '@/lib/assistant';
import { money } from '@/lib/format';
import { getMascot, MASCOT_CHANGE, MASCOT_PICK, MASCOTS, ORDER, type MascotId } from '@/lib/mascot';

type Message = { key: number } & ({ mine: true; text: string } | ({ mine: false; who: MascotId } & Reply));

/** Maskotun duruş kadr dəstindəki başının yeri (320x360 kadr daxilində) */
const HEAD: Record<MascotId, [number, number]> = { oglan: [134, 70], qiz: [170, 72], robot: [161, 62] };
const HEAD_BOX = 130;

function Avatar({ who, size }: { who: MascotId; size: number }) {
  const s = size / HEAD_BOX;
  const [x, y] = HEAD[who];
  const style: CSSProperties = {
    width: size,
    height: size,
    backgroundImage: `url(${MASCOTS[who].sheets}/${MASCOTS[who].idle?.file ?? 'idle'}.webp)`,
    backgroundSize: `${320 * 8 * s}px auto`,
    backgroundPosition: `${size / 2 - x * s}px ${size / 2 - y * s}px`
  };
  return <span className="help__avatar" style={style} aria-hidden="true" />;
}

const subscribeMascot = (onChange: () => void) => {
  window.addEventListener(MASCOT_CHANGE, onChange);
  return () => window.removeEventListener(MASCOT_CHANGE, onChange);
};

/** Sağ aşağı küncdəki dəstək çatı: maskot-köməkçi büdcəyə və istəyə görə məhsul təklif edir. */
export function SupportChat() {
  const pathname = usePathname();
  const who = useSyncExternalStore<MascotId>(subscribeMascot, getMascot, () => 'oglan');
  const { openProduct } = useUI();
  const { add, commit } = useCartActions();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState('');
  const [typing, setTyping] = useState(false);
  const logRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const fabRef = useRef<HTMLButtonElement>(null);
  const nextKey = useRef(0);
  const timer = useRef(0);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  useEffect(() => {
    // toxunuş ekranında klaviatura özbaşına açılmasın
    if (open && window.matchMedia('(pointer: fine)').matches) inputRef.current?.focus();
  }, [open]);

  useEffect(() => {
    const log = logRef.current;
    if (!log) return;
    // yeni cavabın əvvəli görünsün; istifadəçi mesajında və "yazır…" anında sona sürüşür
    const last = log.querySelector<HTMLElement>('.help__msg:last-of-type');
    log.scrollTop = !typing && messages.at(-1)?.mine === false && last ? last.offsetTop - 8 : log.scrollHeight;
  }, [messages, typing, open]);

  if (pathname === '/oyun') return null;

  const name = MASCOT_PROFILES[who].name;
  const lastPick = messages.findLast((m): m is Message & { mine: false } => !m.mine && !!m.query);

  const send = (raw: string) => {
    const text = raw.trim();
    if (!text || typing) return;
    const reply = answer(text, who, lastPick);
    setMessages((m) => [...m, { key: nextKey.current++, mine: true, text }]);
    setDraft('');
    setTyping(true);
    timer.current = window.setTimeout(() => {
      setTyping(false);
      setMessages((m) => [...m, { key: nextKey.current++, mine: false, who, ...reply }]);
    }, 550);
  };

  const close = () => {
    setOpen(false);
    fabRef.current?.focus();
  };

  const addAll = (ids: string[]) => {
    ids.forEach((id) => commit(id, true));
    toast(T.addedAll(ids.length), 'success', '✓');
  };

  return (
    <div className={open ? 'help is-open' : 'help'}>
      {open && (
        <section className="help__panel" id="helpPanel" aria-label={T.title(name)} onKeyDown={(e) => { if (e.key === 'Escape') close(); }}>
          <header className="help__head">
            <Avatar who={who} size={44} />
            <div className="help__who">
              <h2>{T.title(name)}</h2>
              <p>{T.subtitle}</p>
            </div>
            {ORDER.filter((id) => id !== who).map((id) => (
              <button key={id} type="button" className="help__switch" title={MASCOT_PROFILES[id].name} aria-label={T.switchTo(MASCOT_PROFILES[id].name)}
                onClick={() => window.dispatchEvent(new CustomEvent(MASCOT_PICK, { detail: id }))}>
                <Avatar who={id} size={28} />
              </button>
            ))}
            <button type="button" className="help__close" onClick={close} aria-label={T.close}>×</button>
          </header>

          <div className="help__log" ref={logRef} role="log" aria-live="polite">
            <div className="help__msg">
              <p className="help__bubble">{VOICES[who].hello}</p>
            </div>
            {messages.map((m) => m.mine ? (
              <div key={m.key} className="help__msg help__msg--mine"><p className="help__bubble">{m.text}</p></div>
            ) : (
              <div key={m.key} className="help__msg">
                <p className="help__bubble"><strong>{MASCOT_PROFILES[m.who].name}</strong>{m.text}</p>
                {m.ids.length > 0 && (
                  <ul className="help__items">
                    {productsOf(m.ids).map((p) => (
                      <li key={p.id}>
                        <button type="button" className="help__product" onClick={() => openProduct(p.id)}>
                          <span className="help__img"><ProductImage product={p} size={52} /></span>
                          <span className="help__name">{p.name}<small>{p.size}</small></span>
                          <span className="help__price">{money(p.price)}{p.old && <s>{money(p.old)}</s>}</span>
                        </button>
                        <button type="button" className="help__add" aria-label={T.add(p.name)}
                          onClick={(e) => add(p.id, { from: e.currentTarget.parentElement?.querySelector('.pimg'), size: 52 })}>+</button>
                      </li>
                    ))}
                  </ul>
                )}
                {m.note && <p className="help__note">{m.note}</p>}
                {m.ids.length > 1 && <button type="button" className="help__all" onClick={() => addAll(m.ids)}>{T.addAll(money(priceOf(m.ids)))}</button>}
                {m.link && <Link className="help__link" href="/musteri-xidmetleri" onClick={close}>{T.service} ›</Link>}
              </div>
            ))}
            {typing && <p className="help__typing"><span className="sr-only">{T.typing}</span><i /><i /><i /></p>}
          </div>

          <div className="help__chips">
            {(lastPick ? [T.more, ...T.chips] : T.chips).map((c) => (
              <button key={c} type="button" onClick={() => send(c)}>{c}</button>
            ))}
          </div>

          <form className="help__form" onSubmit={(e: FormEvent) => { e.preventDefault(); send(draft); }}>
            <input ref={inputRef} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={T.placeholder} aria-label={T.inputLabel} maxLength={200} enterKeyHint="send" autoComplete="off" />
            <button type="submit" disabled={!draft.trim() || typing} aria-label={T.send}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h13M12 5l7 7-7 7" /></svg>
            </button>
          </form>
        </section>
      )}

      <button ref={fabRef} type="button" className="help__fab" aria-expanded={open} aria-controls={open ? 'helpPanel' : undefined} aria-label={open ? T.close : T.open} onClick={() => (open ? close() : setOpen(true))}>
        <Avatar who={who} size={52} />
        <span>{T.fab}</span>
      </button>
    </div>
  );
}
