import type { Category } from '@/types';

export const CATEGORIES: readonly Category[] = [
  { id: 'produce', name: 'Meyvə-Tərəvəz', icon: '🥬' },
  { id: 'dairy', name: 'Ət və Süd', icon: '🥩' },
  { id: 'grocery', name: 'Qida', icon: '🥫' },
  { id: 'drinks', name: 'İçkilər', icon: '🥤' },
  { id: 'home', name: 'Ev və Təmizlik', icon: '🧽' },
  { id: 'care', name: 'Şəxsi Baxım', icon: '🧴' }
];

export const CATEGORY_BY_ID: Record<string, Category> = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]));
