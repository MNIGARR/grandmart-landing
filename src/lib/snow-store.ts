import { createPersistedStore } from '@/lib/persisted-store';

/** Qar açıqdırmı – başlıqdakı düymə dəyişir, seçim brauzerdə yadda qalır */
export const snowStore = createPersistedStore<boolean>('snow', true, (raw) => raw !== false);
