import { useRef } from 'react';
import { Book, Settings } from './db';
import { ar, hash, pct } from './util';
import Stars from './Stars';

type Props = {
  books: Book[];
  settings: Settings;
  busy: string;
  onSettings: (s: Settings) => void;
  onOpen: (id: string) => void;
  onImport: (f: FileList) => void;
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
      }, 650);
    },
    onPointerUp: cancel,
    onPointerLeave: cancel,
    onPointerMove: cancel,
    onClick: () => {
      if (!held.current) onTap();
    },
  };
}

function Cover({ b, onOpen, onDelete, big }: { b: Book; onOpen: () => void; onDelete: () => void; big?: boolean }) {
  const press = usePress(onOpen, () => {
    if (confirm('حذف «' + b.title + '» من المكتبة؟')) onDelete();
  });
  const style = b.cover
    ? { backgroundImage: `url(${b.cover})`, backgroundSize: 'cover' }
    : { background: b.color, color: b.ink };
  return (
    <div className={'bk' + (big ? ' big' : '')} style={style} {...press}>
      {!b.cover && <b>{b.title}</b>}
    </div>
  );
}

function Spine({ b, onOpen, onDelete }: { b: Book; onOpen: () => void; onDelete: () => void }) {
  const press = usePress(onOpen, () => {
    if (confirm('حذف «' + b.title + '» من المكتبة؟')) onDelete();
  });
  const w = 30 + (hash(b.id) % 12);
  return (
    <div className="sp" style={{ width: w, background: b.color, color: b.ink }} {...press}>
      <i />
      <span>{b.title}</span>
      <i />
    </div>
  );
}

export default function Library({ books, settings, busy, onSettings, onOpen, onImport, onDelete }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const current = [...books].filter((b) => b.lastRead && b.percent < 0.99).sort((a, b) => b.lastRead! - a.lastRead!)[0];
  const rows: Book[][] = [];
  for (let i = 0; i < books.length; i += 8) rows.push(books.slice(i, i + 8));

  return (
    <div className="screen">
      <Stars />
      <div className="head">
        <div>
          <h1>مكتبتي</h1>
          <div className="muted">{ar(books.length)} كتابًا</div>
        </div>
        <button className="fab" aria-label="استيراد كتاب" onClick={() => input.current?.click()}>
          +
        </button>
      </div>
      <input
        ref={input}
        type="file"
        multiple
        accept=".epub,application/epub+zip"
        hidden
        onChange={(e) => {
          if (e.target.files?.length) onImport(e.target.files);
          e.target.value = '';
        }}
      />
      {busy && <div className="toast">{busy}</div>}

      {current && (
        <div className="continue" onClick={() => onOpen(current.id)}>
          <Cover b={current} big onOpen={() => onOpen(current.id)} onDelete={() => onDelete(current.id)} />
          <div className="cinfo">
            <div className="tiny">أكمل القراءة</div>
            <div className="ctitle">{current.title}</div>
            <div className="muted">{current.author}</div>
            <div className="line">
              <div style={{ width: current.percent * 100 + '%' }} />
            </div>
            <div className="tiny">{pct(current.percent)} من الكتاب</div>
          </div>
        </div>
      )}

      <div className="sechead">
        <h2>كل الكتب</h2>
        <div className="seg">
          <span className={settings.shelf === 'covers' ? 'on' : ''} onClick={() => onSettings({ ...settings, shelf: 'covers' })}>
            أغلفة
          </span>
          <span className={settings.shelf === 'spines' ? 'on' : ''} onClick={() => onSettings({ ...settings, shelf: 'spines' })}>
            كعوب
          </span>
        </div>
      </div>

      {books.length === 0 && (
        <div className="empty">
          <p>مكتبتك فارغة</p>
          <button className="primary" onClick={() => input.current?.click()}>
            استيراد ملف EPUB
          </button>
        </div>
      )}

      {settings.shelf === 'covers' ? (
        <div className="grid">
          {books.map((b) => (
            <Cover key={b.id} b={b} onOpen={() => onOpen(b.id)} onDelete={() => onDelete(b.id)} />
          ))}
        </div>
      ) : (
        <div>
          {rows.map((r, i) => (
            <div key={i}>
              <div className="row">
                {r.map((b) => (
                  <Spine key={b.id} b={b} onOpen={() => onOpen(b.id)} onDelete={() => onDelete(b.id)} />
                ))}
              </div>
              <div className="plank" />
            </div>
          ))}
        </div>
      )}
      {books.length > 0 && <div className="hint">اضغط مطولًا على كتاب لحذفه</div>}
    </div>
  );
}
