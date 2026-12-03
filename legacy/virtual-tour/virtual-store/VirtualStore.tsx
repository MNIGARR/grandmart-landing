'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useShop } from '@/components/providers/ShopProvider';
import { useToast } from '@/components/providers/ToastProvider';
import { CART_CLEARED_EVENT } from '@/components/shop/CartSheet';
import { BRAND } from '@/data/brand';
import { PRODUCT_BY_ID } from '@/data/products';
import { TEXT } from '@/data/text';
import { QUEST_IDS, VIRTUAL_STOPS } from '@/data/virtual-store';
import { useActions } from '@/hooks/useActions';
import { useCartActions } from '@/hooks/useCartActions';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { money } from '@/lib/format';
import type { SceneController } from './scene';

const V = TEXT.virtual;

const sum = (ids: readonly string[], f: (id: string) => number) => ids.reduce((s, id) => s + f(id), 0);
const price = (id: string) => PRODUCT_BY_ID[id].price;
const saving = (id: string) => (PRODUCT_BY_ID[id].old ?? price(id)) - price(id);
const QUEST_SAVING = money(sum(QUEST_IDS, saving));

const noopSubscribe = () => () => {};
const detectWebGL = (): boolean => {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch {
    return false;
  }
};

/**
 * Virtual mağaza: scroll ilə idarə olunan 3D tur.
 * three.js və səhnə kodu yalnız bölməyə yaxınlaşanda yüklənir; ekrandan çıxanda render dayanır.
 * WebGL yoxdursa və ya yükləmə uğursuz olarsa, mesaj göstərilir və sayt normal işləyir.
 */
export function VirtualStore() {
  const reduced = useReducedMotion();
  const { run } = useActions();
  const { commit } = useCartActions();
  const { cart } = useShop();
  const toast = useToast();
  // tapşırığın vəziyyəti real səbətdən oxunur
  const collected = QUEST_IDS.filter((id) => cart.includes(id));
  const missing = QUEST_IDS.filter((id) => !cart.includes(id));
  const collectedKey = collected.join();
  /** 3D-də uçuşda olan məhsullar (ikinci klik təkrar əlavə etməsin) */
  const pending = useRef(new Set<string>());

  const trackRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLElement>(null);
  const hintRef = useRef<HTMLDivElement>(null);
  const ctl = useRef<SceneController | null>(null);
  const visible = useRef(false);

  const webgl = useSyncExternalStore(noopSubscribe, detectWebGL, () => true);
  const [ready, setReady] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [stop, setStop] = useState(0);
  const [started, setStarted] = useState(false);

  // Səhnənin callback-ləri həmişə ən son versiyaya baxsın (səhnə bir dəfə qurulur)
  const latest = useRef({ commit, reduced });
  useEffect(() => { latest.current = { commit, reduced }; });

  // Bölməyə yaxınlaşanda yüklə (900px əvvəl)
  useEffect(() => {
    const el = document.getElementById('virtual');
    if (!el) return;
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { setStarted(true); io.disconnect(); } }, { rootMargin: '900px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Ekrandan çıxanda render dayansın
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const io = new IntersectionObserver((es) => {
      visible.current = es.some((e) => e.isIntersecting);
      ctl.current?.setActive(visible.current);
    }, { rootMargin: '80px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!started) return;
    if (!webgl) return;
    let cancelled = false;
    let scene: SceneController | null = null;
    import('./scene')
      .then(({ createScene }) => {
        if (cancelled || !canvasRef.current || !stageRef.current || !trackRef.current || !tipRef.current) return;
        scene = createScene({
          stage: stageRef.current,
          canvas: canvasRef.current,
          track: trackRef.current,
          tip: tipRef.current,
          stops: VIRTUAL_STOPS,
          priceTag: (id) => ({ name: PRODUCT_BY_ID[id].name, price: money(price(id)), old: money(PRODUCT_BY_ID[id].old ?? price(id)) }),
          fillTip: (el, id, mode) => {
            const p = PRODUCT_BY_ID[id];
            el.replaceChildren();
            el.append(p.name);
            const price = document.createElement('b');
            price.textContent = money(p.price);
            const hint = document.createElement('i');
            hint.textContent = V.tip[mode];
            el.append(price, hint);
          },
          onAdd: (id) => { pending.current.delete(id); latest.current.commit(id, false); },
          onStop: setStop,
          onProgress: (p) => { if (barRef.current) barRef.current.style.transform = `scaleX(${p.toFixed(4)})`; hintRef.current?.classList.toggle('is-gone', p > 0.02); },
          reduced: () => latest.current.reduced
        });
        ctl.current = scene;
        scene.setActive(visible.current);
        if (latest.current.reduced) scene.renderOnce();
        setReady(true);
      })
      .catch(() => { if (!cancelled) setLoadFailed(true); });
    return () => { cancelled = true; scene?.dispose(); ctl.current = null; };
  }, [started, webgl]);

  useEffect(() => {
    if (ready) ctl.current?.setCollected(collectedKey ? collectedKey.split(',') : []);
  }, [ready, collectedKey]);

  const take = (id: string) => {
    if (!ctl.current) { commit(id, false); return; }
    if (pending.current.has(id)) return;
    pending.current.add(id);
    ctl.current.add(id);
  };
  const takeAll = () => {
    missing.forEach((id) => commit(id, true));
    toast(V.allAdded, 'success', '✓');
  };

  // Sifariş tamamlananda 3D araba da boşalsın
  useEffect(() => {
    const clear = () => ctl.current?.clearCart();
    window.addEventListener(CART_CLEARED_EVENT, clear);
    return () => window.removeEventListener(CART_CLEARED_EVENT, clear);
  }, []);

  const goTo = useCallback((i: number) => {
    if (ctl.current) ctl.current.goTo(i);
    else trackRef.current?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
  }, [reduced]);

  const failed = loadFailed || !webgl;
  const current = VIRTUAL_STOPS[stop];

  return (
    <section id="virtual" className={failed ? 'section vs vs--off' : 'section vs'} aria-labelledby="vsTitle">
      <div className="container">
        <div className="section__head">
          <div>
            <span className="eyebrow">{V.eyebrow}</span>
            <h2 id="vsTitle">{V.title}</h2>
            <p>{V.lead(QUEST_IDS.length, QUEST_SAVING)}</p>
          </div>
        </div>
      </div>
        <div className="vs__track" ref={trackRef}>
          <div className="vs__stage" ref={stageRef}>
            <canvas ref={canvasRef} role="img" aria-label={V.canvasLabel} />

            <div className={`vs__loading${ready ? ' is-done' : ''}`} role="status">
              {!failed && <span className="vs__spin" aria-hidden="true" />}
              <span>{failed ? V.fail : V.loading}</span>
            </div>

            <div className="vs__top">
              <ol className="vs__stops" aria-label={V.stopsLabel}>
                {VIRTUAL_STOPS.map((s, i) => (
                  <li key={s.title}>
                    <button type="button" aria-current={i === stop} onClick={() => goTo(i)}>{i + 1}. {s.title}</button>
                  </li>
                ))}
              </ol>
              <a className="vs__skip" href="#katalog"><span>{V.skip}</span> <span aria-hidden="true">→</span></a>
            </div>

            <div className="vs__cap" aria-live="polite">
              <div className="vs__quest">
                <span>{V.quest} <b>{V.progress(collected.length, QUEST_IDS.length)}</b></span>
                <span className="vs__saved">{V.saved(money(sum(collected, saving)))}</span>
              </div>
              <div className="vs__meter" aria-hidden="true"><i style={{ transform: `scaleX(${collected.length / QUEST_IDS.length})` }} /></div>

              <h3>{current.ids.length === 0 && !missing.length ? V.done : current.title}</h3>
              {current.text && <p>{current.text}</p>}

              {current.ids.length > 0 ? (
                <ul className="vs__chips" aria-label={V.chipsLabel}>
                  {current.ids.map((id) => {
                    const p = PRODUCT_BY_ID[id];
                    const has = cart.includes(id);
                    return (
                      <li key={id}>
                        <button type="button" className={has ? 'is-done' : undefined} disabled={has} aria-label={has ? `${p.name} – ${V.inCart}` : TEXT.catalog.addTo(p.name)} onClick={() => take(id)}>
                          {p.name} <b>{money(p.price)}</b> <s>{money(p.old ?? p.price)}</s><i aria-hidden="true">{has ? '✓' : '+'}</i>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <div className="vs__receipt">
                  {collected.length ? (
                    <>
                      <ul>
                        {collected.map((id) => <li key={id}><span>{PRODUCT_BY_ID[id].name}</span><span>{money(price(id))}</span></li>)}
                      </ul>
                      <dl>
                        <div><dt>{V.total}</dt><dd>{money(sum(collected, price))}</dd></div>
                        <div className="is-save"><dt>{V.saving}</dt><dd>{money(sum(collected, saving))}</dd></div>
                        <div><dt>{V.cashback}</dt><dd>{money(sum(collected, price) * BRAND.cashbackRate)}</dd></div>
                      </dl>
                    </>
                  ) : <p>{V.empty}</p>}
                </div>
              )}

              <div className="vs__acts">
                {missing.length > 0 && (
                  <button className="btn btn--ghost" type="button" onClick={takeAll}>{collected.length ? V.addRest(missing.length) : V.addAll}</button>
                )}
                {current.actions.filter((a) => a.action !== 'cart' || collected.length > 0).map((a) => (
                  <button key={a.label} className={`btn ${a.primary ? 'btn--primary' : 'btn--ghost'}`} type="button" onClick={() => run(a.action)}>{a.label}</button>
                ))}
              </div>
            </div>

            <div className="vs__hint" ref={hintRef} aria-hidden="true"><span>{V.hint}</span><i /></div>
            <div className="vs__bar" aria-hidden="true"><i ref={barRef} /></div>
            <div className="vs__tip" ref={tipRef} aria-hidden="true" />
          </div>
        </div>
    </section>
  );
}
