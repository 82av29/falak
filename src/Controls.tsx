import { Settings } from './db';
import { PRESETS } from './theme';
import { FONT_NAMES, FONT_STACK } from './typeset';
import { ar } from './util';
import { Chips, Seg, Slider, Switch } from './ui';

type P = { s: Settings; set: (p: Partial<Settings>) => void };
const f1 = (v: number) => ar(v.toFixed(1).replace('.', '٫'));

export function TextControls({ s, set }: P) {
  return (
    <div>
      <div className="prev" style={{ fontFamily: (s.tashkeel ? '' : '"NoTk",') + FONT_STACK[s.font], fontSize: s.size * 0.9, lineHeight: s.line, textAlign: s.align as any }}>
        كان المطرُ قد توقّف حين خرجت سلمى إلى الشرفة، وبقي في الهواء ذلك الصمتُ.
      </div>
      <div className="lab">الخط</div>
      <Chips items={Object.keys(FONT_NAMES).map((k) => ({ k, label: FONT_NAMES[k], font: FONT_STACK[k] }))} on={s.font} set={(k) => set({ font: k as any })} />
      <Slider label="حجم الخط" value={s.size} min={14} max={36} step={1} on={(v) => set({ size: v })} />
      <Slider label="تباعد الأسطر" value={s.line} min={1.4} max={2.8} step={0.1} fmt={f1} on={(v) => set({ line: v })} />
      <Slider label="تباعد الفقرات" value={s.para} min={0} max={30} step={2} fmt={(v) => ar(v) + ' px'} on={(v) => set({ para: v })} />
      <div className="lab">المحاذاة</div>
      <Seg opts={['ضبط', 'يمين', 'وسط']} on={['justify', 'start', 'center'].indexOf(s.align)} set={(i) => set({ align: (['justify', 'start', 'center'] as const)[i] })} />
      <div className="lab">التشكيل</div>
      <Seg opts={['إظهار', 'إخفاء']} on={s.tashkeel ? 0 : 1} set={(i) => set({ tashkeel: i === 0 })} />
      <Switch label="مسافة بداية الفقرة" on={s.indent} set={(v) => set({ indent: v })} />
    </div>
  );
}

export function PageControls({ s, set, customize }: P & { customize?: () => void }) {
  const ids = ['space', 'ivory', 'sepia', 'forest', 'indigo', 'plum'];
  return (
    <div>
      <div className="lab">ثيم القراءة</div>
      <div className="dots">
        {ids.map((k) => (
          <span key={k} className={s.theme === k ? 'on' : ''} style={{ background: PRESETS[k].bg, color: PRESETS[k].fg }} onClick={() => set({ theme: k as any })}>
            أ
          </span>
        ))}
        <span className={'cst' + (s.theme === 'custom' ? ' on' : '')} style={{ background: s.custom.bg, color: s.custom.fg }} onClick={() => (customize ? customize() : set({ theme: 'custom' }))}>
          +
        </span>
      </div>
      <Slider label="السطوع" value={s.brightness} min={20} max={100} step={5} fmt={(v) => ar(v) + '٪'} on={(v) => set({ brightness: v })} />
      <Slider label="دفء الإضاءة (تقليل الضوء الأزرق)" value={s.warmth} min={0} max={100} step={5} fmt={(v) => ar(v) + '٪'} on={(v) => set({ warmth: v })} />
      <Slider label="الهوامش" value={s.margin} min={8} max={56} step={2} fmt={(v) => ar(v) + ' px'} on={(v) => set({ margin: v })} />
      <Slider label="عرض النص" value={s.width} min={70} max={100} step={5} fmt={(v) => ar(v) + '٪'} on={(v) => set({ width: v })} />
      <div className="lab">طريقة التصفح</div>
      <Seg opts={['تقليب', 'تمرير']} on={s.flip === 'paged' ? 0 : 1} set={(i) => set({ flip: i === 0 ? 'paged' : 'scroll' })} />
      <Switch label="إبقاء الشاشة مضاءة" on={s.keepAwake} set={(v) => set({ keepAwake: v })} />
      <Switch label="إخفاء شريط الحالة" on={s.hideStatus} set={(v) => set({ hideStatus: v })} />
    </div>
  );
}

export function ToolsControls({ s, set, sleep, setSleep }: P & { sleep: number; setSleep: (m: number) => void }) {
  const rates = [0.8, 1, 1.25, 1.5, 2];
  const sleeps = [0, 15, 30, 60, -1];
  return (
    <div>
      <div className="lab">الاستماع (قراءة صوتية)</div>
      <Seg opts={['٠٫٨×', '١×', '١٫٢٥×', '١٫٥×', '٢×']} on={Math.max(0, rates.indexOf(s.ttsRate))} set={(i) => set({ ttsRate: rates[i] })} />
      <Switch label="الانتقال تلقائيًا للقسم التالي" on={s.ttsAuto} set={(v) => set({ ttsAuto: v })} />
      <div className="lab">مؤقت النوم</div>
      <Seg opts={['إيقاف', '١٥', '٣٠', '٦٠', 'القسم']} on={Math.max(0, sleeps.indexOf(sleep))} set={(i) => setSleep(sleeps[i])} />
      <div className="lab">القاموس والبحث</div>
      <Switch label="معنى الكلمة عند تحديدها (يحتاج إنترنت)" on={s.dict} set={(v) => set({ dict: v })} />
      <Slider label="هدف القراءة اليومي" value={s.goal} min={5} max={180} step={5} fmt={(v) => ar(v) + ' دقيقة'} on={(v) => set({ goal: v })} />
      <div className="lab">ألوان التظليل</div>
      <div className="dots">
        {s.hlColors.map((c, i) => (
          <label key={i} className="hlc" style={{ background: c }}>
            <input type="color" value={c} onChange={(e) => set({ hlColors: s.hlColors.map((x, j) => (j === i ? e.target.value : x)) })} />
          </label>
        ))}
      </div>
    </div>
  );
}
