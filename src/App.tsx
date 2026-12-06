import { useEffect, useRef, useState } from 'react';
import { App as Cap } from '@capacitor/app';
import { Book, Settings, defaultSettings, loadBooks, loadSettings, saveBooks, saveSettings, removeFile } from './db';
import { importEpub } from './importEpub';
import Library from './Library';
import Reader from './Reader';

export default function App() {
  const [books, setBooks] = useState<Book[]>([]);
  const [settings, setSettings] = useState<Settings>(defaultSettings);
  const [ready, setReady] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [busy, setBusy] = useState('');
  const openRef = useRef<string | null>(null);
  const timer = useRef<any>(null);
  openRef.current = openId;

  useEffect(() => {
    (async () => {
      setBooks(await loadBooks());
      setSettings(await loadSettings());
      setReady(true);
    })();
    const h = Cap.addListener('backButton', () => {
      if (openRef.current) setOpenId(null);
      else Cap.exitApp();
    });
    return () => {
      h.then((x) => x.remove());
    };
  }, []);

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

  const onImport = async (files: FileList) => {
    for (const f of Array.from(files)) {
      setBusy('جارٍ استيراد: ' + f.name);
      try {
        const b = await importEpub(f);
        setBooks((prev) => {
          const next = [b, ...prev];
          saveBooks(next);
          return next;
        });
      } catch (e) {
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
  const book = books.find((b) => b.id === openId);

  if (book)
    return (
      <Reader
        book={book}
        settings={settings}
        onSettings={changeSettings}
        onBack={() => setOpenId(null)}
        onPatch={(p) => patchBook(book.id, { ...p, lastRead: Date.now() })}
      />
    );

  return (
    <Library
      books={books}
      settings={settings}
      busy={busy}
      onSettings={changeSettings}
      onOpen={setOpenId}
      onImport={onImport}
      onDelete={onDelete}
    />
  );
}
