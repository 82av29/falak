import { useEffect, useRef, useState } from 'react';
import { App as Cap } from '@capacitor/app';
import { StatusBar, Style } from '@capacitor/status-bar';
import { Book, Settings, defaultSettings, loadBooks, loadSettings, saveBooks, saveSettings, removeFile } from './db';
import { importEpub } from './importEpub';
import { applyThemeVars, lum, resolveTheme } from './theme';
import { handleBack } from './back';
import { Ic } from './icons';
import Library from './Library';
import Reader from './Reader';
import QuotesTab from './QuotesTab';
import StatsTab from './StatsTab';
import PdfFlow from './PdfFlow';
import { SettingsTab, TextScreen, ThemesScreen, CustomThemeScreen, BackupScreen, AboutScreen } from './SettingsScreens';

type Tab = 'library' | 'quotes' | 'stats' | 'settings';
type Over = '' | 'themes' | 'custom' | 'text' | 'backup' | 'about' | 'pdf';

export default function App() {
  const [books, setBooks] = useState<Book[]>([]);
  const [settings, setSettings] = useState<Settings>(defaultSettings);
  const [ready, setReady] = useState(false);
  const [tab, setTab] = useState<Tab>('library');
  const [over, setOver] = useState<Over>('');
  const [open, setOpen] = useState<{ id: string; cfi?: string } | null>(null);
  const [busy, setBusy] = useState('');
  const timer = useRef<any>(null);
  const overRef = useRef<Over>('');
  const openRef = useRef<typeof open>(null);
  overRef.current = over;
  openRef.current = open;

  useEffect(() => {
    (async () => {
      setBooks(await loadBooks());
      setSettings(await loadSettings());
      setReady(true);
    })();
    const h = Cap.addListener('backButton', () => {
      if (handleBack()) return;
      if (overRef.current) return setOver('');
      if (openRef.current) return setOpen(null);
      Cap.exitApp();
    });
    return () => {
      h.then((x) => x.remove());
    };
  }, []);

  const th = resolveTheme(settings);
  useEffect(() => {
    applyThemeVars(th);
    StatusBar.setBackgroundColor({ color: th.bg }).catch(() => {});
    StatusBar.setStyle({ style: lum(th.bg) < 140 ? Style.Dark : Style.Light }).catch(() => {});
  }, [settings.theme, settings.custom]);

  const persist = (next: Book[]) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => saveBooks(next), 500);
  };
  const patchBook = (id: string, patch: Partial<Book>) =>
    setBooks((prev) => {
      const next = prev.map((b) => (b.id === id ? { ...b, ...patch } : b));
      persist(next);
      return next;
    });
  const changeSettings = (s: Settings) => {
    setSettings(s);
    saveSettings(s);
  };

  const onImport = async (files: FileList | File[]) => {
    for (const f of Array.from(files)) {
      setBusy('جارٍ استيراد: ' + f.name);
      try {
        const b = await importEpub(f);
        setBooks((prev) => {
          const next = [b, ...prev];
          saveBooks(next);
          return next;
        });
      } catch {
        alert('تعذّر استيراد الملف: ' + f.name);
      }
    }
    setBusy('');
  };
  const onDelete = async (id: string) => {
    await removeFile(id);
    setBooks((prev) => {
      const next = prev.filter((b) => b.id !== id);
      saveBooks(next);
      return next;
    });
  };

  if (!ready) return <div className="boot" />;
  const book = open ? books.find((b) => b.id === open.id) : undefined;

  if (book)
    return (
      <Reader
        key={book.id + (open!.cfi || '')}
        book={book}
        startCfi={open!.cfi}
        settings={settings}
        onSettings={changeSettings}
        onBack={() => setOpen(null)}
        onPatch={(p) => patchBook(book.id, { ...p, lastRead: Date.now() })}
        onCustomTheme={() => { setOpen(null); setOver('custom'); }}
      />
    );

  if (over === 'themes') return <ThemesScreen settings={settings} onSettings={changeSettings} onBack={() => setOver('')} onCustom={() => setOver('custom')} />;
  if (over === 'custom') return <CustomThemeScreen settings={settings} onSettings={changeSettings} onBack={() => setOver('')} />;
  if (over === 'text') return <TextScreen settings={settings} onSettings={changeSettings} onBack={() => setOver('')} />;
  if (over === 'backup') return <BackupScreen settings={settings} books={books} onSettings={changeSettings} onBack={() => setOver('')} patch={patchBook} />;
  if (over === 'about') return <AboutScreen onBack={() => setOver('')} />;
  if (over === 'pdf')
    return (
      <PdfFlow
        onBack={() => setOver('')}
        onDone={async (f) => {
          setOver('');
          setTab('library');
          await onImport([f]);
        }}
      />
    );

  const navItems: [Tab, string, string][] = [
    ['library', 'المكتبة', 'books'],
    ['quotes', 'الاقتباسات', 'quote'],
    ['stats', 'إحصاءات', 'chart'],
    ['settings', 'الإعدادات', 'gear'],
  ];

  return (
    <>
      {tab === 'library' && (
        <Library
          books={books}
          settings={settings}
          busy={busy}
          onSettings={changeSettings}
          onOpen={(id) => setOpen({ id })}
          onImport={onImport}
          onPdf={() => setOver('pdf')}
          patch={patchBook}
          onDelete={onDelete}
        />
      )}
      {tab === 'quotes' && <QuotesTab books={books} onOpen={(id, cfi) => setOpen({ id, cfi })} />}
      {tab === 'stats' && <StatsTab books={books} settings={settings} />}
      {tab === 'settings' && <SettingsTab settings={settings} onSettings={changeSettings} go={(n) => setOver(n as Over)} />}
      <div className="nav">
        {navItems.map(([k, l, i]) => (
          <div key={k} className={'nv' + (tab === k ? ' on' : '')} onClick={() => setTab(k)}>
            <Ic n={i} />
            {l}
          </div>
        ))}
      </div>
    </>
  );
}
