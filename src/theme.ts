import type { Settings } from './db';

export type ThemeId = 'space' | 'ivory' | 'sepia' | 'forest' | 'indigo' | 'plum' | 'custom';
export type CustomTheme = {
  bg: string;
  fg: string;
  accent: string;
  hl: string;
  bgType: 'color' | 'stars' | 'image';
  density: number;
  image?: string;
};
export type ThemeDef = { id: ThemeId; name: string; bg: string; fg: string; accent: string; stars: boolean; density: number; image?: string };

export const PRESETS: Record<string, ThemeDef> = {
  space: { id: 'space', name: 'فضاء', bg: '#000000', fg: '#E9E5D9', accent: '#F4C873', stars: true, density: 50 },
  ivory: { id: 'ivory', name: 'عاج', bg: '#FBF7EE', fg: '#1D1B16', accent: '#0F5C54', stars: false, density: 0 },
  sepia: { id: 'sepia', name: 'سيبيا', bg: '#EFDFBF', fg: '#3B2A17', accent: '#9A4F1F', stars: false, density: 0 },
  forest: { id: 'forest', name: 'غابة', bg: '#10241E', fg: '#DDEBDD', accent: '#9ADBC0', stars: false, density: 0 },
  indigo: { id: 'indigo', name: 'نيلي', bg: '#181C44', fg: '#E6E8FF', accent: '#A9B8F2', stars: false, density: 0 },
  plum: { id: 'plum', name: 'توت', bg: '#33122B', fg: '#F4E4EE', accent: '#F2A6B8', stars: false, density: 0 },
};

export const defaultCustom: CustomTheme = { bg: '#181C44', fg: '#E6E8FF', accent: '#A9B8F2', hl: '#F4C873', bgType: 'stars', density: 50 };

export function resolveTheme(s: Settings): ThemeDef {
  if (s.theme === 'custom') {
    const c = s.custom;
    return { id: 'custom', name: 'مخصص', bg: c.bg, fg: c.fg, accent: c.accent, stars: c.bgType === 'stars', density: c.density, image: c.bgType === 'image' ? c.image : undefined };
  }
  return PRESETS[s.theme] || PRESETS.space;
}

const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
export function hex2rgb(h: string): [number, number, number] {
  const s = h.replace('#', '');
  const f = s.length === 3 ? s.split('').map((c) => c + c).join('') : s;
  return [parseInt(f.slice(0, 2), 16), parseInt(f.slice(2, 4), 16), parseInt(f.slice(4, 6), 16)];
}
export const rgb2hex = (r: number, g: number, b: number) => '#' + [r, g, b].map((v) => clamp(v).toString(16).padStart(2, '0')).join('');
export function mix(a: string, b: string, t: number) {
  const x = hex2rgb(a), y = hex2rgb(b);
  return rgb2hex(x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t);
}
export const lum = (h: string) => {
  const [r, g, b] = hex2rgb(h);
  return 0.299 * r + 0.587 * g + 0.114 * b;
};

export function applyThemeVars(t: ThemeDef) {
  const r = document.documentElement.style;
  r.setProperty('--bg', t.bg);
  r.setProperty('--fg', t.fg);
  r.setProperty('--card', mix(t.bg, t.fg, 0.08));
  r.setProperty('--card2', mix(t.bg, t.fg, 0.14));
  r.setProperty('--line', mix(t.bg, t.fg, 0.2));
  r.setProperty('--muted', mix(t.fg, t.bg, 0.5));
  r.setProperty('--accent', t.accent);
  r.setProperty('--onaccent', lum(t.accent) > 150 ? '#1a1400' : '#ffffff');
  r.setProperty('--soft', mix(t.bg, t.accent, 0.22));
  document.body.style.background = t.bg;
  document.documentElement.style.background = t.bg;
}
