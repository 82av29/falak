import { ReactNode } from 'react';
import { useBack } from './back';
import { Ic } from './icons';
import { ar } from './util';

export function Sheet({ onClose, children, tall }: { onClose: () => void; children: ReactNode; tall?: boolean }) {
  useBack(true, onClose);
  return (
    <>
      <div className="scrim" onClick={onClose} />
      <div className={'sheet' + (tall ? ' tall' : '')}>
        <div className="grab" />
        {children}
      </div>
    </>
  );
}

export function Seg({ opts, on, set }: { opts: string[]; on: number; set: (i: number) => void }) {
  return (
    <div className="seg2">
      {opts.map((o, i) => (
        <span key={i} className={i === on ? 'on' : ''} onClick={() => set(i)}>
          {o}
        </span>
      ))}
    </div>
  );
}

export function Switch({ label, on, set }: { label: string; on: boolean; set: (v: boolean) => void }) {
  return (
    <div className="swr" onClick={() => set(!on)}>
      <span>{label}</span>
      <span className={'sw' + (on ? ' on' : '')}>
        <i />
      </span>
    </div>
  );
}

export function Slider(p: { label: string; value: number; min: number; max: number; step: number; fmt?: (v: number) => string; on: (v: number) => void }) {
  return (
    <div className="ctl">
      <div className="ctlh">
        <span>{p.label}</span>
        <b>{p.fmt ? p.fmt(p.value) : ar(p.value)}</b>
      </div>
      <input type="range" min={p.min} max={p.max} step={p.step} value={p.value} onChange={(e) => p.on(+e.target.value)} />
    </div>
  );
}

export function Header({ title, onBack, right }: { title: string; onBack: () => void; right?: ReactNode }) {
  useBack(true, onBack);
  return (
    <div className="hdr">
      <button className="rb" onClick={onBack} aria-label="رجوع">
        <Ic n="back" />
      </button>
      <div className="hdt">{title}</div>
      <div className="hdr-r">{right}</div>
    </div>
  );
}

export function Group({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <div className="grp">
      {title && <div className="grpt">{title}</div>}
      <div className="grpb">{children}</div>
    </div>
  );
}

export function Row({ icon, label, value, onClick, last, children }: { icon?: string; label: string; value?: string; onClick?: () => void; last?: boolean; children?: ReactNode }) {
  return (
    <div className={'rowi' + (last ? ' last' : '')} onClick={onClick}>
      {icon && (
        <span className="ric">
          <Ic n={icon} s={20} />
        </span>
      )}
      <span className="rl">{label}</span>
      {children ?? (
        <span className="rv">
          {value}
          {onClick && <Ic n="chev" s={18} />}
        </span>
      )}
    </div>
  );
}

export const Chips = ({ items, on, set }: { items: { k: string; label: string; font?: string }[]; on: string; set: (k: string) => void }) => (
  <div className="chips">
    {items.map((i) => (
      <span key={i.k} className={on === i.k ? 'on' : ''} style={i.font ? { fontFamily: i.font } : undefined} onClick={() => set(i.k)}>
        {i.label}
      </span>
    ))}
  </div>
);
