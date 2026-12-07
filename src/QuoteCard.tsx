import { useEffect, useRef, useState } from 'react';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { renderQuote, QOpts, QStyle } from './quote';
import { FONT_NAMES, FONT_STACK } from './typeset';
import { Settings, Card, loadCards, saveCards } from './db';
import { uid } from './util';
import { Header, Chips } from './ui';
import { Ic } from './icons';

const PAPERS = ['#000000', '#FBF7EE', '#0F5C54', '#B8532F', '#3B3F8F', '#F4C873'];
const STYLES: { k: QStyle; label: string }[] = [
  { k: 'classic', label: 'كلاسيكي' },
  { k: 'bold', label: 'جريء' },
  { k: 'paper', label: 'ورقي' },
  { k: 'minimal', label: 'بسيط' },
];

export default function QuoteCard({ text, source, onClose }: { text: string; source: string; settings?: Settings; onClose: () => void }) {
  const cv = useRef<HTMLCanvasElement>(null);
  const [o, setO] = useState<QOpts>({ text, source, font: 'amiri', fmt: '4:5', bg: '#000000', style: 'classic', size: 55 });
  const [msg, setMsg] = useState('');
  const set = (p: Partial<QOpts>) => setO((x) => ({ ...x, ...p }));

  useEffect(() => {
    if (cv.current) renderQuote(cv.current, o);
  }, [o]);

  const png = () => cv.current!.toDataURL('image/png');

  const share = async () => {
    try {
      const data = png().split(',')[1];
      const name = 'falak-quote-' + Date.now() + '.png';
      await Filesystem.writeFile({ path: name, data, directory: Directory.Cache });
      const { uri } = await Filesystem.getUri({ path: name, directory: Directory.Cache });
      await Share.share({ files: [uri], dialogTitle: 'مشاركة الاقتباس' });
    } catch (e: any) {
      if (!String(e?.message || e).toLowerCase().includes('cancel')) setMsg('تعذّرت المشاركة');
    }
  };

  const save = async () => {
    const cards: Card[] = await loadCards();
    cards.unshift({ id: uid(), title: source, text: o.text, png: png(), at: Date.now() });
    await saveCards(cards);
    setMsg('حُفظت البطاقة في الاقتباسات');
  };

  return (
    <div className="full">
      <Header title="بطاقة اقتباس" onBack={onClose} />
      <div className="qwrap">
        <canvas ref={cv} className="qcv" />
      </div>
      <div className="qctl">
        <div className="lab">النمط</div>
        <Chips items={STYLES.map((s) => ({ k: s.k, label: s.label }))} on={o.style} set={(k) => set({ style: k as QStyle })} />
        <div className="lab">الخط</div>
        <Chips items={Object.keys(FONT_NAMES).map((k) => ({ k, label: FONT_NAMES[k], font: FONT_STACK[k] }))} on={o.font} set={(k) => set({ font: k as any })} />
        <div className="lab">الحجم</div>
        <Chips items={['4:5', '1:1', '9:16', '16:9'].map((k) => ({ k, label: k.replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[+d]) }))} on={o.fmt} set={(k) => set({ fmt: k as any })} />
        <div className="lab">الورق</div>
        <div className="dots">
          {PAPERS.map((c) => (
            <span key={c} className={o.bg === c ? 'on' : ''} style={{ background: c }} onClick={() => set({ bg: c })} />
          ))}
        </div>
        <div className="ctl">
          <div className="ctlh">
            <span>حجم النص</span>
          </div>
          <input type="range" min={0} max={100} value={o.size} onChange={(e) => set({ size: +e.target.value })} />
        </div>
      </div>
      {msg && <div className="toast2">{msg}</div>}
      <div className="qbtns">
        <button className="primary grow" onClick={share}>
          <Ic n="share" s={20} /> مشاركة
        </button>
        <button className="ghost" onClick={save}>
          حفظ
        </button>
      </div>
    </div>
  );
}
