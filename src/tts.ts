let chunks: string[] = [];
let idx = 0;
let rate = 1;
let playing = false;
let onDone: (() => void) | null = null;

export const ttsSupported = () => typeof window !== 'undefined' && 'speechSynthesis' in window;

export function splitText(t: string): string[] {
  const parts = t.replace(/\s+/g, ' ').split(/(?<=[.!؟?۔،:؛])\s+/);
  const out: string[] = [];
  let cur = '';
  for (const p of parts) {
    if ((cur + ' ' + p).length > 220 && cur) {
      out.push(cur);
      cur = p;
    } else cur = cur ? cur + ' ' + p : p;
  }
  if (cur) out.push(cur);
  return out;
}

function next() {
  if (!playing) return;
  if (idx >= chunks.length) {
    playing = false;
    const d = onDone;
    onDone = null;
    d && d();
    return;
  }
  const u = new SpeechSynthesisUtterance(chunks[idx]);
  u.lang = 'ar-SA';
  u.rate = rate;
  u.onend = () => {
    idx++;
    next();
  };
  u.onerror = () => {
    idx++;
    next();
  };
  window.speechSynthesis.speak(u);
}

export function ttsStart(c: string[], r: number, done: () => void) {
  window.speechSynthesis.cancel();
  chunks = c;
  idx = 0;
  rate = r;
  playing = true;
  onDone = done;
  next();
}
export function ttsPause() {
  playing = false;
  window.speechSynthesis.cancel();
}
export function ttsResume() {
  if (playing) return;
  playing = true;
  next();
}
export function ttsStop() {
  playing = false;
  onDone = null;
  chunks = [];
  try {
    window.speechSynthesis.cancel();
  } catch {}
}
export function ttsSetRate(r: number) {
  rate = r;
  if (playing) {
    window.speechSynthesis.cancel();
    next();
  }
}
