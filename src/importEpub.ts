import ePub from 'epubjs';
import { Book, saveFile } from './db';
import { hashColor, uid } from './util';

async function readCover(url: string) {
  try {
    const blob = await (await fetch(url)).blob();
    const bmp = await createImageBitmap(blob);
    const w = 300;
    const h = Math.round((300 * bmp.height) / bmp.width);
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    c.getContext('2d')!.drawImage(bmp, 0, 0, w, h);
    const s = document.createElement('canvas');
    s.width = 8;
    s.height = 8;
    const sx = s.getContext('2d')!;
    sx.drawImage(bmp, 0, 0, 8, 8);
    const d = sx.getImageData(0, 0, 8, 8).data;
    let r = 0, g = 0, b = 0;
    const n = d.length / 4;
    for (let i = 0; i < d.length; i += 4) {
      r += d[i];
      g += d[i + 1];
      b += d[i + 2];
    }
    r = Math.round((r / n) * 0.85);
    g = Math.round((g / n) * 0.85);
    b = Math.round((b / n) * 0.85);
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    return {
      data: c.toDataURL('image/jpeg', 0.8),
      color: `rgb(${r},${g},${b})`,
      ink: lum > 140 ? '#1a1a1a' : '#ffffff',
    };
  } catch {
    return null;
  }
}

export async function importEpub(file: File): Promise<Book> {
  const buf = await file.arrayBuffer();
  const book: any = ePub();
  await book.open(buf.slice(0), 'binary');
  await book.ready;
  const md: any = await book.loaded.metadata;
  const lang = String(md.language || '');
  const rtl = md.direction === 'rtl' || /^(ar|fa|ur|he)/i.test(lang);
  let cover: any = null;
  try {
    const u = await book.coverUrl();
    if (u) cover = await readCover(u);
  } catch {}
  const title = md.title || file.name.replace(/\.epub$/i, '');
  const id = uid();
  await saveFile(id, buf);
  try {
    book.destroy();
  } catch {}
  return {
    id,
    title,
    author: md.creator || '',
    cover: cover?.data,
    color: cover?.color || hashColor(title),
    ink: cover?.ink || '#ffffff',
    rtl,
    percent: 0,
    addedAt: Date.now(),
  };
}
