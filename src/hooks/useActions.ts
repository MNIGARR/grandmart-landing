'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useCallback } from 'react';
import { useUI } from '@/components/providers/UIProvider';
import { prefersReducedMotion } from '@/hooks/useReducedMotion';
import { categoryHref } from '@/lib/catalog';
import { HOME } from '@/lib/nav';
import type { ActionId, CategoryId } from '@/types';

/** Hero, kampaniya və 3D mağaza düymələrinin ortaq naviqasiya məntiqi */
export function useActions() {
  const router = useRouter();
  const pathname = usePathname();
  const { openCart } = useUI();

  /** Ana səhifədə bölməyə sürüşdürür; başqa səhifədədirsə əvvəl ana səhifəyə qayıdır */
  const scrollToSection = useCallback((id: string) => {
    if (pathname !== HOME) {
      router.push(`${HOME}#${id}`);
      return;
    }
    document.getElementById(id)?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
  }, [pathname, router]);

  const run = useCallback((action: ActionId) => {
    switch (action) {
      case 'virtual': return scrollToSection('virtual');
      case 'catalog': return router.push(categoryHref('all'));
      case 'deals': return scrollToSection('kampaniyalar');
      case 'loyalty': return scrollToSection('loyalliq');
      case 'b2b': return scrollToSection('b2b');
      case 'sale': return router.push('/endirimler');
      case 'cart': return openCart();
      default:
        if (action.startsWith('cat:')) router.push(categoryHref(action.slice(4) as CategoryId));
    }
  }, [openCart, router, scrollToSection]);

  return { run, scrollToSection };
}
