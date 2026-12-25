'use client';

import { useState } from 'react';
import { Select } from '@/components/ui/Select';
import { brandOf, FLYER_PRODUCTS, type FlyerProduct, type HiddenDrop } from '@/data/flyer';
import { dateTime, money, prettyName, uid } from '@/lib/flyer/format';
import { campaignsOf, deleteDrop, dropStats, redeemClaim, saveDrop, useFlyerState } from '@/lib/flyer/store';
import { Ic } from '../icons';
import { ProductImage, Sheet, useFlyerToast } from '../ui';
import { Card, Field, PageHead } from './AdminShell';
import { BranchPicker } from './BranchPicker';

export function HiddenAdmin() {
  const s = useFlyerState();
  const { show, node } = useFlyerToast();
  const [edit, setEdit] = useState<HiddenDrop | null>(null);
  const [code, setCode] = useState('');

  const branchName = (id: string) => {
    const b = s.branches.find((x) => x.id === id);
    return b ? `${brandOf(b.brandId).name} · ${b.name}` : id;
  };
  const products = [...new Map([...campaignsOf(s).flatMap((c) => [...c.products]).reverse(), ...FLYER_PRODUCTS].map((p) => [p.barcode, p])).values()];
  // skaner QR-ın bütün mətnini yaza bilər: "GIFT1|filial|G-1234|barkod"
  const typed = (code.trim().split('|')[2] ?? code).trim().toLowerCase();
  const claim = typed ? s.claims.find((c) => c.code.toLowerCase() === typed) : undefined;
  const claimDrop = claim && s.drops.find((d) => d.id === claim.dropId);

  const create = () => setEdit({ id: uid('drop-'), product: FLYER_PRODUCTS[0], clue: '', limit: 10, branchIds: s.branches.map((b) => b.id), active: true, createdAt: Date.now() });
  const exists = !!edit && s.drops.some((d) => d.id === edit.id);

  return (
    <>
      <PageHead title="Gizli məhsul" sub="Müştəri ipucuna görə rəflərdə barkodları skan edir; düzgün məhsulu tapan kassadan pulsuz götürür">
        <button type="button" className="ra-btn" onClick={create}><Ic name="plus" size={17} /> Yeni gizli məhsul</button>
      </PageHead>

      <Card className="is-pad ra-gap">
        <div className="ra-b rf-row-gap"><Ic name="scan-line" size={17} /> Kassa yoxlaması</div>
        <p className="ra-text">Müştərinin hədiyyə QR-ını oxudun və ya kodu yazın (məs. G-1234).</p>
        <input className="ra-input is-code" value={code} onChange={(e) => setCode(e.target.value)} placeholder="Hədiyyə kodu" aria-label="Hədiyyə kodu" />
        {typed && !claim && <div className="rf-error">Belə kod tapılmadı</div>}
        {claim && claimDrop && (
          <div className="ra-claim">
            <div className="ra-claim__img"><ProductImage product={claimDrop.product} compact /></div>
            <div className="ra-claim__txt"><b>{prettyName(claimDrop.product.name)}</b><div className="ra-small">{claim.code} · {branchName(claim.branchId)} · tapılıb {dateTime(claim.t)}</div></div>
            {claim.redeemedAt
              ? <span className="ra-okline"><Ic name="circle-check" size={16} /> Təhvil verilib {dateTime(claim.redeemedAt)}</span>
              : <button type="button" className="ra-btn" onClick={() => { redeemClaim(claim.code); show('Hədiyyə təhvil verildi'); }}><Ic name="gift" size={16} /> Pulsuz təhvil ver</button>}
          </div>
        )}
      </Card>

      <div className="ra-stack is-lg">
        {s.drops.map((d) => {
          const claims = s.claims.filter((c) => c.dropId === d.id).sort((a, b) => b.t - a.t);
          return (
            <Card key={d.id} className="is-clip">
              <div className="ra-drop">
                <div className="ra-drop__img"><ProductImage product={d.product} compact /></div>
                <div className="ra-drop__txt">
                  <div className="rf-row-gap"><b className="ra-drop__name">{prettyName(d.product.name)}</b><span className={`ra-badge ${d.active ? 'is-green' : 'is-gray'}`}>{d.active ? 'Aktiv' : 'Dayandırılıb'}</span></div>
                  <div className="ra-mono">{d.product.barcode} · dəyəri {money(d.product.oldPrice)} · filial başına {d.limit} hədiyyə</div>
                  <div className="ra-clue"><Ic name="lightbulb" size={15} /> {d.clue || <i>İpucu yazılmayıb</i>}</div>
                </div>
                <div className="rf-row-gap">
                  <button type="button" className="ra-btn is-ghost" onClick={() => saveDrop({ ...d, active: !d.active })}>{d.active ? 'Dayandır' : 'Aktivləşdir'}</button>
                  <button type="button" className="ra-btn is-ghost" aria-label="Redaktə" onClick={() => setEdit(d)}><Ic name="pencil" size={16} /></button>
                </div>
              </div>
              <div className="ra-drop__cols">
                <div>
                  <div className="ra-drop__h">Filiallar üzrə</div>
                  <ul className="ra-drop__branches">
                    {d.branchIds.map((id) => {
                      const st = dropStats(d, id, s);
                      return (
                        <li key={id}>
                          <div><span className="ra-cut">{branchName(id)}</span><span className="rf-tab"><b>{st.claimed}</b>/{st.limit} tapılıb · {claims.filter((c) => c.branchId === id && c.redeemedAt).length} təhvil</span></div>
                          <span className="ra-bar is-amber"><i style={{ width: `${Math.min(100, (st.claimed / Math.max(1, st.limit)) * 100)}%` }} /></span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
                <div>
                  <div className="ra-drop__h">Son tapanlar</div>
                  {!claims.length && <div className="ra-text">Hələ heç kim tapmayıb</div>}
                  <ul className="ra-drop__claims">
                    {claims.slice(0, 30).map((c) => (
                      <li key={c.code + c.deviceId}>
                        <code>{c.code}</code>
                        <span className="ra-cut">{branchName(c.branchId)}</span>
                        <span>{dateTime(c.t)}</span>
                        {c.redeemedAt ? <Ic name="circle-check" size={16} className="ra-green" /> : <button type="button" className="ra-mini" onClick={() => redeemClaim(c.code)}>Təhvil ver</button>}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </Card>
          );
        })}
        {!s.drops.length && <Card className="ra-none">Hələ gizli məhsul yoxdur</Card>}
      </div>

      {edit && (
        <Sheet onClose={() => setEdit(null)} wide title={exists ? 'Gizli məhsulu redaktə et' : 'Yeni gizli məhsul'}>
          <DropForm
            initial={edit}
            products={products}
            exists={exists}
            onSave={(d) => { saveDrop(d); setEdit(null); show('Yadda saxlanıldı'); }}
            onDelete={() => { if (window.confirm('Gizli məhsul silinsin?')) { deleteDrop(edit.id); setEdit(null); } }}
          />
        </Sheet>
      )}
      {node}
    </>
  );
}

interface FormProps { initial: HiddenDrop; products: readonly FlyerProduct[]; exists: boolean; onSave: (d: HiddenDrop) => void; onDelete: () => void }

function DropForm({ initial, products, exists, onSave, onDelete }: FormProps) {
  const [d, setD] = useState(initial);
  const [limit, setLimit] = useState(String(initial.limit));
  const n = parseInt(limit, 10);
  const valid = d.clue.trim().length > 5 && n > 0 && d.branchIds.length > 0;
  return (
    <div className="ra-form">
      <Field label="Gizlədilən məhsul" hint="Müştəri bu barkodu skan edəndə qazanır.">
        <Select aria-label="Gizlədilən məhsul" value={d.product.barcode} onChange={(v) => setD({ ...d, product: products.find((p) => p.barcode === v) ?? d.product })} options={products.map((p) => ({ value: p.barcode, label: `${prettyName(p.name)} — ${p.barcode}` }))} />
      </Field>
      <Field label="İpucu">
        <textarea className="ra-input is-area" rows={3} value={d.clue} onChange={(e) => setD({ ...d, clue: e.target.value })} placeholder="məs. Bu məhsulu hər gün almasaq da, ayda ən azı bir dəfə alırıq…" />
      </Field>
      <div className="ra-short"><Field label="Filial başına hədiyyə sayı"><input className="ra-input" type="number" min={1} value={limit} onChange={(e) => setLimit(e.target.value)} /></Field></div>
      <div>
        <div className="ra-field__label">Filiallar ({d.branchIds.length})</div>
        <BranchPicker value={d.branchIds} onChange={(branchIds) => setD({ ...d, branchIds })} />
      </div>
      <div className="ra-form__foot">
        {exists && <button type="button" className="ra-btn is-danger" aria-label="Sil" onClick={onDelete}><Ic name="trash-2" size={16} /></button>}
        <button type="button" className="ra-btn is-wide" disabled={!valid} onClick={() => onSave({ ...d, limit: n, clue: d.clue.trim() })}>Yadda saxla</button>
      </div>
    </div>
  );
}
