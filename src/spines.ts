import type { Book } from './db';
import { mix } from './theme';
import { toHex } from './util';

export const PATTERNS: ((b: string) => string)[] = [
  (b) => b,
  (b) => `repeating-linear-gradient(0deg,${b} 0 10px,${mix(b, '#000000', 0.25)} 10px 20px)`,
  (b) => `linear-gradient(${b} 0 70%,#F4C873 70% 74%,${b} 74%)`,
  (b) => `repeating-linear-gradient(135deg,${b} 0 8px,${mix(b, '#000000', 0.2)} 8px 16px)`,
  (b) => `linear-gradient(${b} 0 28%,#F4C873 28% 31%,${b} 31% 69%,#F4C873 69% 72%,${b} 72%)`,
  (b) => `radial-gradient(circle,${mix(b, '#ffffff', 0.16)} 0 3px,transparent 4px) 0 0/14px 14px,${b}`,
];

export function spineStyle(b: Book): React.CSSProperties {
  const base = toHex(b.color);
  const s = b.spine;
  if (s && s.mode === 'image' && s.image) return { backgroundImage: `url(${s.image})`, backgroundSize: 'cover', backgroundPosition: 'center', color: '#fff', textShadow: '0 1px 3px #000' };
  if (s && s.mode === 'pattern') return { background: PATTERNS[s.pattern || 0](base), color: b.ink };
  return { background: base, color: b.ink };
}
