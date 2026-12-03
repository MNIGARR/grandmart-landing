'use client';

import { useEffect, useRef, type ComponentPropsWithoutRef, type ElementType } from 'react';

type RevealProps<T extends ElementType> = { as?: T } & ComponentPropsWithoutRef<T>;

/** Ekrana girəndə yumşaq peyda olur (motion.css: .reveal). JS olmadıqda məzmun görünməyə davam edir. */
export function Reveal<T extends ElementType = 'div'>({ as, className = '', ...props }: RevealProps<T>) {
  const Tag = (as ?? 'div') as ElementType;
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add('is-visible');
          io.unobserve(e.target);
        }
      }),
      { rootMargin: '0px 0px -8% 0px', threshold: 0.05 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return <Tag ref={ref} className={`reveal ${className}`.trim()} {...props} />;
}
