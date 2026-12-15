'use client';

import dynamic from 'next/dynamic';
import { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { MascotAR } from '@/components/home/MascotAR';
import { Dialog } from '@/components/ui/Dialog';
import { CAMERA_TEXT as T } from '@/data/camera';
import type { MascotId } from '@/lib/mascot';

/** kamera rejiminin kodu yalnız düyməyə basanda yüklənir: səhifəyə girənlərin çoxu onu açmır */
const CameraStudio = dynamic(() => import('./CameraStudio'), { loading: () => <p className="camera__loading">{T.starting}</p> });

/**
 * "Maskotla şəkil çək" düyməsi və tam ekran kamera pəncərəsi (komikslər və oyun səhifələrində).
 * Pəncərə <body>-yə çəkilir (portal): düymənin durduğu blokun stilləri (məs. .game__card p, .camera-promo .btn) ona keçməsin.
 */
export function CameraButton({ className = 'btn btn--primary' }: { className?: string }) {
  const [open, setOpen] = useState(false);
  /** "Otağında gör": çəkiliş pəncərəsi bağlanır (kamera boşalır), əvəzinə 3D / AR pəncərəsi açılır */
  const [ar, setAr] = useState<MascotId | null>(null);
  const btn = useRef<HTMLButtonElement>(null);
  // pəncərə DOM-dan silinəndə brauzer fokusu özü qaytarmır: klaviatura istifadəçisi düymənin yanında qalsın
  const close = () => { setOpen(false); btn.current?.focus(); };
  return (
    <>
      <button ref={btn} className={className} type="button" onClick={() => setOpen(true)} aria-haspopup="dialog">
        <svg className="camera__ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.4" /></svg>
        {T.open}
      </button>
      {open && createPortal(
        <Dialog open onClose={close} className="camera" labelledBy="cameraTitle">
          <CameraStudio onClose={close} onAR={(id) => { close(); setAr(id); }} />
        </Dialog>,
        document.body
      )}
      {ar && createPortal(<MascotAR id={ar} onClose={() => setAr(null)} />, document.body)}
    </>
  );
}
