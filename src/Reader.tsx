import { useEffect, useRef, useState } from 'react';
import ePub from 'epubjs';
import { StatusBar } from '@capacitor/status-bar';
import { Browser } from '@capacitor/browser';
import { Book, Settings, Note, loadFile, loadNotes, saveNotes, addSeconds } from './db';
import { resolveTheme } from './theme';
import { ar, pct, uid } from './util';
import { Ic } from './icons';
import { useBack } from './back';
import { Sheet, Seg } from './ui';
import { TextControls, PageControls, ToolsControls } from './Controls';
import ChaptersSheet, { Chapter } from './ChaptersSheet';
import SearchSheet from './SearchSheet';
import QuoteCard from './QuoteCard';
import { applyStyle, injectFonts } from './typeset';
import { cfiCompare } from './search';
import { ttsSupported, splitText, ttsStart, ttsPause, ttsResume, ttsStop, ttsSetRate } from './tts';

type Props = {
  book: Book;
  settings: Settings;
  startCfi?: string;
  onSettings: (s: Settings) => void;
  onBack: () => void;
  onPatch: (p: Partial<Book>) => void;
  onCustomTheme: () => void;
};

type Loc = { index: number; page: number; total: number; startCfi: string; endCfi: string };
const norm = (h: string) => (h || '').split('#')[0];
const WPS = 150; // words per step (~1 minute)

export default function Reader({ book, settings, startCfi, onSettings, onBack, onPatch, onCustomTheme }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const rendRef = useRef<any>(null);
  const bookRef = useRef<any>(null);
  const cfiRef = useRef<string | undefined>(startCfi || book.cfi);
  const locRef = useRef<Loc | null>(null);
  const chRef = useRef<Chapter[]>([]);
  const wordsRef = useRef<number[] | undefined>(book.words);
  const notesRef = useRef<Note[]>([]);
  const setRef = useRef(settings);
  const patchRef = useRef(onPatch);
  const selContents = useRef<any>(null);
  const selRef = useRef<any>(null);
  const sleepRef = useRef(0);
  const secs = useRef(0);
  patchRef.current = onPatch;
  setRef.current = settings;
  const th = resolveTheme(settings);
  const thRef = useRef(th);
  thRef.current = th;

  const [ui, setUi] = useState(false);
  const [focus, setFocus] = useState(false);
  const [sheet, setSheet] = useState<'' | 'toc' | 'text' | 'search'>('');
  const [tocTab, setTocTab] = useState(0);
  const [tab, setTab] = useState(0);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [wv, setWv] = useState(0);
  const [loc, setLoc] = useState({ pct: book.percent });
  const [steps, setSteps] = useState<{ S: number; T: number; rem: number; k: number } | null>(null);
  const [err, setErr] = useState('');
  const [toast, setToast] = useState('');
  const [notes, setNotes] = useState<Note[]>([]);
  const [sel, setSel] = useState<{ cfiRange: string; text: string } | null>(null);
  const [noteId, setNoteId] = useState<string | null>(null);
  const [quote, setQuote] = useState<string | null>(null);
  const [tts, setTts] = useState<'off' | 'play' | 'pause'>('off');
  const [sleep, setSleepS] = useState(0);
  const rtl = book.rtl;
  selRef.current = sel;

  useBack(true, onBack);

  const setSleep = (m: number) => {
    sleepRef.current = m;
    setSleepS(m);
  };
  const flash = (t: string) => {
    setToast(t);
    setTimeout(() => setToast(''), 2200);
  };

  // ---------- notes
  const setNotesAll = (n: Note[]) => {
    notesRef.current = n;
    setNotes(n);
    saveNotes(book.id, n);
  };
  const paint = (n: Note) => {
    const r = rendRef.current;
    if (!r) return;
    try {
      if (n.kind === 'ref') r.annotations.underline(n.cfi, { id: n.id }, () => setNoteId(n.id), 'ref-' + n.id, { stroke: thRef.current.accent, 'stroke-dasharray': '2 3', 'stroke-width': '2' });
      else if (n.kind === 'hl' || n.kind === 'note') r.annotations.highlight(n.cfi, { id: n.id }, () => setNoteId(n.id), 'hl-' + n.id, { fill: n.color, 'fill-opacity': '0.38' });
    } catch {}
  };
  const unpaint = (n: Note) => {
    try {
      rendRef.current?.annotations.remove(n.cfi, n.kind === 'ref' ? 'underline' : 'highlight');
    } catch {}
  };
  const clearSel = () => {
    setSel(null);
    try {
      selContents.current?.window.getSelection().removeAllRanges();
    } catch {}
  };
  const curLabel = () => {
    const s = steps;
    return s && chRef.current[s.k] ? chRef.current[s.k].label : '';
  };
  const addNote = (kind: Note['kind'], color: string): Note | null => {
    const s = selRef.current;
    if (!s) return null;
    const n: Note = { id: uid(), kind, cfi: s.cfiRange, text: s.text, color, chapter: curLabel(), at: Date.now() };
    setNotesAll([...notesRef.current, n]);
    paint(n);
    clearSel();
    return n;
  };
  const updateNote = (id: string, p: Partial<Note>) => {
    const old = notesRef.current.find((x) => x.id === id);
    if (!old) return;
    const nn = { ...old, ...p };
    if (p.color && p.color !== old.color) {
      unpaint(old);
      paint(nn);
    }
    setNotesAll(notesRef.current.map((x) => (x.id === id ? nn : x)));
  };
  const deleteNote = (id: string) => {
    const old = notesRef.current.find((x) => x.id === id);
    if (old) unpaint(old);
    setNotesAll(notesRef.current.filter((x) => x.id !== id));
  };
  const bm = (() => {
    const l = locRef.current;
    if (!l) return undefined;
    return notes.find((n) => n.kind === 'bm' && cfiCompare(n.cfi, l.startCfi) >= 0 && cfiCompare(n.cfi, l.endCfi) <= 0);
  })();
  const toggleBm = () => {
    const l = locRef.current;
    if (!l) return;
    if (bm) return deleteNote(bm.id);
    setNotesAll([...notesRef.current, { id: uid(), kind: 'bm', cfi: l.startCfi, text: (curLabel() || book.title) + ' · ' + pct(loc.pct), color: '#F4C873', at: Date.now() }]);
    flash('أُضيفت علامة');
  };

  // ---------- steps
  const calcSteps = (l: Loc | null) => {
    const w = wordsRef.current, ch = chRef.current;
    if (!l || !w || !ch.length) return setSteps(null);
    const i = l.index;
    let k = -1;
    for (let j = 0; j < ch.length; j++) if (ch[j].start <= i) k = j;
    if (k < 0) return setSteps(null);
    const s = ch[k].start, e = ch[k + 1] ? ch[k + 1].start : w.length;
    let before = 0;
    for (let j = s; j < i; j++) before += w[j] || 0;
    const f = l.total ? (l.page - 1) / l.total : 0;
    before += f * (w[i] || 0);
    let tot = 0;
    for (let j = s; j < e; j++) tot += w[j] || 0;
    if (!tot) return setSteps(null);
    const T = Math.max(1, Math.ceil(tot / WPS));
    setSteps({ S: Math.min(T, Math.floor(before / WPS) + 1), T, rem: Math.max(0, Math.ceil((tot - before) / WPS)), k });
  };

  // ---------- load book
  useEffect(() => {
    let dead = false;
    (async () => {
      try {
        const buf = await loadFile(book.id);
        if (!buf || dead) throw new Error('الملف غير موجود');
        const nts = await loadNotes(book.id);
        notesRef.current = nts;
        setNotes(nts);
        const b: any = ePub();
        await b.open(buf, 'binary');
        bookRef.current = b;
        const scroll = setRef.current.flip === 'scroll';
        const r = b.renderTo(box.current, { width: '100%', height: '100%', flow: scroll ? 'scrolled-doc' : 'paginated', spread: 'none' });
        rendRef.current = r;
        try {
          if (rtl) r.direction('rtl');
        } catch {}
        r.hooks.content.register((c: any) => injectFonts(c));
        applyStyle(r, setRef.current, thRef.current);

        const go = (fwd: boolean) => (fwd ? r.next() : r.prev());
        r.on('click', (e: MouseEvent) => {
          if (selRef.current) return clearSel();
          if (scroll) return setUi((v) => !v);
          const x = e.clientX / window.innerWidth;
          if (x < 0.28) go(rtl);
          else if (x > 0.72) go(!rtl);
          else setUi((v) => !v);
        });
        let sx = 0;
        r.on('touchstart', (e: TouchEvent) => (sx = e.changedTouches[0].screenX));
        r.on('touchend', (e: TouchEvent) => {
          if (scroll) return;
          const dx = e.changedTouches[0].screenX - sx;
          if (Math.abs(dx) < 60) return;
          go(rtl ? dx > 0 : dx < 0);
        });
        r.on('selected', (cfiRange: string, contents: any) => {
          try {
            const text = r.getRange(cfiRange).toString().trim();
            if (text) {
              selContents.current = contents;
              setSel({ cfiRange, text });
            }
          } catch {}
        });
        r.on('relocated', (l: any) => {
          const cfi = l.start.cfi;
          cfiRef.current = cfi;
          const d = l.start.displayed || {};
          const lc: Loc = { index: l.start.index, page: d.page || 1, total: d.total || 0, startCfi: cfi, endCfi: l.end?.cfi || cfi };
          locRef.current = lc;
          const has = b.locations && b.locations.length && b.locations.length();
          const p = has ? b.locations.percentageFromCfi(cfi) : l.start.percentage || 0;
          setLoc({ pct: p });
          calcSteps(lc);
          patchRef.current({ cfi, percent: p });
        });

        await r.display(cfiRef.current || undefined);
        nts.forEach(paint);

        const nav = await b.loaded.navigation;
        const items: any[] = b.spine.spineItems || [];
        const idxOf = (href: string) => {
          const h = norm(href);
          return items.findIndex((it) => {
            const x = norm(it.href);
            return x === h || x.endsWith('/' + h) || h.endsWith('/' + x);
          });
        };
        const ch: Chapter[] = [];
        (nav.toc || []).forEach((t: any) => {
          const i = idxOf(t.href);
          if (i >= 0 && (!ch.length || ch[ch.length - 1].start !== i)) ch.push({ label: String(t.label).trim(), start: i, href: t.href });
        });
        ch.sort((a, c) => a.start - c.start);
        chRef.current = ch;
        if (!dead) setChapters(ch);

        if (book.locations) b.locations.load(book.locations);
        else {
          await b.locations.generate(1600);
          if (!dead) {
            patchRef.current({ locations: b.locations.save() });
            if (cfiRef.current) setLoc({ pct: b.locations.percentageFromCfi(cfiRef.current) });
          }
        }

        if (!wordsRef.current) {
          const w: number[] = [];
          for (let i = 0; i < items.length && !dead; i++) {
            try {
              await items[i].load(b.load.bind(b));
              w.push(((items[i].document.body && items[i].document.body.textContent) || '').trim().split(/\s+/).filter(Boolean).length);
              items[i].unload();
            } catch {
              w.push(0);
            }
            if (i % 5 === 0) await new Promise((res) => setTimeout(res));
          }
          if (!dead) {
            wordsRef.current = w;
            patchRef.current({ words: w });
          }
        }
        if (!dead) {
          setWv((v) => v + 1);
          calcSteps(locRef.current);
        }
      } catch (e: any) {
        setErr(String(e?.message || e));
      }
    })();
    return () => {
      dead = true;
      ttsStop();
      try {
        bookRef.current?.destroy();
      } catch {}
    };
  }, [book.id, settings.flip]);

  // re-style on settings change
  useEffect(() => {
    const r = rendRef.current;
    if (!r) return;
    const t = setTimeout(() => {
      applyStyle(r, settings, th);
      try {
        r.resize('100%', '100%');
      } catch {}
      if (cfiRef.current) r.display(cfiRef.current);
    }, 250);
    return () => clearTimeout(t);
  }, [settings.theme, settings.custom, settings.font, settings.size, settings.line, settings.para, settings.align, settings.tashkeel, settings.indent, settings.margin, settings.width]);

  // wake lock, status bar
  useEffect(() => {
    let lock: any;
    if (settings.keepAwake && 'wakeLock' in navigator) (navigator as any).wakeLock.request('screen').then((l: any) => (lock = l)).catch(() => {});
    return () => {
      try {
        lock && lock.release();
      } catch {}
    };
  }, [settings.keepAwake]);
  useEffect(() => {
    (async () => {
      try {
        if (settings.hideStatus) await StatusBar.hide();
        else await StatusBar.show();
      } catch {}
    })();
    return () => {
      StatusBar.show().catch(() => {});
    };
  }, [settings.hideStatus]);

  // reading time
  useEffect(() => {
    const iv = setInterval(() => {
      if (document.visibilityState === 'visible') secs.current++;
      if (secs.current >= 20) {
        addSeconds(book.id, secs.current);
        secs.current = 0;
      }
    }, 1000);
    return () => {
      clearInterval(iv);
      addSeconds(book.id, secs.current);
    };
  }, [book.id]);

  // sleep timer
  useEffect(() => {
    if (sleep <= 0) return;
    const t = setTimeout(() => {
      ttsStop();
      setTts('off');
      setSleep(0);
      flash('انتهى مؤقت النوم');
    }, sleep * 60000);
    return () => clearTimeout(t);
  }, [sleep]);

  // ---------- TTS
  const startTts = () => {
    const r = rendRef.current;
    if (!r) return;
    if (!ttsSupported()) return flash('القراءة الصوتية غير مدعومة على هذا الجهاز');
    const c = r.getContents()[0];
    if (!c) return;
    const text: string = c.document.body.innerText || '';
    const l = locRef.current;
    const f = l && l.total ? (l.page - 1) / l.total : 0;
    const chunks = splitText(text.slice(Math.floor(text.length * f)));
    if (!chunks.length) return onTtsDone();
    setTts('play');
    ttsStart(chunks, setRef.current.ttsRate, onTtsDone);
  };
  const onTtsDone = async () => {
    if (sleepRef.current === -1) {
      setSleep(0);
      return setTts('off');
    }
    if (!setRef.current.ttsAuto) return setTts('off');
    const l = locRef.current;
    const nx = bookRef.current?.spine.get((l ? l.index : 0) + 1);
    if (!nx) return setTts('off');
    await rendRef.current.display(nx.href);
    setTimeout(startTts, 700);
  };
  const stopTts = () => {
    ttsStop();
    setTts('off');
  };

  const flat = chapters.map((c, i) => {
    const w = wordsRef.current;
    if (!w) return c;
    const e = chapters[i + 1] ? chapters[i + 1].start : w.length;
    let t = 0;
    for (let j = c.start; j < e; j++) t += w[j] || 0;
    return { ...c, steps: Math.max(1, Math.ceil(t / WPS)) };
  });
  void wv;

  const go = (cfi: string) => rendRef.current?.display(cfi);
  const set = (p: Partial<Settings>) => onSettings({ ...settings, ...p });
  const curNote = notes.find((n) => n.id === noteId);
  const oneWord = sel && !/\s/.test(sel.text);
  const showUi = ui && !focus;

  return (
    <div className="reader" style={{ background: th.bg, color: th.fg }}>
      <div className={'rtop' + (showUi ? ' show' : '')} style={{ background: th.bg + 'F2' }}>
        <button onClick={onBack} aria-label="رجوع"><Ic n="back" /></button>
        <div className="rtitle">
          <b>{book.title}</b>
          <span>{curLabel()}</span>
        </div>
        <button onClick={() => setSheet('search')} aria-label="بحث"><Ic n="search" /></button>
        <button onClick={toggleBm} aria-label="علامة" style={{ color: bm ? 'var(--accent)' : undefined }}><Ic n="bm" fill={!!bm} /></button>
      </div>

      <div className="rbox" style={{ padding: `0 ${settings.margin}px` }}>
        <div ref={box} className="rinner" style={{ width: settings.width + '%', margin: '0 auto' }} />
        {err && <div className="err">{err}</div>}
      </div>

      {tts !== 'off' && (
        <div className="ttsbar">
          <button onClick={() => (tts === 'play' ? (ttsPause(), setTts('pause')) : (ttsResume(), setTts('play')))}><Ic n={tts === 'play' ? 'pause' : 'play'} fill={tts !== 'play'} /></button>
          <span className="muted">قراءة صوتية · {ar(settings.ttsRate)}×</span>
          <button onClick={() => { const rs = [0.8, 1, 1.25, 1.5, 2]; const n = rs[(rs.indexOf(settings.ttsRate) + 1) % rs.length]; set({ ttsRate: n }); ttsSetRate(n); }}>{ar(settings.ttsRate)}×</button>
          <button onClick={stopTts}><Ic n="stop" fill /></button>
        </div>
      )}

      <div className={'rdock' + (showUi ? ' show' : '')}>
        <button onClick={() => { setTocTab(0); setSheet('toc'); }}><Ic n="list" /><span>الفصول</span></button>
        <button onClick={() => { setTocTab(2); setSheet('toc'); }}><Ic n="pen" /><span>تظليلاتي</span></button>
        <button className="aa" onClick={() => { setTab(0); setSheet('text'); }} aria-label="إعدادات القراءة">أ</button>
        <button onClick={() => (tts === 'off' ? startTts() : stopTts())}><Ic n="head" /><span>استماع</span></button>
        <button onClick={() => { setFocus(true); setUi(false); }}><Ic n="focus" /><span>تركيز</span></button>
      </div>
      {focus && <button className="unfocus" onClick={() => setFocus(false)}><Ic n="focus" s={18} /></button>}

      <div className="rstrip">
        <div className="rline"><div style={{ width: loc.pct * 100 + '%' }} /></div>
        <div className="rrow">
          <span className="acc">{steps ? `${ar(steps.S)} / ${ar(steps.T)}` : ''}</span>
          <span>{steps ? `${ar(steps.rem)} د متبقية` : ''}</span>
          <span>{pct(loc.pct)} من الكتاب</span>
        </div>
      </div>

      <div className="dim" style={{ opacity: ((100 - settings.brightness) / 100) * 0.85 }} />
      <div className="warm" style={{ opacity: (settings.warmth / 100) * 0.4 }} />
      {toast && <div className="toast2">{toast}</div>}

      {sel && (
        <div className="selbar">
          <div className="sdots">
            {settings.hlColors.map((c) => (
              <span key={c} style={{ background: c }} onClick={() => addNote('hl', c)} />
            ))}
          </div>
          <div className="sbtns">
            <button onClick={() => { const n = addNote('note', settings.hlColors[0]); if (n) setNoteId(n.id); }}>ملاحظة</button>
            <button onClick={() => { const n = addNote('ref', settings.hlColors[0]); if (n) setNoteId(n.id); }}>مرجع</button>
            {oneWord && settings.dict && <button onClick={() => Browser.open({ url: 'https://www.almaany.com/ar/dict/ar-ar/' + encodeURIComponent(sel.text) + '/' }).catch(() => {})}>معنى</button>}
            <button className="hi" onClick={() => { setQuote(sel.text); clearSel(); }}>بطاقة اقتباس</button>
          </div>
        </div>
      )}

      {sheet === 'toc' && (
        <ChaptersSheet
          chapters={flat}
          cur={steps ? steps.k : -1}
          curSteps={steps}
          notes={notes}
          tab={tocTab}
          onGoHref={(h) => rendRef.current?.display(h)}
          onGoCfi={go}
          onGoPct={(p) => {
            const b = bookRef.current;
            if (b && b.locations.length()) go(b.locations.cfiFromPercentage(p));
          }}
          onDelete={deleteNote}
          onClose={() => setSheet('')}
        />
      )}
      {sheet === 'search' && bookRef.current && (
        <SearchSheet book={bookRef.current} curIndex={locRef.current ? locRef.current.index : 0} curCfi={locRef.current ? locRef.current.startCfi : ''} onGo={go} onClose={() => setSheet('')} />
      )}
      {sheet === 'text' && (
        <Sheet onClose={() => setSheet('')} tall>
          <Seg opts={['النص', 'الصفحة', 'الأدوات']} on={tab} set={setTab} />
          {tab === 0 && <TextControls s={settings} set={set} />}
          {tab === 1 && <PageControls s={settings} set={set} customize={() => { setSheet(''); onCustomTheme(); }} />}
          {tab === 2 && <ToolsControls s={settings} set={set} sleep={sleep} setSleep={setSleep} />}
        </Sheet>
      )}
      {curNote && curNote.kind !== 'bm' && (
        <Sheet onClose={() => setNoteId(null)}>
          <h3>{curNote.kind === 'ref' ? 'مرجع' : 'ملاحظة'}</h3>
          <div className="quoted" style={{ borderColor: curNote.color }}>{curNote.text}</div>
          {curNote.kind !== 'ref' && (
            <div className="dots" style={{ margin: '12px 0' }}>
              {settings.hlColors.map((c) => (
                <span key={c} className={curNote.color === c ? 'on' : ''} style={{ background: c }} onClick={() => updateNote(curNote.id, { color: c })} />
              ))}
            </div>
          )}
          <textarea className="ta" rows={4} placeholder={curNote.kind === 'ref' ? 'اكتب المرجع أو التوضيح…' : 'اكتب ملاحظتك…'} value={curNote.note || ''} onChange={(e) => updateNote(curNote.id, { note: e.target.value })} />
          <div className="qbtns">
            <button className="primary grow" onClick={() => setNoteId(null)}>تم</button>
            <button className="ghost" onClick={() => { setQuote(curNote.text); setNoteId(null); }}>بطاقة</button>
            <button className="ghost danger" onClick={() => { deleteNote(curNote.id); setNoteId(null); }}>حذف</button>
          </div>
        </Sheet>
      )}
      {quote && <QuoteCard text={quote} source={book.title} onClose={() => setQuote(null)} />}
    </div>
  );
}
