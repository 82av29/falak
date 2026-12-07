import { useState } from 'react';
import { Sheet, Seg } from './ui';
import { Ic } from './icons';
import { Note } from './db';
import { ar } from './util';

export type Chapter = { label: string; start: number; href: string; steps?: number };

type Props = {
  chapters: Chapter[];
  cur: number;
  curSteps?: { S: number; T: number } | null;
  notes: Note[];
  tab: number;
  onGoHref: (href: string) => void;
  onGoCfi: (cfi: string) => void;
  onGoPct: (p: number) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
};

export default function ChaptersSheet(p: Props) {
  const [tab, setTab] = useState(p.tab);
  const [goto, setGoto] = useState(false);
  const [val, setVal] = useState('');
  const bms = p.notes.filter((n) => n.kind === 'bm');
  const hls = p.notes.filter((n) => n.kind !== 'bm');

  return (
    <Sheet onClose={p.onClose} tall>
      <h3>الفهرس</h3>
      <Seg opts={['الفصول', 'العلامات ' + ar(bms.length), 'التظليلات ' + ar(hls.length)]} on={tab} set={setTab} />
      <div className="tocl">
        {tab === 0 && p.chapters.length === 0 && <div className="muted">لا توجد فصول في هذا الكتاب</div>}
        {tab === 0 &&
          p.chapters.map((c, i) => {
            const st = i < p.cur ? 'done' : i === p.cur ? 'cur' : '';
            return (
              <div key={i} className={'tocr ' + st} onClick={() => { p.onGoHref(c.href); p.onClose(); }}>
                <span className="tn">{st === 'done' ? <Ic n="check" s={16} /> : ar(i + 1)}</span>
                <div className="tt">
                  <div>{c.label}</div>
                  {st === 'cur' && p.curSteps && <div className="tl"><div style={{ width: (p.curSteps.S / p.curSteps.T) * 100 + '%' }} /></div>}
                </div>
                {c.steps ? <span className="muted">{ar(c.steps)} خطوة</span> : null}
              </div>
            );
          })}
        {tab === 1 && bms.length === 0 && <div className="muted">لا توجد علامات. اضغط أيقونة العلامة في الأعلى.</div>}
        {tab === 1 &&
          bms.map((n) => (
            <div key={n.id} className="tocr" onClick={() => { p.onGoCfi(n.cfi); p.onClose(); }}>
              <span className="tn"><Ic n="bm" s={16} fill /></span>
              <div className="tt">{n.text}</div>
              <button className="x" onClick={(e) => { e.stopPropagation(); p.onDelete(n.id); }}><Ic n="close" s={16} /></button>
            </div>
          ))}
        {tab === 2 && hls.length === 0 && <div className="muted">لا توجد تظليلات بعد. حدّد نصًا أثناء القراءة.</div>}
        {tab === 2 &&
          hls.map((n) => (
            <div key={n.id} className="tocr" onClick={() => { p.onGoCfi(n.cfi); p.onClose(); }}>
              <span className="dot" style={{ background: n.kind === 'ref' ? 'transparent' : n.color, border: n.kind === 'ref' ? '2px dotted var(--accent)' : 'none' }} />
              <div className="tt">
                <div className="clamp2">{n.text}</div>
                {n.note && <div className="muted">{n.note}</div>}
              </div>
              <button className="x" onClick={(e) => { e.stopPropagation(); p.onDelete(n.id); }}><Ic n="close" s={16} /></button>
            </div>
          ))}
      </div>
      {tab === 0 && (
        <div className="gotor">
          {!goto ? (
            <button className="ghost wide" onClick={() => setGoto(true)}>انتقل إلى نسبة من الكتاب</button>
          ) : (
            <div className="sfield">
              <input type="number" min={0} max={100} autoFocus placeholder="٠ – ١٠٠" value={val} onChange={(e) => setVal(e.target.value)} />
              <button onClick={() => { const n = Math.max(0, Math.min(100, +val)); p.onGoPct(n / 100); p.onClose(); }}>اذهب</button>
            </div>
          )}
        </div>
      )}
    </Sheet>
  );
}
