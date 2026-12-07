import { useState } from 'react';
import { Sheet } from './ui';
import { Ic } from './icons';
import { Hit, searchBook, cfiCompare } from './search';
import { ar } from './util';

type Props = { book: any; curIndex: number; curCfi: string; onGo: (cfi: string) => void; onClose: () => void };

export default function SearchSheet({ book, curIndex, curCfi, onGo, onClose }: Props) {
  const [q, setQ] = useState('');
  const [loose, setLoose] = useState(true);
  const [safe, setSafe] = useState(true);
  const [hits, setHits] = useState<Hit[] | null>(null);
  const [prog, setProg] = useState('');
  const [reveal, setReveal] = useState(false);

  const run = async () => {
    if (!q.trim()) return;
    setHits(null);
    setReveal(false);
    const r = await searchBook(book, q, loose, (i, n) => setProg(ar(Math.round((i / n) * 100)) + '٪'));
    setProg('');
    setHits(r);
  };

  const after = (h: Hit) => h.index > curIndex || (h.index === curIndex && cfiCompare(h.cfi, curCfi) > 0);
  const visible = hits ? hits.filter((h) => !safe || reveal || !after(h)) : [];
  const hidden = hits ? hits.filter((h) => safe && !reveal && after(h)).length : 0;

  return (
    <Sheet onClose={onClose} tall>
      <h3>البحث في الكتاب</h3>
      <div className="sfield">
        <Ic n="search" s={20} />
        <input autoFocus value={q} placeholder="ابحث…" onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && run()} />
        <button onClick={run}>بحث</button>
      </div>
      <div className="chips2">
        <span className={loose ? 'on' : ''} onClick={() => setLoose(!loose)}>بدون تشكيل {loose && '✓'}</span>
        <span className={safe ? 'on' : ''} onClick={() => setSafe(!safe)}>آمن من الحرق {safe && '✓'}</span>
      </div>
      {prog && <div className="muted">جارٍ البحث… {prog}</div>}
      {hits && <div className="muted" style={{ margin: '12px 0 8px' }}>{ar(visible.length)} نتيجة {safe && !reveal ? 'حتى مكانك' : ''}</div>}
      <div className="hits">
        {visible.map((h, i) => (
          <div key={i} className="hit" onClick={() => { onGo(h.cfi); onClose(); }}>
            …{h.before}
            <mark>{h.match}</mark>
            {h.after}…
          </div>
        ))}
        {hidden > 0 && (
          <div className="sealed">
            <Ic n="eye" s={22} />
            <div>
              <b>{ar(hidden)} نتائج لاحقة مخفية</b>
              <div className="muted">بعد مكانك الحالي، لا نكشف الأحداث القادمة</div>
            </div>
            <button onClick={() => setReveal(true)}>اكشفها</button>
          </div>
        )}
        {hits && hits.length === 0 && <div className="muted">لا توجد نتائج</div>}
      </div>
    </Sheet>
  );
}
