'use client';

import { useState } from 'react';
import { resetDemo, saveSettings, useFlyerState } from '@/lib/flyer/store';
import { Ic } from '../icons';
import { useFlyerToast } from '../ui';
import { Card, Field, PageHead } from './AdminShell';

export function SettingsPage() {
  const { settings } = useFlyerState();
  const { show, node } = useFlyerToast();
  const [perScan, setPerScan] = useState(String(settings.pointsPerScan));
  const [perAzn, setPerAzn] = useState(String(settings.pointsPerAzn));
  const [link, setLink] = useState(settings.ozioLink);

  const save = () => {
    const a = parseInt(perScan, 10);
    const b = parseInt(perAzn, 10);
    const next = {
      pointsPerScan: Number.isFinite(a) && a >= 0 ? a : settings.pointsPerScan,
      pointsPerAzn: Number.isFinite(b) && b > 0 ? b : settings.pointsPerAzn,
      ozioLink: link.trim()
    };
    // yanlış yazılan dəyər sahədə qalmasın – real saxlanan göstərilir
    setPerScan(String(next.pointsPerScan));
    setPerAzn(String(next.pointsPerAzn));
    if (/^\s*(javascript|data|vbscript):/i.test(next.ozioLink)) return show('Link düzgün deyil', 'err');
    saveSettings(next);
    show('Yadda saxlanıldı');
  };

  const reset = () => {
    if (!window.confirm('Bütün demo məlumatları sıfırlansın?')) return;
    resetDemo();
    setPerScan('1');
    setPerAzn('100');
    setLink('');
    show('Demo sıfırlandı');
  };

  return (
    <>
      <PageHead title="Ayarlar" />
      <div className="ra-settings">
        <Card className="is-pad">
          <div className="ra-b ra-mb">Ozio xal</div>
          <div className="ra-grid2">
            <Field label="Şəxsi QR-ın hər skanı üçün xal">
              <input className="ra-input" value={perScan} onChange={(e) => setPerScan(e.target.value)} inputMode="numeric" />
            </Field>
            <Field label="Neçə xal = 1 ₼ Ozio balansı">
              <input className="ra-input" value={perAzn} onChange={(e) => setPerAzn(e.target.value)} inputMode="numeric" />
            </Field>
          </div>
          <div className="rf-mt-4">
            <Field
              label="“Ozio-da sifariş et” linki"
              hint="Boş qalsa: Android-də real Ozio tətbiqi açılır (com.cinbala, yüklü deyilsə Play Store), iPhone-da App Store səhifəsi. Ozio komandası URL scheme / universal link versə bura yazın — iPhone-da da birbaşa açılacaq."
            >
              <input className="ra-input" value={link} onChange={(e) => setLink(e.target.value)} placeholder="ozio://cart  və ya  https://…" />
            </Field>
          </div>
          <button type="button" className="ra-btn ra-mt" onClick={save}>Yadda saxla</button>
        </Card>
        <Card className="is-pad">
          <div className="ra-b">Demo haqqında</div>
          <ul className="ra-about">
            <li>Server yoxdur: kampaniyalar, səbət, referallar bu brauzerin yaddaşında (localStorage + IndexedDB) saxlanılır.</li>
            <li>Statistikadakı tarixçə nümunə məlumatdır; sizin bu brauzerdəki hərəkətləriniz onun üstünə əlavə olunur.</li>
            <li>Ozio API simulyasiyadır: istənilən düzgün nömrə Ozio hesabı sayılır, <b>0000</b> ilə bitən nömrələr “tapılmadı” verir. SMS kodu ekranda bildiriş kimi görünür.</li>
            <li>Kassa QR formatı: <code>KASSA1|filial|səbət|barkod*say,…</code></li>
          </ul>
          <button type="button" className="ra-btn is-danger ra-mt" onClick={reset}><Ic name="rotate-ccw" size={16} /> Demonu sıfırla</button>
        </Card>
      </div>
      {node}
    </>
  );
}
