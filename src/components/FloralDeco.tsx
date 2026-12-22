import type { CSSProperties } from "react";

/* ------------------------------------------------------------------
   Hand-drawn SVG decorations. Everything here is inline SVG + CSS
   animation — no raster images. Blue flowers are the signature.

   Palette: #B7CCE8 powder · #6F8FD6 cornflower · #3B5BA9 cobalt
            greens #7C9A6A / #5F7D55 · #F6D5DD pink · #C9B6E4 lilac
            #6B1E2E maroon
------------------------------------------------------------------ */

type Vars = CSSProperties & Record<string, string | number>;

const POWDER = "#B7CCE8";
const CORN = "#6F8FD6";
const COBALT = "#3B5BA9";
const GREEN = "#7C9A6A";
const GREEN_D = "#5F7D55";
const PINK = "#F6D5DD";
const LILAC = "#C9B6E4";

/** deterministic little variation so clusters look hand-placed */
function wob(i: number, salt: number) {
  const v = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
  return v - Math.floor(v);
}

/* ---------------------------------------------------------------
   flower primitives
--------------------------------------------------------------- */

/** five soft petals + a tiny centre — forget-me-not style */
function Daisy({
  cx,
  cy,
  r,
  color,
  delay = 0,
  rot = 0,
}: {
  cx: number;
  cy: number;
  r: number;
  color: string;
  delay?: number;
  rot?: number;
}) {
  const petals = [0, 72, 144, 216, 288].map((a) => (
    <ellipse
      key={a}
      cx={cx}
      cy={cy - r * 0.6}
      rx={r * 0.44}
      ry={r * 0.62}
      fill={color}
      transform={`rotate(${a + rot} ${cx} ${cy})`}
    />
  ));
  return (
    <g className="bloom" style={{ animationDelay: `${delay}s` }}>
      {petals}
      <circle cx={cx} cy={cy} r={r * 0.3} fill={PINK} />
      <circle cx={cx} cy={cy} r={r * 0.14} fill="#FBEAEE" />
    </g>
  );
}

/** little bell — bluebell style */
function Bell({
  cx,
  cy,
  s,
  color,
  delay = 0,
  rot = 0,
}: {
  cx: number;
  cy: number;
  s: number;
  color: string;
  delay?: number;
  rot?: number;
}) {
  return (
    <g
      className="bloom"
      style={{ animationDelay: `${delay}s` }}
      transform={`translate(${cx} ${cy}) rotate(${rot}) scale(${s})`}
    >
      <path
        d="M-6.4 -9.5 L6.4 -9.5 L6.4 -1.5 C6.4 3.2 3.8 6.2 0 6.2 C-3.8 6.2 -6.4 3.2 -6.4 -1.5 Z"
        fill={color}
      />
      <path
        d="M-6.4 -1.2 q1.6 2.4 3.2 0 q1.6 2.4 3.2 0 q1.6 2.4 3.2 0 q1.6 2.4 3.2 0"
        fill="none"
        stroke={GREEN_D}
        strokeWidth="0.5"
        opacity="0.35"
      />
      <path d="M0 -9.5 q0 -4 3.6 -5.4" fill="none" stroke={GREEN_D} strokeWidth="1.1" strokeLinecap="round" />
    </g>
  );
}

/** a little spike of buds — delphinium style */
function Spike({
  cx,
  cy,
  s,
  delay = 0,
}: {
  cx: number;
  cy: number;
  s: number;
  delay?: number;
}) {
  const buds = [
    { x: 0, y: -14, r: 4.6, c: COBALT },
    { x: -5, y: -7, r: 4, c: CORN },
    { x: 5, y: -6, r: 4, c: CORN },
    { x: -3, y: 1, r: 3.6, c: POWDER },
    { x: 4, y: 3, r: 3.4, c: POWDER },
  ];
  return (
    <g
      className="bloom"
      style={{ animationDelay: `${delay}s` }}
      transform={`translate(${cx} ${cy}) scale(${s})`}
    >
      {buds.map((b, i) => (
        <g key={i}>
          <circle cx={b.x} cy={b.y} r={b.r} fill={b.c} />
          <circle cx={b.x} cy={b.y} r={b.r * 0.34} fill="#FBEAEE" opacity="0.85" />
        </g>
      ))}
    </g>
  );
}

/* ---------------------------------------------------------------
   a single sprig — sways from its base
--------------------------------------------------------------- */

export function Sprig({
  className = "",
  style,
  seed = 1,
}: {
  className?: string;
  style?: Vars;
  seed?: number;
}) {
  const sway = 7 + wob(seed, 3) * 5; // 7–12s
  const delay = -wob(seed, 5) * 6;
  const big = 0.85 + wob(seed, 7) * 0.4;

  return (
    <div
      className={`sprig ${className}`}
      style={{ ...style, "--sway": `${sway}s`, "--d": `${delay}s` } as Vars}
      aria-hidden="true"
    >
      <svg viewBox="0 0 64 150" preserveAspectRatio="xMidYMax meet">
        {/* stem */}
        <path
          d="M32 150 C29 121 35 101 31 77 C27 55 34 34 32 13"
          fill="none"
          stroke={GREEN}
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        {/* leaves */}
        <path d="M31 118 C21 115 14 105 16 96 C25 98 31 107 31 118 Z" fill={GREEN} opacity="0.92" />
        <path d="M32 93 C42 90 49 80 47 71 C38 73 32 82 32 93 Z" fill={GREEN_D} opacity="0.85" />
        <path d="M31 62 C22 59 16 50 17 42 C26 44 31 52 31 62 Z" fill={GREEN} opacity="0.9" />

        {/* blooms */}
        <Daisy cx={32} cy={13} r={11 * big} color={CORN} delay={0.25} rot={seed * 9} />
        <Daisy cx={15} cy={46} r={8.5 * big} color={POWDER} delay={0.55} rot={seed * 17} />
        <Bell cx={48} cy={68} s={big} color={COBALT} delay={0.85} rot={14} />
        <Spike cx={17} cy={92} s={0.85 * big} delay={1.1} />
        <Daisy cx={45} cy={104} r={7 * big} color={LILAC} delay={1.35} rot={seed * 23} />
      </svg>
    </div>
  );
}

/* ---------------------------------------------------------------
   sparkles + drifting petals
--------------------------------------------------------------- */

export function Sparkle({
  style,
  delay = 0,
  size = 16,
  color = "#FBEAEE",
}: {
  style?: Vars;
  delay?: number;
  size?: number;
  color?: string;
}) {
  return (
    <svg
      className="sparkle"
      style={{ ...style, "--d": `${delay}s` } as Vars}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path
        d="M12 1.6c.7 5.6 4.8 9.7 10.4 10.4-5.6.7-9.7 4.8-10.4 10.4-.7-5.6-4.8-9.7-10.4-10.4C7.2 11.3 11.3 7.2 12 1.6Z"
        fill={color}
      />
    </svg>
  );
}

export function DriftPetal({
  className = "",
  style,
  dur = 18,
  delay = 0,
  color = POWDER,
  heart = false,
}: {
  className?: string;
  style?: Vars;
  dur?: number;
  delay?: number;
  color?: string;
  heart?: boolean;
}) {
  return (
    <span
      className={`drift ${heart ? "drift-heart" : ""} ${className}`}
      style={{
        ...style,
        background: color,
        "--dur": `${dur}s`,
        "--d": `${delay}s`,
      } as Vars}
      aria-hidden="true"
    />
  );
}

/* ---------------------------------------------------------------
   HOME — blue flowers along the margins and edges
--------------------------------------------------------------- */

const LEFT_ROWS = [3, 20, 39, 58, 77];
const RIGHT_ROWS = [9, 27, 47, 66, 85];
const TOP_COLS = [6, 18, 82, 94];
const BOTTOM_COLS = [7, 19, 81, 93];

export function HomeGarden() {
  return (
    <div className="deco-layer home-garden" aria-hidden="true">
      {/* left + right margins */}
      {LEFT_ROWS.map((t, i) => (
        <Sprig
          key={`l${i}`}
          seed={i + 1}
          style={{ left: `${-4 + wob(i, 2) * 14}px`, top: `${t}%`, width: 54 + wob(i, 4) * 16 }}
        />
      ))}
      {RIGHT_ROWS.map((t, i) => (
        <Sprig
          key={`r${i}`}
          seed={i + 11}
          className="flip"
          style={{ right: `${-4 + wob(i, 6) * 14}px`, top: `${t}%`, width: 54 + wob(i, 8) * 16 }}
        />
      ))}

      {/* top + bottom edges — short ones hanging in from the border */}
      {TOP_COLS.map((l, i) => (
        <Sprig
          key={`t${i}`}
          seed={i + 21}
          className="from-top"
          style={{ left: `${l}%`, top: -18, width: 44 + wob(i, 9) * 14 }}
        />
      ))}
      {BOTTOM_COLS.map((l, i) => (
        <Sprig
          key={`b${i}`}
          seed={i + 31}
          className="from-bottom"
          style={{ left: `${l}%`, bottom: -18, width: 44 + wob(i, 11) * 14 }}
        />
      ))}

      {/* a few petals drifting down */}
      <DriftPetal style={{ left: "4%", top: 0 }} dur={21} delay={-3} color={POWDER} />
      <DriftPetal style={{ left: "12%", top: 0 }} dur={26} delay={-12} color={CORN} />
      <DriftPetal style={{ left: "88%", top: 0 }} dur={23} delay={-7} color={PINK} />
      <DriftPetal style={{ left: "95%", top: 0 }} dur={28} delay={-17} color={LILAC} />
      <DriftPetal style={{ left: "7%", top: 0 }} dur={30} delay={-22} color={POWDER} heart />
      <DriftPetal style={{ left: "92%", top: 0 }} dur={25} delay={-1} color={PINK} heart />

      {/* tiny sparkles */}
      <Sparkle style={{ left: "6%", top: "14%" }} delay={0.4} size={15} />
      <Sparkle style={{ left: "13%", top: "52%" }} delay={2.1} size={12} color={POWDER} />
      <Sparkle style={{ left: "9%", top: "84%" }} delay={3.6} size={14} color={LILAC} />
      <Sparkle style={{ right: "7%", top: "22%" }} delay={1.2} size={15} />
      <Sparkle style={{ right: "13%", top: "61%" }} delay={4.3} size={12} color={POWDER} />
      <Sparkle style={{ right: "6%", top: "90%" }} delay={2.8} size={14} color={PINK} />
      <Sparkle style={{ left: "32%", top: "5%" }} delay={5.1} size={12} color={LILAC} />
      <Sparkle style={{ left: "66%", top: "4%" }} delay={0.9} size={13} color={POWDER} />
    </div>
  );
}

/* ---------------------------------------------------------------
   small standalone cut-outs (drop-in replacements for the old
   reference-picture decorations)
--------------------------------------------------------------- */

function svgProps(className: string, style?: Vars) {
  return { className: `deco-svg ${className}`, style, "aria-hidden": true as const };
}

/** stitched paper corner with blue flowers */
export function CornerFlourish({
  className = "",
  style,
}: {
  className?: string;
  style?: Vars;
}) {
  return (
    <svg {...svgProps(className, style)} viewBox="0 0 120 84">
      <path
        d="M3 81 C11 42 40 13 85 4"
        fill="none"
        stroke={GREEN}
        strokeWidth="2.6"
        strokeLinecap="round"
        className="vine"
        pathLength={1}
        style={{ "--grow": "2.4s" } as Vars}
      />
      <path
        d="M3 81 C24 63 50 47 86 37"
        fill="none"
        stroke={GREEN_D}
        strokeWidth="1.7"
        strokeLinecap="round"
        opacity="0.8"
        className="vine"
        pathLength={1}
        style={{ "--grow": "2.8s" } as Vars}
      />
      <path d="M14 66 C24 62 32 54 33 46 C24 48 16 56 14 66 Z" fill={GREEN} />
      <path d="M46 40 C56 37 64 29 65 21 C56 23 48 31 46 40 Z" fill={GREEN_D} />
      <path d="M24 54 C20 46 21 38 26 33 C31 39 30 48 24 54 Z" fill={GREEN} opacity="0.9" />
      <Daisy cx={34} cy={54} r={10} color={CORN} delay={0.4} />
      <Daisy cx={68} cy={24} r={8.5} color={POWDER} delay={0.75} rot={16} />
      <Bell cx={54} cy={62} s={0.95} color={COBALT} delay={1.05} rot={18} />
      <circle cx={92} cy={9} r={4} fill={PINK} />
      <circle cx={80} cy={16} r={3} fill={LILAC} />
    </svg>
  );
}

/** scalloped lace strip along an edge */
export function LaceStrip({
  className = "",
  style,
}: {
  className?: string;
  style?: Vars;
}) {
  const n = 20;
  const seg = Array.from(
    { length: n },
    (_, i) => `Q${i * 20 + 10} 3 ${i * 20 + 20} 26`
  ).join(" ");
  return (
    <svg {...svgProps(className, style)} viewBox="0 0 400 44">
      <path d={`M0 26 ${seg} L400 44 L0 44 Z`} fill="#FBEAEE" />
      <path
        d={`M0 26 ${seg}`}
        fill="none"
        stroke="#6B1E2E"
        strokeWidth="1.5"
        strokeDasharray="5 4"
        opacity="0.65"
      />
      <path
        d="M0 37 H400"
        fill="none"
        stroke="#B89A74"
        strokeWidth="1.2"
        strokeDasharray="8 6"
        opacity="0.85"
      />
      {[40, 140, 240, 340].map((x) => (
        <circle key={x} cx={x} cy={34} r={3.4} fill={POWDER} />
      ))}
    </svg>
  );
}

/** hand-drawn heart outline */
export function MiniHeart({
  className = "",
  style,
}: {
  className?: string;
  style?: Vars;
}) {
  return (
    <svg {...svgProps(className, style)} viewBox="0 0 40 36">
      <path
        d="M20 33 C6 24 2 16 4 10 C6 4 14 2 20 9 C26 2 34 4 36 10 C38 16 34 24 20 33 Z"
        fill="none"
        stroke="#6B1E2E"
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
      <path
        d="M9.5 12.5 C10.5 8.6 14 7 16.8 8.6"
        fill="none"
        stroke="#F6D5DD"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** little ribbon bow */
export function BowDeco({
  className = "",
  style,
}: {
  className?: string;
  style?: Vars;
}) {
  return (
    <svg {...svgProps(className, style)} viewBox="0 0 66 46">
      <path
        d="M31 23 C24 9 9 5 5 13 C1 21 16 27 31 23 Z"
        fill="#F6D5DD"
        stroke="#6B1E2E"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M35 23 C42 9 57 5 61 13 C65 21 50 27 35 23 Z"
        fill="#F6D5DD"
        stroke="#6B1E2E"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M30 27 C27 34 22 39 17 42 M36 27 C39 34 44 39 49 42"
        fill="none"
        stroke="#6B1E2E"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <ellipse cx="33" cy="23" rx="6" ry="5.4" fill="#C9B6E4" stroke="#6B1E2E" strokeWidth="1.8" />
    </svg>
  );
}

/** washi tape strip (CSS, no image) */
export function TapeDeco({
  className = "",
  style,
}: {
  className?: string;
  style?: Vars;
}) {
  return <span className={`tape-deco ${className}`} style={style} aria-hidden="true" />;
}

/* ---------------------------------------------------------------
   FINAL — vines growing in from the corners, rising petals,
   sparkles and very slow paper confetti
--------------------------------------------------------------- */

function VineCorner({ className = "", seed = 1 }: { className?: string; seed?: number }) {
  const grow = 2.6 + wob(seed, 2) * 0.9;
  return (
    <svg
      className={`vine-corner ${className}`}
      viewBox="0 0 320 320"
      preserveAspectRatio="xMinYMin meet"
      aria-hidden="true"
    >
      <path
        className="vine"
        style={{ "--grow": `${grow}s` } as Vars}
        pathLength={1}
        d="M-6 -6 C64 18 96 54 116 104 C134 150 128 200 104 244 M40 -6 C74 40 92 78 96 122 M-6 44 C40 62 74 84 100 118"
        fill="none"
        stroke={GREEN}
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        className="vine vine-thin"
        style={{ "--grow": `${grow + 0.4}s` } as Vars}
        pathLength={1}
        d="M-6 120 C40 132 78 156 104 196 M150 -6 C166 44 176 88 172 132"
        fill="none"
        stroke={GREEN_D}
        strokeWidth="2"
        strokeLinecap="round"
      />

      {/* leaves along the vine */}
      {[
        { x: 62, y: 26, r: -34 },
        { x: 104, y: 78, r: 24 },
        { x: 124, y: 150, r: -18 },
        { x: 110, y: 216, r: 32 },
        { x: 44, y: 58, r: -52 },
        { x: 168, y: 92, r: 40 },
      ].map((l, i) => (
        <path
          key={i}
          className="bloom"
          style={{ animationDelay: `${1.1 + i * 0.22}s` }}
          d="M0 0 C12 -6 24 -3 30 6 C22 14 8 13 0 0 Z"
          fill={i % 2 ? GREEN_D : GREEN}
          transform={`translate(${l.x} ${l.y}) rotate(${l.r})`}
        />
      ))}

      {/* blue flowers */}
      <Daisy cx={96} cy={112} r={13} color={CORN} delay={1.6} />
      <Daisy cx={40} cy={44} r={10} color={POWDER} delay={1.9} />
      <Bell cx={128} cy={186} s={1.15} color={COBALT} delay={2.2} rot={12} />
      <Spike cx={166} cy={136} s={1} delay={2.5} />
      <Daisy cx={104} cy={246} r={11} color={LILAC} delay={2.8} />
      <Daisy cx={186} cy={30} r={9} color={CORN} delay={3.1} />
    </svg>
  );
}

export function FinalGarden() {
  const bits = [
    { l: "8%", c: POWDER, d: -4, dur: 46 },
    { l: "22%", c: PINK, d: -19, dur: 54 },
    { l: "38%", c: LILAC, d: -31, dur: 50 },
    { l: "58%", c: POWDER, d: -12, dur: 58 },
    { l: "74%", c: PINK, d: -40, dur: 48 },
    { l: "90%", c: CORN, d: -25, dur: 52 },
  ];
  const rises = [
    { l: "5%", t: "6%", c: POWDER, d: -2, dur: 26, heart: false },
    { l: "15%", t: "32%", c: PINK, d: -14, dur: 30, heart: true },
    { l: "85%", t: "18%", c: LILAC, d: -7, dur: 28, heart: false },
    { l: "94%", t: "48%", c: POWDER, d: -19, dur: 32, heart: true },
    { l: "46%", t: "70%", c: PINK, d: -11, dur: 34, heart: true },
    { l: "62%", t: "86%", c: CORN, d: -23, dur: 30, heart: false },
  ];

  return (
    <div className="deco-layer final-garden" aria-hidden="true">
      <VineCorner seed={1} />
      <VineCorner className="flip-x" seed={2} />
      <VineCorner className="flip-y" seed={3} />
      <VineCorner className="flip-xy" seed={4} />

      {/* slow paper confetti */}
      {bits.map((b, i) => (
        <span
          key={`c${i}`}
          className="confetti"
          style={{
            left: b.l,
            background: b.c,
            "--dur": `${b.dur}s`,
            "--d": `${b.d}s`,
          } as Vars}
        />
      ))}

      {/* petals + little hearts rising */}
      {rises.map((r, i) => (
        <DriftPetal
          key={`r${i}`}
          className="rising"
          style={{ left: r.l, top: r.t }}
          dur={r.dur}
          delay={r.d}
          color={r.c}
          heart={r.heart}
        />
      ))}

      <Sparkle style={{ left: "10%", top: "30%" }} delay={0.6} size={16} />
      <Sparkle style={{ left: "18%", top: "72%" }} delay={3.4} size={13} color={POWDER} />
      <Sparkle style={{ right: "11%", top: "38%" }} delay={1.9} size={16} />
      <Sparkle style={{ right: "17%", top: "78%" }} delay={4.8} size={13} color={LILAC} />
      <Sparkle style={{ left: "40%", top: "16%" }} delay={2.6} size={13} color={PINK} />
      <Sparkle style={{ right: "38%", top: "62%" }} delay={5.4} size={12} color={POWDER} />
    </div>
  );
}
