import { useEffect, useState } from 'react';
import { Book, Settings, Stats, loadStats, dayKey } from './db';
import { ar, fmtMin } from './util';
import Stars from './Stars';

export default function StatsTab({ books, settings }: { books: Book[]; settings: Settings }) {
  const [st, setSt] = useState<Stats>({ days: {}, perBook: {} });
  useEffect(() => { loadStats().then(setSt); }, []);
  const mins = (k: string) => (st.days[k] || 0) / 60;
  const today = mins(dayKey());
  const goalP = Math.min(1, today / settings.goal);
  const days: { k: string; label: string; m: number }[] = [];
  const names = ['أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    days.push({ k: dayKey(d), label: names[d.getDay()], m: mins(dayKey(d)) });
  }
  const max = Math.max(1, ...days.map((d) => d.m));
  let streak = 0;
  for (let i = 0; i < 400; i++) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    if (mins(dayKey(d)) >= 1) streak++;
    else if (i > 0) break;
  }
  const total = (Object.values(st.days) as number[]).reduce((a, b) => a + b, 0) / 60;
  const done = books.filter((b) => b.percent >= 0.99).length;

  return (
    <div className="screen">
      <Stars />
      <div className="head"><div><h1>إحصاءات</h1><div className="muted">قراءتك في أرقام</div></div></div>
      <div className="stcard goal">
        <div className="ring" style={{ background: `conic-gradient(var(--accent) ${goalP * 360}deg, var(--card2) 0)` }}><div><b>{ar(Math.round(today))}</b><span>دقيقة</span></div></div>
        <div>
          <div className="ctitle">هدف اليوم</div>
          <div className="muted">{ar(settings.goal)} دقيقة · {goalP >= 1 ? 'أنجزته 🎉' : 'باقي ' + ar(Math.max(0, Math.ceil(settings.goal - today)))}</div>
        </div>
      </div>
      <div className="stgrid">
        <div className="stcard"><b>{ar(streak)}</b><span>أيام متتالية</span></div>
        <div className="stcard"><b>{fmtMin(total)}</b><span>إجمالي القراءة</span></div>
        <div className="stcard"><b>{ar(done)}</b><span>كتب مكتملة</span></div>
        <div className="stcard"><b>{ar(books.length)}</b><span>في المكتبة</span></div>
      </div>
      <div className="stcard">
        <div className="tiny" style={{ marginBottom: 12 }}>آخر ٧ أيام</div>
        <div className="bars">
          {days.map((d) => (
            <div key={d.k} className="bcol">
              <div className="bar"><i style={{ height: (d.m / max) * 100 + '%' }} /></div>
              <span>{d.label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
