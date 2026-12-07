import { lum, mix } from './theme';

export type QStyle = 'classic' | 'bold' | 'paper' | 'minimal';
export type QOpts = {
  text: string;
  source: string;
  font: 'amiri' | 'naskh' | 'ruqaa' | 'plex';
  fmt: '4:5' | '1:1' | '9:16' | '16:9';
  bg: string;
  style: QStyle;
  size: number;
};

export const FMT: Record<string, [number, number]> = { '4:5': [1080, 1350], '1:1': [1080, 1080], '9:16': [1080, 1920], '16:9': [1920, 1080] };
const FAM: Record<string, string> = { amiri: 'Amiri', naskh: 'Noto Naskh Arabic', ruqaa: 'Aref Ruqaa', plex: 'IBM Plex Sans Arabic' };

export async function renderQuote(cv: HTMLCanvasElement, o: QOpts) {
  const [W, H] = FMT[o.fmt];
  cv.width = W;
  cv.height = H;
  const x = cv.getContext('2d')!;
  const fam = FAM[o.font];
  try {
    await document.fonts.load(`400 48px "${fam}"`);
    await document.fonts.load(`700 48px "${fam}"`);
    await document.fonts.load(`700 48px "Amiri"`);
  } catch {}
  const dark = lum(o.bg) < 140;
  const fg = dark ? '#F5F1E6' : '#1D1B16';
  const gold = dark ? '#F4C873' : '#8A5A00';
  const mut = dark ? '#A8A292' : '#6B6558';
  x.fillStyle = o.bg;
  x.fillRect(0, 0, W, H);
  if (o.style === 'paper') {
    x.strokeStyle = mix(o.bg, fg, 0.08);
    x.lineWidth = 2;
    for (let y = 140; y < H; y += 70) {
      x.beginPath();
      x.moveTo(80, y);
      x.lineTo(W - 80, y);
      x.stroke();
    }
  }
  if (o.style === 'bold') {
    const g = x.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, mix(o.bg, gold, 0.2));
    g.addColorStop(1, o.bg);
    x.fillStyle = g;
    x.fillRect(0, 0, W, H);
  }
  const pad = Math.round(W * (H > W ? 0.1 : 0.07));
  const maxW = W - pad * 2;
  const center = o.style === 'bold' || o.style === 'minimal';
  const ax = center ? W / 2 : W - pad;
  (x as any).direction = 'rtl';
  x.textAlign = center ? 'center' : 'right';
  let fs = Math.round(Math.min(W, H) * 0.058 * (0.7 + (o.size / 100) * 0.9));
  const top = o.style === 'classic' || o.style === 'paper' ? 190 : 90;
  const bot = 200;
  const availH = H - top - bot;
  let lines: string[] = [];
  let lh = 0;
  const wrap = () => {
    x.font = `${o.style === 'bold' ? 700 : 400} ${fs}px "${fam}"`;
    const words = o.text.replace(/\s+/g, ' ').trim().split(' ');
    lines = [];
    let cur = '';
    for (const w of words) {
      const t = cur ? cur + ' ' + w : w;
      if (x.measureText(t).width > maxW && cur) {
        lines.push(cur);
        cur = w;
      } else cur = t;
    }
    if (cur) lines.push(cur);
    lh = fs * 1.9;
  };
  wrap();
  while (lines.length * lh > availH && fs > 22) {
    fs -= 2;
    wrap();
  }
  if (o.style === 'classic' || o.style === 'paper') {
    x.font = `700 ${Math.round(fs * 2.8)}px "Amiri"`;
    x.fillStyle = gold;
    x.fillText('«', ax, pad + 120);
  }
  x.font = `${o.style === 'bold' ? 700 : 400} ${fs}px "${fam}"`;
  x.fillStyle = fg;
  const block = lines.length * lh;
  let y = top + (availH - block) / 2 + fs;
  for (const l of lines) {
    x.fillText(l, ax, y);
    y += lh;
  }
  x.fillStyle = gold;
  const lw = 90;
  x.fillRect(center ? W / 2 - lw / 2 : W - pad - lw, H - pad - 90, lw, 4);
  x.font = `400 ${Math.round(Math.min(W, H) * 0.032)}px "IBM Plex Sans Arabic"`;
  x.fillStyle = mut;
  x.fillText(o.source, ax, H - pad - 30);
}
