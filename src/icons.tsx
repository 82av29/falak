const P: Record<string, string> = {
  back: 'M9 6l6 6-6 6',
  chev: 'M15 6l-6 6 6 6',
  close: 'M6 6l12 12M18 6L6 18',
  search: 'M16 16l4 4M11 17a6 6 0 100-12 6 6 0 000 12z',
  plus: 'M12 5v14M5 12h14',
  list: 'M5 7h14M5 12h14M5 17h9',
  pen: 'M4 20l4-1 10-10-3-3L5 16zM14 6l3 3',
  head: 'M4 14v-2a8 8 0 0116 0v2M4 14h3v5H5a1 1 0 01-1-1zM20 14h-3v5h2a1 1 0 001-1z',
  eye: 'M3 12s3-6 9-6 9 6 9 6-3 6-9 6-9-6-9-6zM12 14.5a2.5 2.5 0 100-5 2.5 2.5 0 000 5z',
  bm: 'M7 4h10v16l-5-4-5 4z',
  books: 'M5 4v16M10 4v16M15 5l4 14',
  quote: 'M7 17c-2 0-3-1-3-3 0-3 2-5 4-6M16 17c-2 0-3-1-3-3 0-3 2-5 4-6',
  chart: 'M5 20V10M12 20V4M19 20v-7',
  gear: 'M4 8h10M18 8h2M4 16h2M10 16h10M16 10a2 2 0 100-4 2 2 0 000 4zM8 18a2 2 0 100-4 2 2 0 000 4z',
  theme: 'M12 20a8 8 0 100-16 8 8 0 000 16zM12 4v16',
  font: 'M4 19l5-13 5 13M6 14h6M17 11c-2 0-3 1-3 3s1 3 3 3 3-1 3-3v-3',
  tash: 'M5 18h14M8 9c1-2 3-2 4 0 1-2 3-2 4 0',
  flip: 'M6 5h9l3 3v11H6zM15 5v3h3',
  backup: 'M12 16V6M8 10l4-4 4 4M5 18h14',
  info: 'M12 20a8 8 0 100-16 8 8 0 000 16zM12 11v5M12 8v.01',
  check: 'M5 12l5 5 9-10',
  del: 'M6 7h12M9 7V5h6v2M8 7l1 12h6l1-12',
  share: 'M12 15V4M8 8l4-4 4 4M5 14v5h14v-5',
  pdf: 'M7 3h7l5 5v13H7zM14 3v5h5',
  star: 'M12 3l2.5 6 6.5.5-5 4.3 1.6 6.4L12 16.5 6.4 20.2 8 13.8 3 9.5 9.5 9z',
  play: 'M8 5l11 7-11 7z',
  pause: 'M8 5v14M16 5v14',
  stop: 'M7 7h10v10H7z',
  focus: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',
  warn: 'M12 7v6M12 17v.01',
  moon: 'M20 14a8 8 0 11-10-10 6 6 0 0010 10z',
  drag: 'M5 9h14M5 15h14',
  image: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4',
  shelf: 'M4 20h16M6 20V8h4v12M12 20V5h4v15',
};

export function Ic({ n, s = 22, fill }: { n: string; s?: number; fill?: boolean }) {
  return (
    <svg className="ic" viewBox="0 0 24 24" width={s} height={s} aria-hidden="true" style={fill ? { fill: 'currentColor' } : undefined}>
      <path d={P[n] || ''} />
    </svg>
  );
}
