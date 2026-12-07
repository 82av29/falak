import { useMemo } from 'react';

function make(n: number) {
  let s = 7;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  return Array.from({ length: n }, () => ({
    x: rnd() * 100,
    y: rnd() * 100,
    r: [0.5, 0.6, 0.8, 1][Math.floor(rnd() * 4)] * 1.8,
    o: [0.15, 0.25, 0.4, 0.55][Math.floor(rnd() * 4)],
  }));
}

export default function Stars({ density = 50, image }: { density?: number; image?: string }) {
  const n = Math.round(30 + density * 1.2);
  const stars = useMemo(() => make(n), [n]);
  if (image) return <div className="stars" style={{ backgroundImage: `url(${image})`, backgroundSize: 'cover', backgroundPosition: 'center', opacity: 0.55 }} />;
  return (
    <div className="stars" aria-hidden="true">
      {stars.map((t, i) => (
        <span key={i} style={{ left: t.x + '%', top: t.y + '%', width: t.r, height: t.r, opacity: t.o }} />
      ))}
    </div>
  );
}
