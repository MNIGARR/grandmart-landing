'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { TEXT } from '@/data/text';

interface DialogProps {
  open: boolean;
  onClose: () => void;
  className: string;
  labelledBy: string;
  children: ReactNode;
}

/** Yerli <dialog> üzərində modal: Esc, fokus tələsi və arxa fon brauzer tərəfindən idarə olunur */
export function Dialog({ open, onClose, className, labelledBy, children }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dlg = ref.current;
    if (!dlg) return;
    if (open && !dlg.open) dlg.showModal();
    else if (!open && dlg.open) dlg.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className={className}
      aria-labelledby={labelledBy}
      onClose={onClose}
      onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}
    >
      {open ? children : null}
    </dialog>
  );
}

export function CloseButton({ onClick, className = 'dialog-close' }: { onClick: () => void; className?: string }) {
  return (
    <button className={className} type="button" onClick={onClick} aria-label={TEXT.ui.close}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
        <path d="M6 6l12 12M18 6 6 18" />
      </svg>
    </button>
  );
}
