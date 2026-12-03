'use client';

import { useSyncExternalStore } from 'react';

const noopSubscribe = () => () => {};

/**
 * Vaxta/brauzerə bağlı sadə dəyəri (string, number, boolean) hidrasiya uyğunsuzluğu olmadan verir:
 * server və ilk render `fallback` göstərir, sonra brauzerdə real dəyər hesablanır.
 * Diqqət: `compute` hər çağırışda eyni dəyəri qaytarmalıdır (primitiv tip).
 */
export function useClientValue<T extends string | number | boolean>(compute: () => T, fallback: T): T {
  return useSyncExternalStore(noopSubscribe, compute, () => fallback);
}
