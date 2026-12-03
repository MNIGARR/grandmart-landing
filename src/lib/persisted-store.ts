import { readStorage, writeStorage } from '@/lib/storage';

/**
 * localStorage ilə sinxron kiçik "xarici store" (useSyncExternalStore üçün).
 * Server və hidrasiya zamanı `fallback` göstərilir, sonra brauzerdəki saxlanmış dəyər gəlir –
 * beləliklə SSR ilə uyğunsuzluq olmur və effekt daxilində setState lazım gəlmir.
 */
export function createPersistedStore<T>(key: string, fallback: T, sanitize: (raw: unknown) => T) {
  let cache: T = fallback;
  let loaded = false;
  const listeners = new Set<() => void>();
  const emit = () => listeners.forEach((l) => l());

  const load = () => {
    if (loaded) return;
    loaded = true;
    cache = sanitize(readStorage<unknown>(key, fallback));
  };

  return {
    subscribe(listener: () => void) {
      listeners.add(listener);
      // başqa tabda dəyişəndə yenidən oxu
      const onStorage = (e: StorageEvent) => {
        if (e.key?.endsWith(`:${key}`)) { loaded = false; emit(); }
      };
      window.addEventListener('storage', onStorage);
      return () => {
        listeners.delete(listener);
        window.removeEventListener('storage', onStorage);
      };
    },
    getSnapshot(): T {
      load();
      return cache;
    },
    getServerSnapshot: (): T => fallback,
    set(updater: (prev: T) => T) {
      load();
      cache = updater(cache);
      writeStorage(key, cache);
      emit();
    }
  };
}
