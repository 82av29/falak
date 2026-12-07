import type { Settings } from './db';
import type { ThemeDef } from './theme';

export const FONT_STACK: Record<string, string> = {
  amiri: '"Amiri","Noto Naskh Arabic",serif',
  naskh: '"Noto Naskh Arabic","Amiri",serif',
  ruqaa: '"Aref Ruqaa","Amiri",serif',
  plex: '"IBM Plex Sans Arabic","Noto Sans Arabic",sans-serif',
};
export const FONT_NAMES: Record<string, string> = { amiri: 'أميري', naskh: 'نسخ', ruqaa: 'رقعة', plex: 'عصري' };

let cache = '';
export function fontCss(): string {
  if (cache) return cache;
  let css = '';
  const fams = /Amiri|Noto Naskh Arabic|Aref Ruqaa|IBM Plex Sans Arabic/;
  try {
    for (const sh of Array.from(document.styleSheets) as CSSStyleSheet[]) {
      let rules: CSSRuleList;
      try {
        rules = sh.cssRules;
      } catch {
        continue;
      }
      for (const r of Array.from(rules) as any[]) {
        if (r.type === 5 && fams.test(r.style.getPropertyValue('font-family'))) {
          const base = sh.href || document.baseURI;
          css += r.cssText.replace(/url\(\s*["']?([^"')]+)["']?\s*\)/g, (_m: string, u: string) => {
            try {
              return `url("${new URL(u, base).href}")`;
            } catch {
              return _m;
            }
          });
          css += '\n';
        }
      }
    }
  } catch {}
  const nt = new URL('notashkeel.ttf', document.baseURI).href;
  css += `@font-face{font-family:"NoTk";src:url("${nt}") format("truetype");unicode-range:U+064B-0655,U+0670;}`;
  cache = css;
  return css;
}

export function injectFonts(contents: any) {
  try {
    const st = contents.document.createElement('style');
    st.textContent = fontCss();
    contents.document.head.appendChild(st);
  } catch {}
}

export function applyStyle(r: any, s: Settings, th: ThemeDef) {
  const name = 't' + Date.now();
  const imp = (v: string) => v + ' !important';
  const nt = s.tashkeel ? '' : '"NoTk",';
  r.themes.register(name, {
    html: { background: imp(th.bg) },
    body: {
      background: imp(th.bg),
      color: imp(th.fg),
      'font-family': imp(nt + FONT_STACK[s.font]),
      'font-size': imp(s.size + 'px'),
      'line-height': imp(String(s.line)),
    },
    'p, div, span, li, td, blockquote': { color: imp(th.fg) },
    p: {
      'text-align': imp(s.align),
      'text-indent': imp(s.indent ? '1.6em' : '0'),
      margin: imp('0 0 ' + s.para + 'px 0'),
      'font-size': imp('inherit'),
      'line-height': imp(String(s.line)),
    },
    'h1, h2, h3, h4': {
      'text-align': imp('center'),
      color: imp(th.accent),
      'font-family': imp(nt + FONT_STACK.ruqaa),
      'line-height': imp('1.5'),
      'text-indent': imp('0'),
      margin: imp('1.2em 0 .6em'),
    },
    a: { color: imp(th.accent) },
    img: { 'max-width': imp('100%'), height: 'auto' },
  });
  r.themes.select(name);
}
