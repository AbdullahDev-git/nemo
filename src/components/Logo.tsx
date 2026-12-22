import { asset } from "./Deco";

function scallopPath(cx: number, cy: number, R: number, n: number) {
  const pts: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2;
    pts.push([cx + R * Math.cos(a), cy + R * Math.sin(a)]);
  }
  const chord = 2 * R * Math.sin(Math.PI / n);
  const r = chord / 2;
  let d = `M ${pts[0][0].toFixed(2)} ${pts[0][1].toFixed(2)}`;
  for (let i = 1; i <= n; i++) {
    const p = pts[i % n];
    d += ` A ${r.toFixed(2)} ${r.toFixed(2)} 0 0 1 ${p[0].toFixed(2)} ${p[1].toFixed(2)}`;
  }
  return d + " Z";
}

/** horizontal lock-up — the plain logo artwork */
export function LogoWide({ className = "" }: { className?: string }) {
  return (
    <img
      src={asset("logo")}
      alt="Nemo's 22"
      className={`logo-wide ${className}`}
      draggable={false}
    />
  );
}

/** circular emblem: maroon scalloped lace ring, stitched line, artwork, pink ribbon */
export function LogoRound({
  size = 108,
  className = "",
}: {
  size?: number;
  className?: string;
}) {
  const R = 45;
  const n = 20;
  return (
    <div
      className={`logo-round ${className}`}
      style={{ width: size, height: size }}
      role="img"
      aria-label="Nemo's 22 emblem"
    >
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <path d={scallopPath(50, 50, R, n)} fill="#6B1E2E" />
        <circle cx="50" cy="50" r="40.5" fill="#FBF3E4" />
        <circle
          cx="50"
          cy="50"
          r="37"
          fill="none"
          stroke="#6B1E2E"
          strokeWidth="1.4"
          strokeDasharray="4 4"
          strokeLinecap="round"
        />
        <circle
          cx="50"
          cy="50"
          r="43"
          fill="none"
          stroke="#F6D5DD"
          strokeWidth="1.2"
          strokeDasharray="3 5"
        />
      </svg>
      <img className="logo-inner" src={asset("logo")} alt="" draggable={false} />
      <img
        className="logo-ribbon"
        src={asset("bow-gingham")}
        alt=""
        draggable={false}
      />
    </div>
  );
}
