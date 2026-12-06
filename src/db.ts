import { get, set, del } from 'idb-keyval';

export type Book = {
  id: string;
  title: string;
  author: string;
  cover?: string;
  color: string;
  ink: string;
  rtl: boolean;
  cfi?: string;
  percent: number;
  locations?: string;
  addedAt: number;
  lastRead?: number;
};

export type Settings = {
  theme: 'space' | 'ivory' | 'sepia';
  font: 'serif' | 'sans';
  size: number;
  line: number;
  margin: number;
  justify: boolean;
  shelf: 'covers' | 'spines';
};

export const defaultSettings: Settings = {
  theme: 'space',
  font: 'serif',
  size: 22,
  line: 2.0,
  margin: 24,
  justify: true,
  shelf: 'covers',
};

export const loadBooks = async (): Promise<Book[]> => (await get('library')) ?? [];
export const saveBooks = (b: Book[]) => set('library', b);
export const saveFile = (id: string, buf: ArrayBuffer) => set('file:' + id, buf);
export const loadFile = (id: string): Promise<ArrayBuffer | undefined> => get('file:' + id);
export const removeFile = (id: string) => del('file:' + id);
export const loadSettings = async (): Promise<Settings> => ({ ...defaultSettings, ...((await get('settings')) ?? {}) });
export const saveSettings = (s: Settings) => set('settings', s);
