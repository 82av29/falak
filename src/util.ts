export const ar = (n: number | string) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[+d]);
export const pct = (p: number) => ar(Math.round((p || 0) * 100)) + '٪';

export function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

function hsl2hex(h: number, s: number, l: number) {
  s /= 100;
  l /= 100;
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return '#' + [f(0), f(8), f(4)].map((x) => Math.round(x * 255).toString(16).padStart(2, '0')).join('');
}
export const hashColor = (s: string) => hsl2hex(hash(s) % 360, 42, 30);

let _cx: CanvasRenderingContext2D | null = null;
export function toHex(c: string) {
  try {
    if (!_cx) _cx = document.createElement('canvas').getContext('2d');
    _cx!.fillStyle = '#000';
    _cx!.fillStyle = c;
    const v = _cx!.fillStyle as string;
    return v.startsWith('#') ? v : '#333333';
  } catch {
    return '#333333';
  }
}

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

export function booksCount(n: number) {
  if (n === 0) return 'لا توجد كتب';
  if (n === 1) return 'كتاب واحد';
  if (n === 2) return 'كتابان';
  return ar(n) + (n <= 10 ? ' كتب' : ' كتابًا');
}

export const TASHKEEL = /[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/;
export function normMap(s: string) {
  let n = '';
  const map: number[] = [];
  for (let i = 0; i < s.length; i++) {
    let c = s[i];
    if (TASHKEEL.test(c)) continue;
    if ('أإآٱ'.includes(c)) c = 'ا';
    else if (c === 'ى') c = 'ي';
    n += c.toLowerCase();
    map.push(i);
  }
  return { n, map };
}

export function fmtMin(m: number) {
  if (m < 60) return ar(Math.round(m)) + ' د';
  return ar(Math.floor(m / 60)) + ' س ' + ar(Math.round(m % 60)) + ' د';
}

export function fileToDataUrl(file: File, maxW = 1080, q = 0.75): Promise<string> {
  return new Promise((res, rej) => {
    const fr = new FileReader();
    fr.onload = () => {
      const img = new Image();
      img.onload = () => {
        const w = Math.min(maxW, img.naturalWidth);
        const h = Math.round((img.naturalHeight * w) / img.naturalWidth);
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        c.getContext('2d')!.drawImage(img, 0, 0, w, h);
        res(c.toDataURL('image/jpeg', q));
      };
      img.onerror = rej;
      img.src = String(fr.result);
    };
    fr.onerror = rej;
    fr.readAsDataURL(file);
  });
}
