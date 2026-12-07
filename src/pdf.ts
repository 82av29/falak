import * as pdfjs from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.js?url';
import JSZip from 'jszip';
import { ar, uid } from './util';

(pdfjs as any).GlobalWorkerOptions.workerSrc = workerUrl;

export type Item = { s: string; x: number; w: number };
export type PLine = { items: Item[]; y: number; h: number };
export type Analysis = {
  n: number;
  pages: PLine[][];
  outline: { title: string; page: number }[];
  textPages: number;
  avgChars: number;
  presentation: number;
  spaced: boolean;
  reversed: boolean;
  hdr: Set<string>;
  bodyH: number;
  cover?: string;
};
export type Check = { s: 'ok' | 'warn' | 'no'; l: string; d: string };
export type Verdict = { level: 'ok' | 'warn' | 'no'; title: string; desc: string; checks: Check[] };
export type Opts = { headers: boolean; merge: boolean; fix: boolean };
export type Para = { t: string; h?: boolean };
export type Chap = { title: string; page: number };

const AR = /[\u0600-\u06FF]/g;
const normKey = (t: string) => t.replace(/[0-9٠-٩]+/g, '#').replace(/\s+/g, ' ').trim();
const TERM = /[.!؟?۔:»"”)]\s*$/;

export function lineText(L: PLine, visual: boolean): string {
  const arc = L.items.reduce((a, i) => a + (i.s.match(AR) || []).length, 0);
  const tot = L.items.reduce((a, i) => a + i.s.length, 0) || 1;
  const rtl = arc / tot > 0.3;
  if (visual && rtl) {
    const it = [...L.items].sort((a, b) => a.x - b.x);
    let t = '';
    let prev: Item | null = null;
    for (const i of it) {
      if (prev && i.x - (prev.x + prev.w) > 0.25 * L.h && !t.endsWith(' ')) t += ' ';
      t += i.s;
      prev = i;
    }
    return Array.from(t).reverse().join('');
  }
  const it = [...L.items].sort((a, b) => (rtl ? b.x - a.x : a.x - b.x));
  let t = '';
  let prev: Item | null = null;
  for (const i of it) {
    if (prev) {
      const gap = rtl ? prev.x - (i.x + i.w) : i.x - (prev.x + prev.w);
      if (gap > 0.2 * L.h && !t.endsWith(' ') && !i.s.startsWith(' ')) t += ' ';
    }
    t += i.s;
    prev = i;
  }
  return t;
}

export async function analyzePdf(buf: ArrayBuffer, onProg: (i: number, n: number) => void): Promise<Analysis> {
  const doc = await (pdfjs as any).getDocument({ data: new Uint8Array(buf) }).promise;
  const n: number = doc.numPages;
  const pages: PLine[][] = [];
  for (let p = 1; p <= n; p++) {
    onProg(p, n);
    const pg = await doc.getPage(p);
    const tc = await pg.getTextContent();
    const arr = (tc.items as any[])
      .filter((it) => typeof it.str === 'string' && it.str.trim() !== '')
      .map((it) => ({ s: it.str as string, x: it.transform[4] as number, y: it.transform[5] as number, h: Math.abs(it.height) || Math.abs(it.transform[3]) || 10, w: (it.width as number) || 0 }));
    arr.sort((a, b) => b.y - a.y || a.x - b.x);
    const lines: PLine[] = [];
    for (const it of arr) {
      const L = lines[lines.length - 1];
      if (L && Math.abs(L.y - it.y) < Math.max(2, 0.5 * Math.min(L.h, it.h))) {
        L.items.push({ s: it.s, x: it.x, w: it.w });
        L.h = Math.max(L.h, it.h);
      } else lines.push({ items: [{ s: it.s, x: it.x, w: it.w }], y: it.y, h: it.h });
    }
    pages.push(lines);
    try {
      pg.cleanup();
    } catch {}
  }

  const txt = (lines: PLine[], vis = false) => lines.map((l) => lineText(l, vis));
  let chars = 0;
  let textPages = 0;
  pages.forEach((ls) => {
    const c = txt(ls).join('').length;
    chars += c;
    if (c >= 40) textPages++;
  });
  const sample = pages.slice(0, 40).map((ls) => txt(ls).join('\n')).join('\n').normalize('NFKC');
  const arabicLetters = (sample.match(AR) || []).length || 1;
  const rawSample = pages.slice(0, 40).map((ls) => txt(ls).join('\n')).join('\n');
  const presentation = (rawSample.match(/[\uFB50-\uFDFF\uFE70-\uFEFF]/g) || []).length / arabicLetters;
  const toks = sample.split(/\s+/).filter((t) => AR.test(t));
  AR.lastIndex = 0;
  const spaced = toks.length > 200 && toks.filter((t) => t.length === 1).length / toks.length > 0.35;
  const fw = (sample.match(/(?:^|\s)(في|من|على|إلى|عن|أن|هذا|التي|الذي)(?=\s|$)/g) || []).length;
  const rv = (sample.match(/(?:^|\s)(يف|نم|ىلع|ىلإ|نع|نأ|اذه|يتلا|يذلا)(?=\s|$)/g) || []).length;
  const reversed = rv > 10 && rv > fw * 1.5;

  const hcount = new Map<string, number>();
  pages.forEach((ls) => {
    const t = txt(ls, reversed);
    const keys = new Set<string>();
    [0, 1, t.length - 2, t.length - 1].forEach((i) => t[i] && keys.add(normKey(t[i])));
    keys.forEach((k) => hcount.set(k, (hcount.get(k) || 0) + 1));
  });
  const hdr = new Set<string>();
  hcount.forEach((c, k) => {
    if (c >= Math.max(3, Math.ceil(n * 0.25)) && k && k !== '#') hdr.add(k);
  });
  const hs = pages.flat().map((l) => l.h).sort((a, b) => a - b);
  const bodyH = hs.length ? hs[Math.floor(hs.length / 2)] : 10;

  let outline: { title: string; page: number }[] = [];
  try {
    const ol = await doc.getOutline();
    if (ol && ol.length) {
      let top = ol;
      if (top.length === 1 && top[0].items && top[0].items.length) top = top[0].items;
      for (const it of top) {
        try {
          let dest = it.dest;
          if (typeof dest === 'string') dest = await doc.getDestination(dest);
          if (dest && dest[0] != null) {
            const idx = typeof dest[0] === 'object' ? await doc.getPageIndex(dest[0]) : dest[0];
            outline.push({ title: String(it.title).trim(), page: idx });
          }
        } catch {}
      }
    }
  } catch {}
  outline.sort((a, b) => a.page - b.page);
  outline = outline.filter((o, i) => i === 0 || o.page !== outline[i - 1].page);

  let cover: string | undefined;
  try {
    const pg = await doc.getPage(1);
    const vp = pg.getViewport({ scale: 0.7 });
    const c = document.createElement('canvas');
    c.width = vp.width;
    c.height = vp.height;
    await pg.render({ canvasContext: c.getContext('2d')!, viewport: vp }).promise;
    cover = c.toDataURL('image/jpeg', 0.8);
  } catch {}

  return { n, pages, outline, textPages, avgChars: chars / n, presentation, spaced, reversed, hdr, bodyH, cover };
}

export function verdictOf(a: Analysis): Verdict {
  const ratio = a.textPages / a.n;
  if (a.avgChars < 25 || ratio < 0.3)
    return {
      level: 'no',
      title: 'التحويل غير ممكن حاليًا',
      desc: 'هذا الملف عبارة عن صور ممسوحة ضوئيًا، ولا يحتوي نصًا نستخرجه.',
      checks: [
        { s: 'no', l: 'لا يوجد نص قابل للاستخراج', d: 'الصفحات صور وليست نصًا' },
        { s: 'no', l: 'التعرف الضوئي (OCR) غير متاح', d: 'قد نضيفه لاحقًا، لكنه بطيء ودقته متوسطة للعربي' },
      ],
    };
  const checks: Check[] = [];
  checks.push({ s: ratio >= 0.85 ? 'ok' : 'warn', l: 'نص قابل للاستخراج', d: ar(Math.round(ratio * 100)) + '٪ من الصفحات' });
  if (a.reversed) checks.push({ s: 'warn', l: 'ترتيب الحروف مضطرب', d: 'النص يبدو معكوسًا، سنحاول إصلاحه تلقائيًا' });
  else if (a.spaced) checks.push({ s: 'warn', l: 'الحروف مفصولة', d: 'بعض الكلمات قد تتقطع، راجع النتيجة قبل الحفظ' });
  else checks.push({ s: 'ok', l: 'الحروف العربية سليمة', d: a.presentation > 0.2 ? 'ستُوحَّد أشكال الحروف تلقائيًا' : 'الترتيب والاتجاه صحيحان' });
  checks.push(a.outline.length >= 2 ? { s: 'ok', l: 'فصول مكتشفة', d: ar(a.outline.length) + ' فصلًا من فهرس الملف' } : { s: 'warn', l: 'لا يوجد فهرس', d: 'سنقترح فصولًا من العناوين الكبيرة، وتعدّلها أنت' });
  checks.push({ s: 'ok', l: 'ترويسات وأرقام صفحات', d: a.hdr.size ? 'ستُحذف تلقائيًا' : 'لم نجد ترويسات متكررة' });
  const warn = checks.some((c) => c.s === 'warn');
  return warn
    ? { level: 'warn', title: 'ممكن، لكن بجودة متوسطة', desc: 'سنحوّله ونعرض لك ما يحتاج مراجعة قبل الحفظ.', checks }
    : { level: 'ok', title: 'التحويل ممكن · جودة عالية', desc: 'الملف نصي وسليم، ونتوقع نتيجة مرتبة بدون تعديلات كثيرة.', checks };
}

export function cleanPages(a: Analysis, o: Opts): Para[][] {
  const visual = o.fix && a.reversed;
  const out: Para[][] = [];
  for (const lines of a.pages) {
    const all = lines
      .map((L) => {
        let t = lineText(L, visual);
        if (o.fix) t = t.normalize('NFKC');
        t = t.replace(/\s+/g, ' ').trim();
        const xs = L.items.map((i) => i.x);
        const xe = L.items.map((i) => i.x + i.w);
        return { t, h: L.h, y: L.y, w: Math.max(...xe) - Math.min(...xs) };
      })
      .filter((l) => l.t);
    const ls = o.headers
      ? all.filter((l, i) => {
          const edge = i < 2 || i >= all.length - 2;
          return !(edge && (a.hdr.has(normKey(l.t)) || /^[\d٠-٩\s\-–.]+$/.test(l.t)));
        })
      : all;
    const maxW = Math.max(1, ...ls.map((l) => l.w));
    const paras: Para[] = [];
    let cur: Para | null = null;
    let prev: any = null;
    for (const l of ls) {
      const heading = l.h > a.bodyH * 1.25 && l.t.length < 80 && l.t.split(' ').length <= 10;
      if (heading) {
        if (cur) paras.push(cur);
        cur = null;
        paras.push({ t: l.t, h: true });
        prev = null;
        continue;
      }
      if (!o.merge) {
        paras.push({ t: l.t });
        prev = l;
        continue;
      }
      const gap = prev ? Math.abs(prev.y - l.y) : 0;
      const brk = !cur || (prev && gap > 1.7 * Math.max(prev.h, l.h)) || (prev && prev.w < 0.72 * maxW && TERM.test(prev.t));
      if (brk) {
        if (cur) paras.push(cur);
        cur = { t: l.t };
      } else cur!.t += ' ' + l.t;
      prev = l;
    }
    if (cur) paras.push(cur);
    out.push(paras);
  }
  if (o.merge) {
    for (let p = 1; p < out.length; p++) {
      const prev = out[p - 1], cur = out[p];
      if (!prev.length || !cur.length) continue;
      const last = prev[prev.length - 1], first = cur[0];
      if (!last.h && !first.h && !TERM.test(last.t)) {
        last.t += ' ' + first.t;
        cur.shift();
      }
    }
  }
  return out;
}

export function detectChapters(a: Analysis, pages: Para[][]): Chap[] {
  let ch: Chap[] = [];
  if (a.outline.length >= 2) ch = a.outline.map((o) => ({ title: o.title, page: o.page }));
  else {
    const re = /^(الفصل|الباب|القسم|الجزء|المقدمة|الخاتمة|تمهيد|مقدمة|فصل)/;
    pages.forEach((ps, i) => ps.forEach((p) => p.h && re.test(p.t) && ch.push({ title: p.t, page: i })));
  }
  const seen = new Set<number>();
  ch = ch.filter((c) => (seen.has(c.page) ? false : (seen.add(c.page), true))).sort((x, y) => x.page - y.page);
  if (ch.length < 2) {
    const n = pages.length;
    const k = Math.max(1, Math.round(n / 25));
    const size = Math.ceil(n / k);
    ch = [];
    for (let i = 0; i < k; i++) ch.push({ title: 'الجزء ' + ar(i + 1), page: i * size });
  } else if (ch[0].page > 0) ch.unshift({ title: 'البداية', page: 0 });
  return ch;
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const xhtml = (title: string, body: string) =>
  `<?xml version="1.0" encoding="utf-8"?><!DOCTYPE html><html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="ar" lang="ar" dir="rtl"><head><meta charset="utf-8"/><title>${esc(title)}</title><link rel="stylesheet" type="text/css" href="style.css"/></head><body>${body}</body></html>`;

export async function buildEpub(pages: Para[][], chs: Chap[], meta: { title: string; author: string }, cover?: string): Promise<Blob> {
  const zip = new JSZip();
  zip.file('mimetype', 'application/epub+zip', { compression: 'STORE' });
  zip.file('META-INF/container.xml', '<?xml version="1.0"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>');
  const id = 'urn:uuid:' + uid();
  const files = chs.map((c, i) => ({ href: `c${i + 1}.xhtml`, id: `c${i + 1}`, title: c.title, page: c.page, end: chs[i + 1] ? chs[i + 1].page : pages.length }));
  files.forEach((f) => {
    let body = `<h1>${esc(f.title)}</h1>`;
    for (let p = f.page; p < f.end; p++)
      for (const para of pages[p] || []) {
        if (para.h && para.t.trim() === f.title.trim()) continue;
        body += para.h ? `<h2>${esc(para.t)}</h2>` : `<p>${esc(para.t)}</p>`;
      }
    zip.file('OEBPS/' + f.href, xhtml(f.title, body));
  });
  zip.file('OEBPS/style.css', 'body{direction:rtl;text-align:justify;line-height:1.9}h1,h2{text-align:center}p{margin:0 0 .6em}');
  zip.file('OEBPS/nav.xhtml', xhtml('الفهرس', `<nav epub:type="toc" id="toc"><ol>${files.map((f) => `<li><a href="${f.href}">${esc(f.title)}</a></li>`).join('')}</ol></nav>`));
  zip.file('OEBPS/toc.ncx', `<?xml version="1.0" encoding="utf-8"?><ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1"><head><meta name="dtb:uid" content="${id}"/></head><docTitle><text>${esc(meta.title)}</text></docTitle><navMap>${files.map((f, i) => `<navPoint id="n${i + 1}" playOrder="${i + 1}"><navLabel><text>${esc(f.title)}</text></navLabel><content src="${f.href}"/></navPoint>`).join('')}</navMap></ncx>`);
  if (cover) zip.file('OEBPS/cover.jpg', cover.split(',')[1], { base64: true });
  const man =
    '<item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/><item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/><item id="css" href="style.css" media-type="text/css"/>' +
    (cover ? '<item id="cover-img" href="cover.jpg" media-type="image/jpeg" properties="cover-image"/>' : '') +
    files.map((f) => `<item id="${f.id}" href="${f.href}" media-type="application/xhtml+xml"/>`).join('');
  zip.file(
    'OEBPS/content.opf',
    `<?xml version="1.0" encoding="utf-8"?><package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="uid" xml:lang="ar"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="uid">${id}</dc:identifier><dc:title>${esc(meta.title)}</dc:title>${meta.author ? `<dc:creator>${esc(meta.author)}</dc:creator>` : ''}<dc:language>ar</dc:language><meta property="dcterms:modified">${new Date().toISOString().replace(/\.\d+Z$/, 'Z')}</meta>${cover ? '<meta name="cover" content="cover-img"/>' : ''}</metadata><manifest>${man}</manifest><spine toc="ncx" page-progression-direction="rtl">${files.map((f) => `<itemref idref="${f.id}"/>`).join('')}</spine></package>`
  );
  return zip.generateAsync({ type: 'blob', mimeType: 'application/epub+zip', compression: 'DEFLATE' });
}
