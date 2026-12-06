export const ar = (n: number | string) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[+d]);
export const pct = (p: number) => ar(Math.round((p || 0) * 100)) + '٪';

export function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

export function hashColor(s: string) {
  return `hsl(${hash(s) % 360} 42% 30%)`;
}

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
