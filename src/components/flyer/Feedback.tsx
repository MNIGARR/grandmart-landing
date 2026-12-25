/* eslint-disable @next/next/no-img-element -- şəkillər kiçik webp/png-dir və ya data:/blob: ünvanıdır, optimizasiya lazım deyil */
'use client';

import { useEffect, useRef, useState } from 'react';
import type { FlyerBranch, FlyerBrand } from '@/data/flyer';
import { saveFile, shrinkImage } from '@/lib/flyer/files';
import { uid } from '@/lib/flyer/format';
import { submitFeedback, type Attachment } from '@/lib/flyer/store';
import { Ic } from './icons';
import { Sheet, Spinner } from './ui';

const LABELS = ['', 'Çox pis', 'Pis', 'Normal', 'Yaxşı', 'Əla'];
const MAX_FILES = 3;
const MAX_VIDEO = 50 * 1024 * 1024;

interface Picked { id: string; file: File; kind: 'image' | 'video'; url: string }

/** "Mağazadan razısınız?": 1–5 ulduz, qeyd, ən çox 3 şəkil/video */
export function FeedbackSheet({ onClose, branch, brand }: { onClose: () => void; branch: FlyerBranch; brand: FlyerBrand }) {
  const [rating, setRating] = useState(0);
  const [note, setNote] = useState('');
  const [files, setFiles] = useState<Picked[]>([]);
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  // bağlananda önizləmə linkləri yaddaşdan silinir
  const urls = useRef<string[]>([]);
  useEffect(() => { urls.current = files.map((f) => f.url); }, [files]);
  useEffect(() => () => urls.current.forEach((u) => URL.revokeObjectURL(u)), []);

  const add = (list: FileList | null) => {
    setError('');
    const next = [...files];
    for (const file of Array.from(list ?? [])) {
      const kind = file.type.startsWith('video/') ? 'video' : file.type.startsWith('image/') ? 'image' : null;
      if (!kind) { setError('Yalnız şəkil və ya video əlavə etmək olar'); continue; }
      if (kind === 'video' && file.size > MAX_VIDEO) { setError('Video 50 MB-dan böyük olmamalıdır'); continue; }
      if (next.length >= MAX_FILES) { setError(`Ən çox ${MAX_FILES} fayl`); break; }
      next.push({ id: uid('f'), file, kind, url: URL.createObjectURL(file) });
    }
    setFiles(next);
    if (input.current) input.current.value = '';
  };

  const remove = (id: string) => {
    setFiles((list) => {
      const f = list.find((x) => x.id === id);
      if (f) URL.revokeObjectURL(f.url);
      return list.filter((x) => x.id !== id);
    });
  };

  const send = async () => {
    if (!rating || sending) return;
    setSending(true);
    try {
      const attachments: Attachment[] = [];
      for (const f of files) {
        const key = `fb:${uid()}`;
        await saveFile(key, f.kind === 'image' ? await shrinkImage(f.file, 1600) : f.file);
        attachments.push({ key, kind: f.kind, name: f.file.name, size: f.file.size });
      }
      await submitFeedback({ branchId: branch.id, rating, note: note.trim(), attachments });
      setSent(true);
    } catch {
      setError('Göndərmək alınmadı, yenidən cəhd edin');
    } finally {
      setSending(false);
    }
  };

  const brandBtn = { background: brand.theme.primary, color: brand.theme.primaryInk };

  return (
    <Sheet onClose={onClose} title="Rəyiniz">
      {sent ? (
        <div className="rf-thanks">
          <Ic name="circle-check" size={52} />
          <h3>Təşəkkür edirik!</h3>
          <p>Rəyiniz {brand.name} {branch.name} komandasına çatdı.</p>
          <button type="button" onClick={onClose} className="rf-btn" style={brandBtn}>Bağla</button>
        </div>
      ) : (
        <div className="rf-pad rf-pad--safe">
          <p className="rf-fb__q">{brand.name} {branch.name} filialından nə dərəcədə razısınız?</p>
          <div className="rf-stars" role="radiogroup" aria-label="Qiymət">
            {[1, 2, 3, 4, 5].map((n) => (
              <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} ulduz`} onClick={() => setRating(n)}>
                <Ic name="star" size={40} strokeWidth={1.6} className={n <= rating ? 'is-on' : undefined} />
              </button>
            ))}
          </div>
          <div className="rf-stars__label">{LABELS[rating]}</div>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value.slice(0, 1000))}
            rows={4}
            placeholder="Qeydiniz (istəyə görə)"
            aria-label="Qeydiniz"
            className="rf-textarea"
          />
          <div className="rf-files">
            {files.map((f) => (
              <div key={f.id} className="rf-file">
                {f.kind === 'image' ? <img src={f.url} alt="" /> : <video src={f.url} muted playsInline />}
                {f.kind === 'video' && <Ic name="play" size={18} className="rf-file__play" />}
                <button type="button" onClick={() => remove(f.id)} aria-label="Sil"><Ic name="x" size={13} /></button>
              </div>
            ))}
            {files.length < MAX_FILES && (
              <button type="button" onClick={() => input.current?.click()} className="rf-file-add">
                <Ic name="image-plus" size={20} /> Şəkil / video
              </button>
            )}
            <input ref={input} type="file" accept="image/*,video/*" multiple hidden onChange={(e) => add(e.target.files)} />
          </div>
          {error && <div className="rf-error">{error}</div>}
          <button type="button" onClick={() => void send()} disabled={!rating || sending} className="rf-btn rf-btn--xl" style={brandBtn}>
            {sending && <Spinner />} {rating ? 'Göndər' : 'Əvvəlcə ulduz seçin'}
          </button>
        </div>
      )}
    </Sheet>
  );
}
