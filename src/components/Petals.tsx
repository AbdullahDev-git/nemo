import { useMemo } from "react";

const COLORS = ["#F6D5DD", "#C9B6E4", "#FBEAEE", "#EFC2CE", "#DCCBF0"];

/** very light drifting petals + a few tiny hearts */
export function Petals({ count = 11 }: { count?: number }) {
  const petals = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        id: i,
        left: Math.round(Math.random() * 100),
        dur: 14 + Math.random() * 12,
        delay: -Math.random() * 20,
        size: 9 + Math.random() * 9,
        color: COLORS[i % COLORS.length],
        heart: i % 4 === 0,
      })),
    [count]
  );

  return (
    <div className="petals" aria-hidden="true">
      {petals.map((p) => (
        <span
          key={p.id}
          className="petal"
          style={{
            left: `${p.left}%`,
            width: p.size,
            height: p.size * 1.3,
            background: p.color,
            animationDuration: `${p.dur}s`,
            animationDelay: `${p.delay}s`,
            borderRadius: p.heart
              ? "50% 50% 50% 0"
              : "60% 40% 55% 45% / 70% 60% 40% 30%",
            transform: p.heart ? "rotate(-45deg)" : undefined,
          }}
        />
      ))}
    </div>
  );
}
