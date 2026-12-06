let s = 7;
const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
const STARS = Array.from({ length: 90 }, () => ({
  x: rnd() * 100,
  y: rnd() * 100,
  r: [0.5, 0.6, 0.8, 1][Math.floor(rnd() * 4)] * 1.8,
  o: [0.15, 0.25, 0.4, 0.55][Math.floor(rnd() * 4)],
}));

export default function Stars() {
  return (
    <div className="stars" aria-hidden="true">
      {STARS.map((t, i) => (
        <span key={i} style={{ left: t.x + '%', top: t.y + '%', width: t.r, height: t.r, opacity: t.o }} />
      ))}
    </div>
  );
}
