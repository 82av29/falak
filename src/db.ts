import { get, set, del } from 'idb-keyval';
import type { ThemeId, CustomTheme } from './theme';
import { defaultCustom } from './theme';

export type SpineStyle = { mode: 'auto' | 'pattern' | 'image'; pattern?: number; image?: string };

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
  words?: number[];
  favorite?: boolean;
  shelf?: string;
  spine?: SpineStyle;
  addedAt: number;
  lastRead?: number;
};

export type Settings = {
  theme: ThemeId;
  custom: CustomTheme;
  font: 'amiri' | 'naskh' | 'ruqaa' | 'plex';
  size: number;
  line: number;
  para: number;
  align: 'justify' | 'start' | 'center';
  tashkeel: boolean;
  indent: boolean;
  margin: number;
  width: number;
  flip: 'paged' | 'scroll';
  brightness: number;
  warmth: number;
  keepAwake: boolean;
  hideStatus: boolean;
  ttsRate: number;
  ttsAuto: boolean;
  dict: boolean;
  goal: number;
  hlColors: string[];
  shelf: 'covers' | 'spines';
};

export const defaultSettings: Settings = {
  theme: 'space',
  custom: defaultCustom,
  font: 'amiri',
  size: 22,
  line: 2.0,
  para: 6,
  align: 'justify',
  tashkeel: true,
  indent: true,
  margin: 24,
  width: 100,
  flip: 'paged',
  brightness: 100,
  warmth: 0,
  keepAwake: true,
  hideStatus: false,
  ttsRate: 1,
  ttsAuto: true,
  dict: true,
  goal: 30,
  hlColors: ['#F4C873', '#9FD8C8', '#F2A6B8', '#A9B8F2', '#F5B38E'],
  shelf: 'covers',
};

export type Note = {
  id: string;
  kind: 'hl' | 'note' | 'ref' | 'bm';
  cfi: string;
  text: string;
  color: string;
  note?: string;
  chapter?: string;
  at: number;
};
export type Card = { id: string; title: string; text: string; png: string; at: number };
export type Stats = { days: Record<string, number>; perBook: Record<string, number> };

export const loadBooks = async (): Promise<Book[]> => (await get('library')) ?? [];
export const saveBooks = (b: Book[]) => set('library', b);
export const saveFile = (id: string, buf: ArrayBuffer) => set('file:' + id, buf);
export const loadFile = (id: string): Promise<ArrayBuffer | undefined> => get('file:' + id);
export const removeFile = async (id: string) => {
  await del('file:' + id);
  await del('notes:' + id);
};
export const loadSettings = async (): Promise<Settings> => {
  const s: any = (await get('settings')) ?? {};
  // migrate older alpha values
  if (s.font === 'serif') s.font = 'amiri';
  if (s.font === 'sans') s.font = 'plex';
  if (typeof s.justify === 'boolean') {
    s.align = s.justify ? 'justify' : 'start';
    delete s.justify;
  }
  if (!['space', 'ivory', 'sepia', 'forest', 'indigo', 'plum', 'custom'].includes(s.theme)) s.theme = 'space';
  return { ...defaultSettings, ...s, custom: { ...defaultCustom, ...(s.custom || {}) } };
};
export const saveSettings = (s: Settings) => set('settings', s);

export const loadNotes = async (id: string): Promise<Note[]> => (await get('notes:' + id)) ?? [];
export const saveNotes = (id: string, n: Note[]) => set('notes:' + id, n);

export const loadCards = async (): Promise<Card[]> => (await get('cards')) ?? [];
export const saveCards = (c: Card[]) => set('cards', c);

export const loadStats = async (): Promise<Stats> => (await get('stats')) ?? { days: {}, perBook: {} };
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export async function addSeconds(bookId: string, secs: number) {
  if (secs <= 0) return;
  const st = await loadStats();
  const k = dayKey();
  st.days[k] = (st.days[k] || 0) + secs;
  st.perBook[bookId] = (st.perBook[bookId] || 0) + secs;
  await set('stats', st);
}
export const saveStats = (s: Stats) => set('stats', s);
