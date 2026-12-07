import { useRef, useState } from 'react';
import { Book, Settings, Stats, Note, Card, loadCards, saveCards, loadNotes, saveNotes, loadStats, saveStats } from './db';
import { PRESETS, defaultCustom, resolveTheme } from './theme';
import { Header, Group, Row, Switch, Seg, Slider } from './ui';
import { TextControls } from './Controls';
import { FONT_NAMES } from './typeset';
import { shareFile, b64 } from './share';
import { fileToDataUrl, ar } from './util';
import Stars from './Stars';

type SP = { settings: Settings; onSettings: (s: Settings) => void };

export function SettingsTab({ settings, onSettings, go }: SP & { go: (n: string) => void }) {
  const th = resolveTheme(settings);
  const set = (p: Partial<Settings>) => onSettings({ ...settings, ...p });
  return (
    <div className="screen">
      <Stars density={th.density} image={th.image} />
      <div className="head"><h1>الإعدادات</h1></div>
      <Group title="المظهر">
        <Row icon="theme" label="الثيم" value={th.name} onClick={() => go('themes')} last />
      </Group>
      <Group title="القراءة">
        <Row icon="font" label="الخط والنص" value={FONT_NAMES[settings.font] + ' · ' + ar(settings.size)} onClick={() => go('text')} />
        <div className="rowi"><span className="ric"><svg className="ic" viewBox="0 0 24 24" width="20" height="20"><path d="M5 18h14M8 9c1-2 3-2 4 0 1-2 3-2 4 0" /></svg></span><div style={{ flex: 1 }}><Switch label="إظهار التشكيل" on={settings.tashkeel} set={(v) => set({ tashkeel: v })} /></div></div>
        <Row icon="flip" label="طريقة التصفح" value={settings.flip === 'paged' ? 'تقليب' : 'تمرير'} onClick={() => set({ flip: settings.flip === 'paged' ? 'scroll' : 'paged' })} last />
      </Group>
      <Group title="المكتبة والبيانات">
        <Row icon="books" label="عرض الكتب" value={settings.shelf === 'covers' ? 'أغلفة' : 'كعوب'} onClick={() => set({ shelf: settings.shelf === 'covers' ? 'spines' : 'covers' })} />
        <Row icon="backup" label="نسخ احتياطي واستعادة" onClick={() => go('backup')} last />
      </Group>
      <Group title="حول">
        <Row icon="info" label="عن التطبيق والتراخيص" onClick={() => go('about')} last />
      </Group>
    </div>
  );
}

export function TextScreen({ settings, onSettings, onBack }: SP & { onBack: () => void }) {
  return (
    <div className="full scroll">
      <Header title="الخط والنص" onBack={onBack} />
      <div className="pad"><TextControls s={settings} set={(p) => onSettings({ ...settings, ...p })} /></div>
    </div>
  );
}

export function ThemesScreen({ settings, onSettings, onBack, onCustom }: SP & { onBack: () => void; onCustom: () => void }) {
  const th = resolveTheme(settings);
  const ids = ['space', 'ivory', 'sepia', 'forest', 'indigo', 'plum'];
  return (
    <div className="full scroll">
      <Stars density={th.density} image={th.image} />
      <Header title="الثيمات" onBack={onBack} />
      <div className="pad rel">
        <div className="tprev" style={{ background: th.bg, color: th.fg }}>
          كان المطر يطرق زجاج النافذة، وفتحت الدفتر وقرأت: «<span style={{ background: th.accent + '55', borderRadius: 6, padding: '0 3px' }}>الذكريات لا تموت</span>».
        </div>
        <div className="lab">اختر ثيمًا</div>
        <div className="tgrid">
          {ids.map((k) => {
            const p = PRESETS[k];
            return (
              <div key={k} onClick={() => onSettings({ ...settings, theme: k as any })}>
                <div className={'tile' + (settings.theme === k ? ' on' : '')} style={{ background: p.bg }}>
                  {p.stars && <Stars density={25} />}
                  <i style={{ background: p.fg, width: '70%' }} />
                  <i style={{ background: p.fg, width: '50%', opacity: 0.5 }} />
                  <b style={{ background: p.accent }} />
                </div>
                <div className={'tname' + (settings.theme === k ? ' on' : '')}>{p.name}</div>
              </div>
            );
          })}
        </div>
        <div className="custcard" onClick={onCustom}>
          <span className="plus">+</span>
          <div><b>ثيم مخصص</b><div className="muted">ألوانك وخلفيتك</div></div>
        </div>
      </div>
    </div>
  );
}

export function CustomThemeScreen({ settings, onSettings, onBack }: SP & { onBack: () => void }) {
  const c = settings.custom;
  const file = useRef<HTMLInputElement>(null);
  const upd = (p: Partial<typeof c>) => onSettings({ ...settings, theme: 'custom', custom: { ...c, ...p } });
  const colorRow = (label: string, key: 'bg' | 'fg' | 'accent' | 'hl') => (
    <div className="colr">
      <span>{label}</span>
      <label className="swatch" style={{ background: c[key] }}>
        <input type="color" value={c[key]} onChange={(e) => upd({ [key]: e.target.value } as any)} />
      </label>
    </div>
  );
  const th = resolveTheme({ ...settings, theme: 'custom' });
  return (
    <div className="full scroll">
      <Stars density={th.density} image={th.image} />
      <Header title="ثيم مخصص" onBack={onBack} />
      <div className="pad rel">
        <div className="tprev" style={{ background: c.bg, color: c.fg }}>
          فتحت الدفتر القديم، وقرأت: «<span style={{ background: c.hl + '66', borderRadius: 6, padding: '0 3px' }}>الذكريات لا تموت</span>».
        </div>
        {colorRow('لون الصفحة', 'bg')}
        {colorRow('لون النص', 'fg')}
        {colorRow('اللون المميز', 'accent')}
        {colorRow('لون التظليل', 'hl')}
        <div className="lab">خلفية التطبيق</div>
        <Seg opts={['لون', 'نجوم', 'صورة']} on={['color', 'stars', 'image'].indexOf(c.bgType)} set={(i) => upd({ bgType: (['color', 'stars', 'image'] as const)[i] })} />
        {c.bgType === 'stars' && <Slider label="كثافة النجوم" value={c.density} min={0} max={100} step={5} fmt={(v) => ar(v) + '٪'} on={(v) => upd({ density: v })} />}
        {c.bgType === 'image' && (
          <>
            <button className="ghost wide" style={{ marginTop: 12 }} onClick={() => file.current?.click()}>{c.image ? 'تغيير الصورة' : 'اختيار صورة'}</button>
            <input ref={file} type="file" accept="image/*" hidden onChange={async (e) => { const f = e.target.files?.[0]; if (f) upd({ image: await fileToDataUrl(f, 1080, 0.7) }); e.target.value = ''; }} />
          </>
        )}
        <div className="muted" style={{ margin: '14px 4px' }}>الخلفية (نجوم أو صورة) تظهر في المكتبة والقوائم فقط، وتختفي أثناء القراءة ليبقى النص صافيًا.</div>
        <div className="qbtns">
          <button className="primary grow" onClick={onBack}>حفظ الثيم</button>
          <button className="ghost" onClick={() => onSettings({ ...settings, theme: 'custom', custom: defaultCustom })}>إعادة</button>
        </div>
      </div>
    </div>
  );
}

export function BackupScreen({ settings, books, onSettings, onBack, patch }: SP & { books: Book[]; onBack: () => void; patch: (id: string, p: Partial<Book>) => void }) {
  const [msg, setMsg] = useState('');
  const file = useRef<HTMLInputElement>(null);
  const exportAll = async () => {
    try {
      const notes: Record<string, Note[]> = {};
      for (const b of books) notes[b.id] = await loadNotes(b.id);
      const data = {
        app: 'falak',
        v: 1,
        settings,
        stats: await loadStats(),
        cards: await loadCards(),
        notes,
        books: books.map(({ id, title, cfi, percent, favorite, shelf, spine }) => ({ id, title, cfi, percent, favorite, shelf, spine })),
      };
      await shareFile('falak-backup-' + Date.now() + '.json', b64(JSON.stringify(data)), 'نسخة فلك الاحتياطية');
    } catch {
      setMsg('تعذّر التصدير');
    }
  };
  const importAll = async (f: File) => {
    try {
      const d = JSON.parse(await f.text());
      if (d.app !== 'falak') throw new Error('x');
      if (d.settings) onSettings({ ...settings, ...d.settings });
      if (d.stats) {
        const cur: Stats = await loadStats();
        Object.entries(d.stats.days || {}).forEach(([k, v]: any) => (cur.days[k] = Math.max(cur.days[k] || 0, v)));
        Object.entries(d.stats.perBook || {}).forEach(([k, v]: any) => (cur.perBook[k] = Math.max(cur.perBook[k] || 0, v)));
        await saveStats(cur);
      }
      if (d.cards) {
        const cur: Card[] = await loadCards();
        const ids = new Set(cur.map((c) => c.id));
        await saveCards([...cur, ...d.cards.filter((c: Card) => !ids.has(c.id))]);
      }
      let matched = 0;
      for (const b of d.books || []) {
        if (books.find((x) => x.id === b.id)) {
          matched++;
          patch(b.id, { cfi: b.cfi, percent: b.percent, favorite: b.favorite, shelf: b.shelf, spine: b.spine });
          const old = await loadNotes(b.id);
          const ids = new Set(old.map((n) => n.id));
          await saveNotes(b.id, [...old, ...((d.notes || {})[b.id] || []).filter((n: Note) => !ids.has(n.id))]);
        }
      }
      setMsg('تمت الاستعادة. طُبّقت على ' + ar(matched) + ' كتابًا موجودًا في مكتبتك.');
    } catch {
      setMsg('الملف ليس نسخة احتياطية صالحة');
    }
  };
  return (
    <div className="full scroll">
      <Header title="نسخ احتياطي واستعادة" onBack={onBack} />
      <div className="pad">
        <p className="muted" style={{ lineHeight: 1.9 }}>تشمل النسخة: الإعدادات، التظليلات والملاحظات، بطاقات الاقتباس، الإحصاءات، ومكان القراءة. ملفات الكتب نفسها لا تدخل في النسخة، فأعد استيرادها ثم استعد النسخة.</p>
        <button className="primary wide" onClick={exportAll}>تصدير نسخة احتياطية</button>
        <button className="ghost wide" style={{ marginTop: 10 }} onClick={() => file.current?.click()}>استعادة من ملف</button>
        <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) importAll(f); e.target.value = ''; }} />
        {msg && <div className="toast" style={{ marginTop: 16 }}>{msg}</div>}
      </div>
    </div>
  );
}

export function AboutScreen({ onBack }: { onBack: () => void }) {
  return (
    <div className="full scroll">
      <Header title="عن التطبيق" onBack={onBack} />
      <div className="pad" style={{ lineHeight: 2 }}>
        <h2>فَلَك</h2>
        <p className="muted">قارئ روايات مفتوح المصدر. النسخة 0.2 ألفا.</p>
        <p>الرخصة: MIT. الكود متاح على GitHub.</p>
        <div className="lab">مكتبات مفتوحة المصدر مستخدمة</div>
        <p className="muted">epub.js (BSD-2) · pdf.js (Apache-2.0) · JSZip (MIT) · React (MIT) · Capacitor (MIT) · idb-keyval (Apache-2.0)</p>
        <p className="muted">الخطوط: أميري، نسخ، رقعة، IBM Plex Sans Arabic (رخصة OFL).</p>
      </div>
    </div>
  );
}
