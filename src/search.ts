import ePub from 'epubjs';
import { normMap } from './util';

export type Hit = { cfi: string; excerpt: string; before: string; match: string; after: string; index: number };

export async function searchBook(book: any, q: string, loose: boolean, onProg?: (i: number, n: number) => void): Promise<Hit[]> {
  const items: any[] = book.spine.spineItems || [];
  const nq = loose ? normMap(q).n : q.toLowerCase();
  if (!nq.trim()) return [];
  const out: Hit[] = [];
  for (let i = 0; i < items.length; i++) {
    onProg && onProg(i, items.length);
    const sec = items[i];
    try {
      await sec.load(book.load.bind(book));
      const doc: Document = sec.document;
      const walker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT);
      let node: any;
      while ((node = walker.nextNode())) {
        const txt: string = node.nodeValue || '';
        if (!txt.trim()) continue;
        const nm = loose ? normMap(txt) : { n: txt.toLowerCase(), map: Array.from({ length: txt.length }, (_, k) => k) };
        let at = nm.n.indexOf(nq);
        while (at >= 0) {
          const s = nm.map[at];
          const e = nm.map[at + nq.length - 1] + 1;
          const r = doc.createRange();
          r.setStart(node, s);
          r.setEnd(node, e);
          let cfi = '';
          try {
            cfi = sec.cfiFromRange(r);
          } catch {}
          if (cfi)
            out.push({
              cfi,
              index: i,
              before: txt.slice(Math.max(0, s - 40), s),
              match: txt.slice(s, e),
              after: txt.slice(e, e + 50),
              excerpt: txt.slice(Math.max(0, s - 40), e + 50),
            });
          if (out.length >= 300) {
            sec.unload();
            return out;
          }
          at = nm.n.indexOf(nq, at + nq.length);
        }
      }
    } catch {}
    try {
      sec.unload();
    } catch {}
  }
  return out;
}

export const cfiCompare = (a: string, b: string): number => {
  try {
    return new (ePub as any).CFI().compare(a, b);
  } catch {
    return 0;
  }
};
