'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { prefersReducedMotion } from './useReducedMotion';

/** Bir sıralı karusel: ox düymələri ekrana sığan qədər elementi irəli/geri sürüşdürür; edge kənarda olub-olmadığını bildirir (oxu gizlətmək üçün) */
export function useCarousel<T extends HTMLElement = HTMLUListElement>() {
  const ref = useRef<T>(null);
  const [edge, setEdge] = useState({ start: true, end: false });
  const update = useCallback(() => {
    const el = ref.current;
    if (el) setEdge({ start: el.scrollLeft <= 2, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 2 });
  }, []);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(update); // ilk ölçmə də buradan gəlir
    ro.observe(el);
    return () => ro.disconnect();
  }, [update]);
  const go = (dir: 1 | -1) => ref.current?.scrollBy({ left: dir * ref.current.clientWidth, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  return { ref, edge, go, update };
}
