/* Rəyə əlavə olunan şəkil/videolar localStorage-a sığmır – brauzerin IndexedDB bazasında saxlanılır */

const DB = 'jurnal-files';
const STORE = 'files';
let dbPromise: Promise<IDBDatabase> | undefined;

const done = <T,>(req: IDBRequest<T> | IDBTransaction) =>
  new Promise<T>((resolve, reject) => {
    if ('oncomplete' in req) {
      req.oncomplete = () => resolve(undefined as T);
      req.onabort = req.onerror = () => reject(req.error);
    } else {
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    }
  });

function db(): Promise<IDBDatabase> {
  if (!dbPromise) {
    const open = indexedDB.open(DB, 1);
    open.onupgradeneeded = () => open.result.createObjectStore(STORE);
    dbPromise = done(open);
    dbPromise.then((d) => { d.onclose = () => { dbPromise = undefined; }; }, () => { dbPromise = undefined; });
  }
  return dbPromise;
}

export async function saveFile(key: string, blob: Blob): Promise<void> {
  const tx = (await db()).transaction(STORE, 'readwrite');
  tx.objectStore(STORE).put(blob, key);
  await done(tx);
}

export async function loadFile(key: string): Promise<Blob | undefined> {
  const tx = (await db()).transaction(STORE, 'readonly');
  return done<Blob | undefined>(tx.objectStore(STORE).get(key));
}

/** Açar → blob: ünvanı (hər fayl üçün bir dəfə yaradılır) */
const urls = new Map<string, string>();

export async function fileUrl(key: string): Promise<string | null> {
  const ready = urls.get(key);
  if (ready) return ready;
  const blob = await loadFile(key);
  if (!blob) return null;
  const url = urls.get(key) ?? URL.createObjectURL(blob);
  urls.set(key, url);
  return url;
}

export async function deleteFile(key: string): Promise<void> {
  const tx = (await db()).transaction(STORE, 'readwrite');
  tx.objectStore(STORE).delete(key);
  await done(tx);
  const url = urls.get(key);
  if (url) URL.revokeObjectURL(url);
  urls.delete(key);
}

/** Böyük şəkli ən çox `max` piksellik JPEG-ə kiçildir (ağ fonda) */
export async function shrinkImage(file: Blob, max = 1600): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * k);
  c.height = Math.round(bmp.height * k);
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close();
  return new Promise((resolve, reject) => c.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob'))), 'image/jpeg', 0.85));
}
