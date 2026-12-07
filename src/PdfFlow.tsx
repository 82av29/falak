import { useMemo, useRef, useState } from 'react';
import { Header, Switch } from './ui';
import { Ic } from './icons';
import { Analysis, Chap, Opts, Verdict, analyzePdf, buildEpub, cleanPages, detectChapters, lineText, verdictOf } from './pdf';
import { ar } from './util';
import Stars from './Stars';

type Step = 'pick' | 'analyzing' | 'result' | 'review' | 'preview' | 'saving';
const COL = { ok: '#9FD8C8', warn: '#F5B38E', no: '#F2A6B8' } as const;
const TINT = { ok: '#16302B', warn: '#3A2A1A', no: '#3A1A22' } as const;

export default function PdfFlow({ onBack, onDone }: { onBack: () => void; onDone: (f: File) => void }) {
  const [step, setStep] = useState<Step>('pick');
  const [file, setFile] = useState<File | null>(null);
  const [a, setA] = useState<Analysis | null>(null);
  const [v, setV] = useState<Verdict | null>(null);
  const [prog, setProg] = useState('');
  const [err, setErr] = useState('');
  const [opts, setOpts] = useState<Opts>({ headers: true, merge: true, fix: true });
  const [chs, setChs] = useState<Chap[]>([]);
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const input = useRef<HTMLInputElement>(null);

  const pages = useMemo(() => (a ? cleanPages(a, opts) : []), [a, opts]);

  const pick = async (f: File) => {
    setFile(f);
    setTitle(f.name.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' '));
    setStep('analyzing');
    setErr('');
    try {
      const an = await analyzePdf(await f.arrayBuffer(), (i, n) => setProg(ar(Math.round((i / n) * 100)) + '٪'));
      setA(an);
      setV(verdictOf(an));
      setStep('result');
    } catch (e: any) {
      setErr('تعذّر فتح الملف. قد يكون تالفًا أو محميًا بكلمة مرور.');
      setStep('pick');
    }
  };

  const toReview = () => {
    if (!a) return;
    setChs(detectChapters(a, cleanPages(a, opts)));
    setStep('review');
  };

  const save = async () => {
    if (!a || !file) return;
    setStep('saving');
    try {
      const blob = await buildEpub(pages, chs, { title: title || 'كتاب', author }, a.cover);
      onDone(new File([blob], (title || 'book') + '.epub', { type: 'application/epub+zip' }));
    } catch {
      setErr('تعذّر بناء الملف');
      setStep('preview');
    }
  };

  const fileCard = file && a && (
    <div className="pfile">
      <span><Ic n="pdf" /></span>
      <div>
        <b dir="ltr">{file.name}</b>
        <div className="muted">{ar(a.n)} صفحة · {ar((file.size / 1048576).toFixed(1).replace('.', '٫'))} ميغابايت</div>
      </div>
    </div>
  );

  if (step === 'pick' || step === 'analyzing')
    return (
      <div className="full scroll">
        <Stars />
        <Header title="تحويل PDF إلى EPUB" onBack={onBack} />
        <div className="pad rel">
          <div className="drop" onClick={() => step === 'pick' && input.current?.click()}>
            <span className="dic"><Ic n="pdf" s={30} /></span>
            <b>{step === 'pick' ? 'اختر ملف PDF' : 'جارٍ فحص الملف… ' + prog}</b>
            <div className="muted">نفحصه أولًا ونخبرك بصراحة إن كان التحويل ممكنًا</div>
          </div>
          {err && <div className="toast">{err}</div>}
          <input ref={input} type="file" accept="application/pdf,.pdf" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) pick(f); e.target.value = ''; }} />
          <div className="lab">كيف يعمل؟</div>
          {['نفحص الملف ونخبرك إن كان التحويل ممكنًا', 'تراجع الفصول وتعدّلها كما تريد', 'يُحفظ كتاب EPUB مرتب في مكتبتك'].map((t, i) => (
            <div key={i} className="step"><span>{ar(i + 1)}</span>{t}</div>
          ))}
          <div className="muted" style={{ textAlign: 'center', marginTop: 24 }}>كل شيء يتم على جهازك، ولا يُرفع ملفك لأي خادم</div>
        </div>
      </div>
    );

  if (step === 'result' && v)
    return (
      <div className="full scroll">
        <Stars />
        <Header title="فحص الملف" onBack={() => setStep('pick')} />
        <div className="pad rel">
          {fileCard}
          <div className="verd" style={{ background: TINT[v.level] }}>
            <span style={{ background: COL[v.level] }}><Ic n={v.level === 'ok' ? 'check' : v.level === 'warn' ? 'warn' : 'close'} s={26} /></span>
            <div><b style={{ color: COL[v.level] }}>{v.title}</b><div>{v.desc}</div></div>
          </div>
          <div className="chk">
            <div className="muted">نتيجة الفحص</div>
            {v.checks.map((c, i) => (
              <div key={i} className="chkr">
                <span style={{ background: COL[c.s] }}><Ic n={c.s === 'ok' ? 'check' : c.s === 'warn' ? 'warn' : 'close'} s={15} /></span>
                <div><div>{c.l}</div><div className="muted">{c.d}</div></div>
              </div>
            ))}
          </div>
          {v.level === 'no' ? (
            <>
              <div className="muted" style={{ margin: '14px 6px', lineHeight: 1.8 }}>يمكنك قراءة الملف بأي قارئ PDF في جوالك، أو تجربة ملف نصي آخر.</div>
              <button className="primary wide" onClick={() => setStep('pick')}>جرّب ملفًا آخر</button>
            </>
          ) : (
            <div className="qbtns" style={{ flexDirection: 'column' }}>
              <button className="primary wide" onClick={toReview}>{v.level === 'ok' ? 'متابعة إلى المراجعة' : 'متابعة مع المراجعة'}</button>
              <button className="ghost wide" onClick={() => setStep('pick')}>إلغاء</button>
            </div>
          )}
        </div>
      </div>
    );

  if (step === 'review' && a)
    return (
      <div className="full scroll">
        <Stars />
        <Header title="مراجعة التحويل" onBack={() => setStep('result')} />
        <div className="pad rel">
          <div className="pcard">
            <div className="pch"><span className="muted">الفصول المكتشفة ({ar(chs.length)})</span><span className="acc" onClick={() => setChs([...chs, { title: 'فصل جديد', page: Math.min(a.n - 1, (chs[chs.length - 1]?.page ?? 0) + 1) }].sort((x, y) => x.page - y.page))}>+ إضافة</span></div>
            {chs.map((c, i) => (
              <div key={i} className="chr">
                <input className="ti" value={c.title} onChange={(e) => setChs(chs.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))} />
                <span className="muted">ص</span>
                <input className="pg" type="number" min={1} max={a.n} value={c.page + 1} onChange={(e) => setChs(chs.map((x, j) => (j === i ? { ...x, page: Math.max(0, Math.min(a.n - 1, +e.target.value - 1)) } : x)))} />
                <button className="x" onClick={() => chs.length > 1 && setChs(chs.filter((_, j) => j !== i))}><Ic n="del" s={18} /></button>
              </div>
            ))}
          </div>
          <div className="pcard">
            <div className="pch"><span className="muted">خيارات التنظيف</span></div>
            <Switch label="حذف الترويسات وأرقام الصفحات" on={opts.headers} set={(x) => setOpts({ ...opts, headers: x })} />
            <Switch label="دمج الأسطر في فقرات" on={opts.merge} set={(x) => setOpts({ ...opts, merge: x })} />
            <Switch label="إصلاح ترتيب الحروف العربية" on={opts.fix} set={(x) => setOpts({ ...opts, fix: x })} />
          </div>
          <button className="primary wide" onClick={() => setStep('preview')}>معاينة قبل وبعد</button>
        </div>
      </div>
    );

  if ((step === 'preview' || step === 'saving') && a) {
    const si = Math.min(a.n - 1, Math.max(0, a.pages.findIndex((p, i) => i >= 1 && p.length >= 5)));
    const before = a.pages[si].slice(0, 4).map((l) => lineText(l, false)).join('\n');
    const afterP = (pages[si] || []).find((p) => !p.h);
    return (
      <div className="full scroll">
        <Stars />
        <Header title="معاينة قبل وبعد" onBack={() => step === 'preview' && setStep('review')} />
        <div className="pad rel">
          <div className="ba bad"><div className="muted">قبل · نص الـ PDF الخام (صفحة {ar(si + 1)})</div><pre>{before}</pre></div>
          <div className="ba good"><div className="muted">بعد · EPUB مرتب</div><p>{(afterP ? afterP.t : '').slice(0, 280)}</p></div>
          <div className="meta">
            {a.cover && <img src={a.cover} alt="" />}
            <div>
              <input placeholder="عنوان الكتاب" value={title} onChange={(e) => setTitle(e.target.value)} />
              <input placeholder="اسم المؤلف" value={author} onChange={(e) => setAuthor(e.target.value)} />
            </div>
          </div>
          {err && <div className="toast">{err}</div>}
          <button className="primary wide" disabled={step === 'saving'} onClick={save}>{step === 'saving' ? 'جارٍ البناء…' : 'حفظ في المكتبة'}</button>
        </div>
      </div>
    );
  }
  return null;
}
