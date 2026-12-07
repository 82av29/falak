import { useRef, useState } from 'react';
import type { Book, SpineStyle } from './db';
import { Sheet } from './ui';
import { PATTERNS, spineStyle } from './spines';
import { fileToDataUrl, toHex } from './util';

export default function SpineSheet({ book, onApply, onClose }: { book: Book; onApply: (s: SpineStyle) => void; onClose: () => void }) {
  const [d, setD] = useState<SpineStyle>(book.spine || { mode: 'auto' });
  const file = useRef<HTMLInputElement>(null);
  const preview: Book = { ...book, spine: d };
  const base = toHex(book.color);
  const coverStyle = book.cover ? { backgroundImage: `url(${book.cover})`, backgroundSize: 'cover' } : { background: base, color: book.ink };
  const opt = (m: SpineStyle['mode'], t: string, s: string) => (
    <div className={'spopt' + (d.mode === m ? ' on' : '')} onClick={() => (m === 'image' ? file.current?.click() : setD({ ...d, mode: m, pattern: d.pattern ?? 1 }))}>
      <b>{t}</b>
      <span>{s}</span>
    </div>
  );
  return (
    <Sheet onClose={onClose} tall>
      <h3>كعب الكتاب</h3>
      <div className="sppre">
        <div className="bk" style={{ ...coverStyle, width: 100, height: 140 }}>{!book.cover && <b dir="auto">{book.title}</b>}</div>
        <div className="sp" style={{ ...spineStyle(preview), width: 38, height: 140 }}>
          <i />
          <span>{book.title}</span>
          <i />
        </div>
      </div>
      <div className="spopts">
        {opt('auto', 'تلقائي', 'من ألوان الغلاف')}
        {opt('pattern', 'المعرض', 'أنماط جاهزة')}
        {opt('image', 'صورتي', 'من جهازك')}
      </div>
      <input
        ref={file}
        type="file"
        accept="image/*"
        hidden
        onChange={async (e) => {
          const f = e.target.files?.[0];
          if (f) setD({ mode: 'image', image: await fileToDataUrl(f, 400, 0.8) });
          e.target.value = '';
        }}
      />
      {d.mode === 'pattern' && (
        <>
          <div className="lab">أنماط المعرض</div>
          <div className="gal">
            {PATTERNS.map((p, i) => (
              <span key={i} className={d.pattern === i ? 'on' : ''} style={{ background: p(base) }} onClick={() => setD({ mode: 'pattern', pattern: i })} />
            ))}
          </div>
        </>
      )}
      <button className="primary wide" style={{ marginTop: 20 }} onClick={() => { onApply(d); onClose(); }}>تطبيق</button>
    </Sheet>
  );
}
