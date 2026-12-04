'use client';

import { useCallback } from 'react';
import { useShop } from '@/components/providers/ShopProvider';
import { useToast } from '@/components/providers/ToastProvider';
import { PRODUCT_BY_ID } from '@/data/products';
import { TEXT } from '@/data/text';
import { prefersReducedMotion } from '@/hooks/useReducedMotion';
import { flyToCart } from '@/lib/fly';

export interface AddOptions {
  /** Uçuşun başladığı element (və ya onun ölçüsü) */
  from?: Element | null;
  rect?: DOMRect | null;
  size?: number;
  /** true olarsa "səbətə əlavə olundu" bildirişi göstərilmir */
  quiet?: boolean;
}

/** Səbətə əlavə (arabaya uçuş animasiyası ilə) və miqdar əməliyyatları */
export function useCartActions() {
  const { addUnit, removeUnit } = useShop();
  const toast = useToast();

  /** Animasiyasız: dərhal səbətə yazır */
  const commit = useCallback((id: string, quiet = false) => {
    addUnit(id);
    if (!quiet) toast(TEXT.toast.added(PRODUCT_BY_ID[id].name), 'success', '✓');
  }, [addUnit, toast]);

  const add = useCallback((id: string, { from = null, rect = null, size, quiet = false }: AddOptions = {}) => {
    const r = rect ?? from?.getBoundingClientRect() ?? null;
    const visible = r && r.bottom > 0 && r.top < window.innerHeight && r.width > 0;
    const barHidden = document.getElementById('cartBar')?.classList.contains('is-hidden');
    if (prefersReducedMotion() || barHidden || !r || !visible) {
      commit(id, quiet);
      return;
    }
    const px = size ?? (from ? parseFloat(getComputedStyle(from).fontSize) || 64 : 64);
    flyToCart(PRODUCT_BY_ID[id].img, r, px, () => commit(id, quiet));
  }, [commit]);

  const decrease = useCallback((id: string, qtyAfter: number) => {
    removeUnit(id);
    if (qtyAfter === 0) toast(TEXT.toast.removed(PRODUCT_BY_ID[id].name), 'info', '✓');
  }, [removeUnit, toast]);

  return { add, commit, decrease };
}
