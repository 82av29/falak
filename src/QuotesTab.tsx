import { useEffect, useState } from 'react';
import { Book, Card, Note, loadCards, saveCards, loadNotes } from './db';
import { Seg } from './ui';
import { Ic } from './icons';
import { shareFile } from './share';
import { useBack } from './back';
import { ar } from './util';
import Stars from './Stars';

type NB = Note & { bookId: string; title: string };

export default function QuotesTab({ books, onOpen }: { books: Book[]; onOpen: (id: string, cfi: string) => void }) {
  const [tab, setTab] = useState(0);
  const [cards, setCards] = useState<Card[]>([]);
  const [notes, setNotes] = useState<NB[]>([]);
  const [view, setView] = useState<Card | null>(null);

  useEffect(() => {
    (async () => {
      setCards(await loadCards());
      const all: NB[] = [];
      for (const b of books) (await loadNotes(b.id)).filter((n) => n.kind !== 'bm').forEach((n) => all.push({ ...n, bookId: b.id, title: b.title }));
      setNotes(all.sort((a, c) => c.at - a.at));
    })();
  }, [books.length, view]);

  useBack(!!view, () => setView(null));

  const del = async (c: Card) => {
    const next = cards.filter((x) => x.id !== c.id);
    setCards(next);
    await saveCards(next);
    setView(null);
  };

  return (
    <div className="screen">
      <Stars />
      <div className="head"><div><h1>الاقتباسات</h1><div className="muted">{ar(cards.length)} بطاقة · {ar(notes.length)} تظليل</div></div></div>
      <div style={{ margin: '18px 0' }}><Seg opts={['بطاقات', 'تظليلات وملاحظات']} on={tab} set={setTab} /></div>
      {tab === 0 && cards.length === 0 && <div className="empty"><p>لا توجد بطاقات. حدّد نصًا أثناء القراءة واختر «بطاقة اقتباس».</p></div>}
      {tab === 0 && (
        <div className="cgrid">
          {cards.map((c) => <img key={c.id} src={c.png} alt="" onClick={() => setView(c)} />)}
        </div>
      )}
      {tab === 1 && notes.length === 0 && <div className="empty"><p>لا توجد تظليلات بعد.</p></div>}
      {tab === 1 &&
        notes.map((n) => (
          <div key={n.id} className="nrow" onClick={() => onOpen(n.bookId, n.cfi)}>
            <span className="dot" style={{ background: n.kind === 'ref' ? 'transparent' : n.color, border: n.kind === 'ref' ? '2px dotted var(--accent)' : 'none' }} />
            <div>
              <div className="clamp2">{n.text}</div>
              {n.note && <div className="muted">{n.note}</div>}
              <div className="tiny" dir="auto">{n.title}</div>
            </div>
          </div>
        ))}
      {view && (
        <div className="full viewer">
          <button className="rb close" onClick={() => setView(null)}><Ic n="close" /></button>
          <img src={view.png} alt="" />
          <div className="qbtns">
            <button className="primary grow" onClick={() => shareFile('falak-quote-' + view.at + '.png', view.png.split(',')[1], 'مشاركة').catch(() => {})}><Ic n="share" s={20} /> مشاركة</button>
            <button className="ghost danger" onClick={() => del(view)}>حذف</button>
          </div>
        </div>
      )}
    </div>
  );
}
