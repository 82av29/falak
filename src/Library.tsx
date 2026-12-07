import { useRef, useState } from 'react';
import { Book, Settings } from './db';
import { booksCount, hash, pct } from './util';
import { spineStyle } from './spines';
import { Ic } from './icons';
import { Sheet } from './ui';
import SpineSheet from './SpineSheet';
import Stars from './Stars';

type Props = {
  books: Book[];
  settings: Settings;
  busy: string;
  onSettings: (s: Settings) => void;
  onOpen: (id: string) => void;
  onImport: (f: FileList) => void;
  onPdf: () => void;
  patch: (id: string, p: Partial<Book>) => void;
  onDelete: (id: string) => void;
};

function usePress(onTap: () => void, onHold: () => void) {
  const t = useRef<any>(null);
  const held = useRef(false);
  const cancel = () => clearTimeout(t.current);
  return {
    onPointerDown: () => {
      held.current = false;
      t.current = setTimeout(() => {
        held.current = true;
        onHold();
      }, 600);
    },
    onPointerUp: cancel,
    onPointerLeave: cancel,
    onPointerMove: cancel,
    onClick: () => {
      if (!held.current) onTap();
    },
  };
}

function Cover({ b, onOpen, onHold, big }: { b: Book; onOpen: () => void; onHold: () => void; big?: boolean }) {
  const press = usePress(onOpen, onHold);
  const style = b.cover ? { backgroundImage: `url(${b.cover})`, backgroundSize: 'cover' } : { background: b.color, color: b.ink };
  return (
    <div className={'bk' + (big ? ' big' : '')} style={style} {...press}>
      {!b.cover && <b dir="auto">{b.title}</b>}
      {b.favorite && <span className="favm"><Ic n="star" s={14} fill /></span>}
    </div>
  );
}

function Spine({ b, onOpen, onHold }: { b: Book; onOpen: () => void; onHold: () => void }) {
  const press = usePress(onOpen, onHold);
  return (
    <div className="sp" style={{ ...spineStyle(b), width: 30 + (hash(b.id) % 12) }} {...press}>
      <i />
      <span>{b.title}</span>
      <i />
    </div>
  );
}

export default function Library({ books, settings, busy, onSettings, onOpen, onImport, onPdf, patch, onDelete }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [filter, setFilter] = useState<'all' | 'reading' | 'fav' | 'shelves'>('all');
  const [shelfSel, setShelfSel] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [searching, setSearching] = useState(false);
  const [menu, setMenu] = useState(false);
  const [action, setAction] = useState<Book | null>(null);
  const [spineB, setSpineB] = useState<Book | null>(null);
  const [shelfB, setShelfB] = useState<Book | null>(null);
  const [newShelf, setNewShelf] = useState('');

  const shelves = Array.from(new Set(books.map((b) => b.shelf).filter(Boolean))) as string[];
  let list = books;
  if (q.trim()) list = list.filter((b) => (b.title + ' ' + b.author).toLowerCase().includes(q.trim().toLowerCase()));
  if (filter === 'reading') list = list.filter((b) => b.percent > 0 && b.percent < 0.99);
  if (filter === 'fav') list = list.filter((b) => b.favorite);
  if (filter === 'shelves' && shelfSel) list = list.filter((b) => b.shelf === shelfSel);
  const current = [...books].filter((b) => b.lastRead && b.percent < 0.99).sort((a, b) => b.lastRead! - a.lastRead!)[0];
  const rows: Book[][] = [];
  for (let i = 0; i < list.length; i += 8) rows.push(list.slice(i, i + 8));
  const hold = (b: Book) => () => setAction(b);

  return (
    <div className="screen">
      <Stars />
      <div className="head">
        <div>
          <h1>مكتبتي</h1>
          <div className="muted">{booksCount(books.length)}</div>
        </div>
        <div className="hbtns">
          <button className="rb" aria-label="بحث" onClick={() => { setSearching(!searching); setQ(''); }}><Ic n="search" /></button>
          <button className="fab" aria-label="إضافة" onClick={() => setMenu(true)}><Ic n="plus" s={26} /></button>
        </div>
      </div>
      {searching && <input className="qsearch" autoFocus placeholder="ابحث بالعنوان أو المؤلف…" value={q} onChange={(e) => setQ(e.target.value)} />}
      <input ref={input} type="file" multiple accept=".epub,application/epub+zip" hidden onChange={(e) => { if (e.target.files?.length) onImport(e.target.files); e.target.value = ''; }} />
      {busy && <div className="toast">{busy}</div>}

      <div className="fchips">
        {([['all', 'الكل'], ['reading', 'أقرؤه الآن'], ['fav', 'المفضلة'], ['shelves', 'الأرفف']] as const).map(([k, l]) => (
          <span key={k} className={filter === k ? 'on' : ''} onClick={() => { setFilter(k); if (k !== 'shelves') setShelfSel(null); }}>{l}</span>
        ))}
      </div>
      {filter === 'shelves' && (
        <div className="fchips sub">
          {shelves.length === 0 && <span className="muted">لا توجد أرفف. اضغط مطولًا على كتاب لنقله إلى رف.</span>}
          {shelves.map((s) => (
            <span key={s} className={shelfSel === s ? 'on' : ''} onClick={() => setShelfSel(s)}>{s}</span>
          ))}
        </div>
      )}

      {current && filter === 'all' && !q && (
        <div className="continue" onClick={() => onOpen(current.id)}>
          <Cover b={current} big onOpen={() => onOpen(current.id)} onHold={hold(current)} />
          <div className="cinfo">
            <div className="tiny">أكمل القراءة</div>
            <div className="ctitle" dir="auto">{current.title}</div>
            <div className="muted" dir="auto">{current.author}</div>
            <div className="line"><div style={{ width: current.percent * 100 + '%' }} /></div>
            <div className="tiny">{pct(current.percent)} من الكتاب</div>
          </div>
          <span className="play"><Ic n="play" s={22} fill /></span>
        </div>
      )}

      <div className="sechead">
        <h2>كل الكتب</h2>
        <div className="seg">
          <span className={settings.shelf === 'covers' ? 'on' : ''} onClick={() => onSettings({ ...settings, shelf: 'covers' })}>أغلفة</span>
          <span className={settings.shelf === 'spines' ? 'on' : ''} onClick={() => onSettings({ ...settings, shelf: 'spines' })}>كعوب</span>
        </div>
      </div>

      {books.length === 0 && (
        <div className="empty">
          <p>مكتبتك فارغة</p>
          <button className="primary" onClick={() => input.current?.click()}>استيراد ملف EPUB</button>
        </div>
      )}
      {books.length > 0 && list.length === 0 && <div className="empty"><p>لا توجد نتائج</p></div>}

      {settings.shelf === 'covers' ? (
        <div className="grid">{list.map((b) => <Cover key={b.id} b={b} onOpen={() => onOpen(b.id)} onHold={hold(b)} />)}</div>
      ) : (
        <div>
          {rows.map((r, i) => (
            <div key={i}>
              <div className="row">{r.map((b) => <Spine key={b.id} b={b} onOpen={() => onOpen(b.id)} onHold={hold(b)} />)}</div>
              <div className="plank" />
            </div>
          ))}
        </div>
      )}
      {books.length > 0 && <div className="hint">اضغط مطولًا على كتاب لخياراته</div>}

      {menu && (
        <Sheet onClose={() => setMenu(false)}>
          <h3>إضافة كتاب</h3>
          <button className="mrow" onClick={() => { setMenu(false); input.current?.click(); }}><Ic n="books" /> استيراد ملف EPUB</button>
          <button className="mrow" onClick={() => { setMenu(false); onPdf(); }}><Ic n="pdf" /> تحويل PDF إلى EPUB</button>
        </Sheet>
      )}
      {action && (
        <Sheet onClose={() => setAction(null)}>
          <h3 dir="auto">{action.title}</h3>
          <button className="mrow" onClick={() => { onOpen(action.id); setAction(null); }}><Ic n="play" /> فتح</button>
          <button className="mrow" onClick={() => { patch(action.id, { favorite: !action.favorite }); setAction(null); }}><Ic n="star" /> {action.favorite ? 'إزالة من المفضلة' : 'إضافة للمفضلة'}</button>
          <button className="mrow" onClick={() => { setShelfB(action); setAction(null); }}><Ic n="shelf" /> نقل إلى رف</button>
          <button className="mrow" onClick={() => { setSpineB(action); setAction(null); }}><Ic n="books" /> تخصيص الكعب</button>
          <button className="mrow danger" onClick={() => { if (confirm('حذف «' + action.title + '» من المكتبة؟')) onDelete(action.id); setAction(null); }}><Ic n="del" /> حذف</button>
        </Sheet>
      )}
      {spineB && <SpineSheet book={spineB} onApply={(s) => patch(spineB.id, { spine: s })} onClose={() => setSpineB(null)} />}
      {shelfB && (
        <Sheet onClose={() => setShelfB(null)}>
          <h3>نقل إلى رف</h3>
          <div className="fchips sub">
            {shelves.map((s) => (
              <span key={s} className={shelfB.shelf === s ? 'on' : ''} onClick={() => { patch(shelfB.id, { shelf: s }); setShelfB(null); }}>{s}</span>
            ))}
          </div>
          <div className="sfield" style={{ marginTop: 12 }}>
            <input placeholder="اسم رف جديد…" value={newShelf} onChange={(e) => setNewShelf(e.target.value)} />
            <button onClick={() => { if (newShelf.trim()) { patch(shelfB.id, { shelf: newShelf.trim() }); setNewShelf(''); setShelfB(null); } }}>إضافة</button>
          </div>
          {shelfB.shelf && <button className="mrow" onClick={() => { patch(shelfB.id, { shelf: undefined }); setShelfB(null); }}>إزالة من الرف</button>}
        </Sheet>
      )}
    </div>
  );
}
