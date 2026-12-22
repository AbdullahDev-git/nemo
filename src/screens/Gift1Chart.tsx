import { useEffect, useRef, useState } from "react";
import { StageHead } from "../components/StageHead";
import { asset } from "../components/Deco";
import { GrainLayer } from "../components/PaperDefs";
import {
  CornerFlourish,
  LaceStrip,
  MiniHeart,
  BowDeco,
  TapeDeco,
  Sparkle,
  Sprig,
} from "../components/FloralDeco";
import { useStore } from "../state/store";
import NextGift from "../components/NextGift";
import {
  CHART_HEADING,
  CHART_PARAGRAPHS,
  CHART_SIGNOFF,
} from "../data/content";

/* ---- the six polaroid slots around the calm middle (placeholders) ----
   Swap `src` for your own photos; the grid keeps them off the text. */
const SLOTS = [
  { id: "s1", src: "4", rot: -3 },
  { id: "s2", src: "7", rot: 2 },
  { id: "s3", src: "11", rot: -2 },
  { id: "s4", src: "pink", rot: 4 },
  { id: "s5", src: "14", rot: -4 },
  { id: "s6", src: "9", rot: 3 },
];

const reduceMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

type Phase = "closed" | "opening" | "open";

export default function Gift1Chart() {
  const [phase, setPhase] = useState<Phase>("closed");
  const { boardNotes, addBoardNote, markGift, notesLive } = useStore();
  const [draft, setDraft] = useState("");
  const timers = useRef<number[]>([]);

  useEffect(
    () => () => {
      timers.current.forEach((t) => window.clearTimeout(t));
    },
    []
  );

  function later(fn: () => void, ms: number) {
    timers.current.push(window.setTimeout(fn, ms));
  }

  /* bow loosens → ribbon slides off → panels unfold → board scales in */
  function openBoard() {
    if (phase !== "closed") return;
    markGift("chart");
    if (reduceMotion()) {
      setPhase("open");
      return;
    }
    setPhase("opening");
    later(() => setPhase("open"), 2150);
  }

  function closeBoard() {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
    setPhase("closed");
  }

  return (
    <div className="stage">
      <StageHead
        title="Chart Paper"
        sub="A whole board of you."
      />

      {phase !== "open" ? (
        <div className="center-stage">
          <div
            className={`chart-folded sway ${phase === "opening" ? "opening" : ""}`}
            data-phase={phase}
            role="button"
            tabIndex={0}
            aria-label="Untie the ribbon and open the chart paper"
            onClick={openBoard}
            onKeyDown={(e) =>
              (e.key === "Enter" || e.key === " ") &&
              (e.preventDefault(), openBoard())
            }
          >
            {/* three hinged panels — center fixed, left/right fold over it */}
            <div className="chart-3d">
              <span className="panel left">
                <span className="face">
                  <GrainLayer />
                </span>
              </span>
              <span className="panel right">
                <span className="face">
                  <GrainLayer />
                </span>
              </span>
              <span className="panel center">
                <span className="face">
                  <GrainLayer />
                  <i className="crease c1" aria-hidden="true" />
                  <i className="crease c2" aria-hidden="true" />
                </span>
              </span>
            </div>

            {/* wide maroon satin ribbon with a tall bow, around the middle */}
            <svg
              className="ribbon"
              viewBox="0 0 300 110"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="chart-satin" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#501322" />
                  <stop offset="0.16" stopColor="#8E2B3F" />
                  <stop offset="0.34" stopColor="#B8546A" />
                  <stop offset="0.46" stopColor="#7E2438" />
                  <stop offset="0.7" stopColor="#6B1E2E" />
                  <stop offset="1" stopColor="#4B1320" />
                </linearGradient>
              </defs>
              <g className="ribbon-band">
                <rect x="0" y="40" width="300" height="32" fill="url(#chart-satin)" />
                <rect x="0" y="40" width="300" height="32" fill="none" stroke="rgba(40,8,16,.35)" strokeWidth="1" />
                <rect x="0" y="45" width="300" height="3" fill="rgba(255,225,230,.3)" />
                <rect x="0" y="63" width="300" height="2" fill="rgba(255,225,230,.16)" />
              </g>
              <g className="bow">
                {/* two notched tails, hanging under the knot */}
                <path
                  d="M146 56 C141 70 133 84 125 97 L137 90 L142 103 L155 64 Z"
                  fill="url(#chart-satin)"
                  stroke="rgba(40,8,16,.42)"
                  strokeWidth="1.3"
                />
                <path
                  d="M154 56 C159 70 167 84 175 97 L163 90 L158 103 L145 64 Z"
                  fill="url(#chart-satin)"
                  stroke="rgba(40,8,16,.42)"
                  strokeWidth="1.3"
                />
                {/* two tall loops */}
                <path
                  d="M150 52 C126 30 92 24 82 40 C72 57 106 68 134 60 C142 57 147 55 150 52 Z"
                  fill="url(#chart-satin)"
                  stroke="rgba(40,8,16,.42)"
                  strokeWidth="1.4"
                />
                <path
                  d="M150 52 C174 30 208 24 218 40 C228 57 194 68 166 60 C158 57 153 55 150 52 Z"
                  fill="url(#chart-satin)"
                  stroke="rgba(40,8,16,.42)"
                  strokeWidth="1.4"
                />
                {/* satin sheen across the loops */}
                <path
                  d="M147 49 C128 35 105 30 93 37"
                  fill="none"
                  stroke="rgba(255,225,230,.32)"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
                <path
                  d="M153 49 C172 35 195 30 207 37"
                  fill="none"
                  stroke="rgba(255,225,230,.26)"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
                {/* knot */}
                <ellipse cx="150" cy="54" rx="13" ry="10.5" fill="#6B1E2E" stroke="rgba(40,8,16,.5)" strokeWidth="1.4" />
                <ellipse cx="146" cy="50" rx="5" ry="3.2" fill="rgba(255,220,226,.4)" />
              </g>
            </svg>

            {/* small cream paper circle, taped on, hand-painted 22 */}
            <span className="seal-22" aria-hidden="true">
              <i className="tape t1" />
              <i className="tape t2" />
              <b>22</b>
            </span>

            <span className="tap-hint" aria-hidden="true">
              pull the ribbon gently
            </span>
          </div>
        </div>
      ) : (
        <>
          <div className="board">
            <div className="board-paper" aria-hidden="true">
              <GrainLayer />
            </div>

            {SLOTS.map((s, i) => (
              <figure
                key={s.id}
                className={`board-photo ${s.id}`}
                style={{ "--rot": `${s.rot}deg` } as React.CSSProperties}
              >
                <span className="photo-tape" aria-hidden="true" />
                <img src={asset(s.src)} alt="" draggable={false} />
              </figure>
            ))}

            {/* light decoration — borders, corners and gutters only */}
            <CornerFlourish
              style={{ left: "1%", top: "1%", width: "12%", transform: "rotate(-6deg)" }}
            />
            <CornerFlourish
              style={{
                right: "1%",
                bottom: "1%",
                width: "12%",
                transform: "scaleX(-1) rotate(-6deg)",
              }}
            />
            <TapeDeco
              style={{ left: "2%", top: "-12px", width: "9%", transform: "rotate(-7deg)" }}
            />
            <TapeDeco
              style={{ right: "2%", top: "-10px", width: "9%", transform: "rotate(6deg)" }}
            />
            <LaceStrip style={{ left: "27%", bottom: "-8px", width: "46%", opacity: 0.95 }} />
            <MiniHeart
              className="heart-deco"
              style={{ left: "23%", top: "44%", width: "2.4%", transform: "rotate(-14deg)" }}
            />
            <MiniHeart
              className="heart-deco"
              style={{ right: "23%", top: "54%", width: "2.4%", transform: "rotate(12deg)" }}
            />
            <Sprig seed={4} style={{ left: "1%", bottom: "-6px", width: "5.5%", rotate: "-14deg" }} />
            <Sprig seed={9} style={{ right: "1%", top: "-6px", width: "5.5%", rotate: "14deg" }} />
            <Sparkle style={{ left: "24%", top: "18%" }} delay={1.2} size={22} color="#C9B6E4" />
            <Sparkle style={{ right: "24%", bottom: "16%" }} delay={3.4} size={22} color="#B7CCE8" />
            <BowDeco
              style={{ right: "22%", top: "8%", width: "5%", transform: "rotate(12deg)" }}
            />

            <div className="board-text">
              <h3>{CHART_HEADING}</h3>
              {CHART_PARAGRAPHS.map((t, i) => (
                <p key={i}>{t}</p>
              ))}
              <p className="script-line">{CHART_SIGNOFF}</p>
            </div>

            <button
              className="board-close"
              onClick={closeBoard}
              aria-label="Fold the chart paper back up"
            >
              <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true">
                <path
                  d="M6 6l12 12M18 6L6 18"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          </div>

          {/* the notepad stays exactly as it was */}
          {/* <section className="notepad">
            <h4>
              Add a note
              <span className={`notes-live ${notesLive}`} role="status">
                <i aria-hidden="true" />
                {notesLive === "live"
                  ? "live"
                  : notesLive === "connecting"
                    ? "connecting…"
                    : "local only"}
              </span>
            </h4>
            <textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="pin something to the board…"
              aria-label="Write a note for the board"
            />
            <div className="row">
              <button
                className="btn"
                onClick={() => {
                  const t = draft.trim();
                  if (!t) return;
                  addBoardNote(t);
                  setDraft("");
                }}
              >
                Leave a note
              </button>
            </div>
          </section> */}
          
          {boardNotes.length > 0 && (
            <div className="notes-stack">
              {boardNotes.map((n) => (
                <div className="note-slip" key={n.id}>
                  {n.text}
                </div>
              ))}
            </div>
          )}

          <NextGift from="chart" />
        </>
      )}
    </div>
  );
}
