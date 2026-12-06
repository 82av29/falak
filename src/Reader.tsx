import { useEffect, useRef, useState } from 'react';
import ePub from 'epubjs';
import { Book, Settings, loadFile } from './db';
import { ar, pct } from './util';

export const THEMES = {
  space: { bg: '#000000', fg: '#E9E5D9', accent: '#F4C873', name: 'فضاء' },
  ivory: { bg: '#FBF7EE', fg: '#1D1B16', accent: '#0F5C54', name: 'عاج' },
  sepia: { bg: '#EFDFBF', fg: '#3B2A17', accent: '#9A4F1F', name: 'سيبيا' },
} as const;

const FONTS = {
  serif: '"Noto Naskh Arabic","Amiri",serif',
  sans: '"Noto Sans Arabic","Roboto",sans-serif',
};

function applyStyle(r: any, s: Settings) {
  const t = THEMES[s.theme];
  const name = 't' + Date.now();
  r.themes.register(name, {
    html: { background: t.bg + ' !important' },
    body: {
      background: t.bg + ' !important',
      color: t.fg + ' !important',
      'font-family': FONTS[s.font] + ' !important',
      'font-size': s.size + 'px !important',
      'line-height': s.line + ' !important',
    },
    'p, div, span, li, h1, h2, h3, h4': { color: t.fg + ' !important' },
    p: {
      'text-align': (s.justify ? 'justify' : 'start') + ' !important',
      'font-size': 'inherit !important',
      'line-height': s.line + ' !important',
    },
    a: { color: t.accent + ' !important' },
    img: { 'max-width': '100% !important' },
  });
  r.themes.select(name);
}

const norm = (h: string) => (h || '').split('#')[0];
const flatten = (items: any[], out: any[] = []) => {
  items.forEach((i) => {
    out.push(i);
    if (i.subitems?.length) flatten(i.subitems, out);
  });
  return out;
};

type Props = {
  book: Book;
  settings: Settings;
  onSettings: (s: Settings) => void;
  onBack: () => void;
  onPatch: (p: Partial<Book>) => void;
};

function Slider(p: { label: string; value: number; min: number; max: number; step: number; fmt?: (v: number) => string; on: (v: number) => void }) {
  return (
    <div className="ctl">
      <div className="ctlh">
        <span>{p.label}</span>
        <b>{p.fmt ? p.fmt(p.value) : ar(p.value)}</b>
      </div>
      <input type="range" min={p.min} max={p.max} step={p.step} value={p.value} onChange={(e) => p.on(+e.target.value)} />
    </div>
  );
}

export default function Reader({ book, settings, onSettings, onBack, onPatch }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const rendRef = useRef<any>(null);
  const bookRef = useRef<any>(null);
  const cfiRef = useRef<string | undefined>(book.cfi);
  const setRef = useRef(settings);
  const patchRef = useRef(onPatch);
  patchRef.current = onPatch;
  setRef.current = settings;

  const [ui, setUi] = useState(false);
  const [sheet, setSheet] = useState<'' | 'toc' | 'text'>('');
  const [toc, setToc] = useState<any[]>([]);
  const [loc, setLoc] = useState({ pct: book.percent, href: '' });
  const [err, setErr] = useState('');
  const rtl = book.rtl;

  useEffect(() => {
    let dead = false;
    (async () => {
      try {
        const buf = await loadFile(book.id);
        if (!buf || dead) throw new Error('الملف غير موجود');
        const b: any = ePub();
        await b.open(buf, 'binary');
        bookRef.current = b;
        const r = b.renderTo(box.current, { width: '100%', height: '100%', flow: 'paginated', spread: 'none' });
        rendRef.current = r;
        try {
          if (rtl) r.direction('rtl');
        } catch {}
        applyStyle(r, setRef.current);

        const go = (fwd: boolean) => (fwd ? r.next() : r.prev());
        r.on('click', (e: MouseEvent) => {
          const x = e.clientX / window.innerWidth;
          if (x < 0.28) go(rtl);
          else if (x > 0.72) go(!rtl);
          else setUi((v) => !v);
        });
        let sx = 0;
        r.on('touchstart', (e: TouchEvent) => (sx = e.changedTouches[0].screenX));
        r.on('touchend', (e: TouchEvent) => {
          const dx = e.changedTouches[0].screenX - sx;
          if (Math.abs(dx) < 50) return;
          go(rtl ? dx > 0 : dx < 0);
        });
        r.on('relocated', (l: any) => {
          const cfi = l.start.cfi;
          cfiRef.current = cfi;
          const has = b.locations && b.locations.length && b.locations.length();
          const p = has ? b.locations.percentageFromCfi(cfi) : l.start.percentage || 0;
          setLoc({ pct: p, href: l.start.href });
          patchRef.current({ cfi, percent: p });
        });

        await r.display(book.cfi || undefined);
        const nav = await b.loaded.navigation;
        if (!dead) setToc(nav.toc || []);

        if (book.locations) b.locations.load(book.locations);
        else {
          await b.ready;
          await b.locations.generate(1600);
          if (!dead) {
            patchRef.current({ locations: b.locations.save() });
            if (cfiRef.current) setLoc((o) => ({ ...o, pct: b.locations.percentageFromCfi(cfiRef.current) }));
          }
        }
      } catch (e: any) {
        setErr(String(e?.message || e));
      }
    })();
    const key = (e: KeyboardEvent) => {
      const r = rendRef.current;
      if (!r) return;
      if (e.key === 'ArrowLeft') rtl ? r.next() : r.prev();
      if (e.key === 'ArrowRight') rtl ? r.prev() : r.next();
    };
    window.addEventListener('keydown', key);
    return () => {
      dead = true;
      window.removeEventListener('keydown', key);
      try {
        bookRef.current?.destroy();
      } catch {}
    };
  }, [book.id]);

  useEffect(() => {
    const r = rendRef.current;
    if (!r) return;
    const t = setTimeout(() => {
      applyStyle(r, settings);
      try {
        r.resize('100%', '100%');
      } catch {}
      if (cfiRef.current) r.display(cfiRef.current);
    }, 250);
    return () => clearTimeout(t);
  }, [settings.theme, settings.font, settings.size, settings.line, settings.margin, settings.justify]);

  const th = THEMES[settings.theme];
  const flat = flatten(toc);
  const cur = flat.find((t) => {
    const a = norm(t.href), b = norm(loc.href);
    return a && b && (a === b || a.endsWith(b) || b.endsWith(a));
  });
  const set = (p: Partial<Settings>) => onSettings({ ...settings, ...p });

  return (
    <div className="reader" style={{ background: th.bg, color: th.fg }}>
      <div className={'rtop' + (ui ? ' show' : '')} style={{ background: th.bg + 'F2', color: th.fg }}>
        <button onClick={onBack} aria-label="رجوع">›</button>
        <div className="rtitle">{book.title}</div>
        <button onClick={() => setSheet('toc')} aria-label="الفصول">☰</button>
        <button onClick={() => setSheet('text')} aria-label="إعدادات القراءة">أ</button>
      </div>

      <div className="rbox" style={{ padding: `0 ${settings.margin}px` }}>
        <div ref={box} className="rinner" />
        {err && <div className="err">{err}</div>}
      </div>

      <div className="rstrip" style={{ color: th.fg }}>
        <div className="rline"><div style={{ width: loc.pct * 100 + '%', background: th.accent }} /></div>
        <div className="rrow">
          <span style={{ color: th.accent }}>{pct(loc.pct)} من الكتاب</span>
          <span>{cur ? String(cur.label).trim() : ''}</span>
        </div>
      </div>

      {sheet && <div className="scrim" onClick={() => setSheet('')} />}
      {sheet === 'toc' && (
        <div className="sheet">
          <div className="grab" />
          <h3>الفصول</h3>
          {flat.length === 0 && <div className="muted">لا توجد فصول في هذا الكتاب</div>}
          <div className="tocl">
            {flat.map((t, i) => (
              <div
                key={i}
                className={'tocr' + (cur === t ? ' cur' : '')}
                onClick={() => {
                  rendRef.current?.display(t.href);
                  setSheet('');
                  setUi(false);
                }}
              >
                {String(t.label).trim()}
              </div>
            ))}
          </div>
        </div>
      )}
      {sheet === 'text' && (
        <div className="sheet">
          <div className="grab" />
          <h3>إعدادات القراءة</h3>
          <div className="chips">
            {(Object.keys(THEMES) as (keyof typeof THEMES)[]).map((k) => (
              <span key={k} className={settings.theme === k ? 'on' : ''} onClick={() => set({ theme: k })}>{THEMES[k].name}</span>
            ))}
          </div>
          <div className="chips">
            <span className={settings.font === 'serif' ? 'on' : ''} onClick={() => set({ font: 'serif' })}>نسخ</span>
            <span className={settings.font === 'sans' ? 'on' : ''} onClick={() => set({ font: 'sans' })}>عصري</span>
            <span className={settings.justify ? 'on' : ''} onClick={() => set({ justify: !settings.justify })}>ضبط الأسطر</span>
          </div>
          <Slider label="حجم الخط" value={settings.size} min={14} max={34} step={1} on={(v) => set({ size: v })} />
          <Slider label="تباعد الأسطر" value={settings.line} min={1.4} max={2.8} step={0.1} fmt={(v) => ar(v.toFixed(1).replace('.', '٫'))} on={(v) => set({ line: v })} />
          <Slider label="الهوامش" value={settings.margin} min={8} max={48} step={2} on={(v) => set({ margin: v })} />
        </div>
      )}
    </div>
  );
}
