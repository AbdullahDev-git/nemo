import { useEffect, useRef, useState } from "react";
import { StageHead } from "../components/StageHead";
import { Link } from "react-router-dom";
import { asset } from "../components/Deco";
import { GrainLayer } from "../components/PaperDefs";
import { TapeDeco, Sprig, MiniHeart } from "../components/FloralDeco";
import { useStore } from "../state/store";
import NextGift from "../components/NextGift";
import {
  STORY_SECTIONS,
  ENVELOPE_PARAGRAPHS,
  LETTER_SIGNOFF,
  LETTER_HEADING,
} from "../data/content";
import { memoryWatched } from "../config";
import { IconPaperLock } from "../components/icons";

const reduceMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

type State = "closed" | "cracking" | "opening" | "letter" | "open";

/* perforation dots for the vintage stamp mask */
const PERF: [number, number][] = [];
for (let x = 4; x < 60; x += 8) {
  PERF.push([x, 0], [x, 72]);
}
for (let y = 4; y < 72; y += 8) {
  PERF.push([0, y], [60, y]);
}

/* ---- main component ---- */
export default function Gift2Envelope() {
  const watched = memoryWatched();

  /* Show "coming soon" overlay until memory-watched flag is set,
     exactly like FinalGate does. */
  if (!watched) {
    return (
      <div className="stage locked-stage">
        <div className="locked-note">
          <GrainLayer />
          <span className="locked-tape" aria-hidden="true" />
          <IconPaperLock className="locked-icon" />
          <p>This page will be visible after the Memory Rewind video, so wait.</p>
          <Link className="locked-link" to="/gifts/rewind">
            Go to Memory Rewind
          </Link>
        </div>
      </div>
    );
  }

  const [state, setState] = useState<State>("closed");
  const [settled, setSettled] = useState(false);
  const { markGift } = useStore();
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

  function clearTimers() {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  }

  /* seal cracks → flap opens in 3D → letter rises → letter fills the view */
  function breakSeal() {
    if (state !== "closed") return;
    markGift("envelope");
    if (reduceMotion()) {
      setState("open");
      setSettled(true);
      return;
    }
    setState("cracking");
    later(() => setState("opening"), 520);
    later(() => setState("letter"), 1340);
    later(() => setState("open"), 2260);
    later(() => setSettled(true), 2880);
  }

  function foldBack() {
    clearTimers();
    setSettled(false);
    setState("closed");
  }

  const gone = state === "open";

  return (
    <div className="stage">
      <StageHead
        title="Nemo's Envelope"
        sub="sealed with wax, opened with a thumb"
      />

      <div className="env-swap">
        {/* the closed envelope (kept mounted, hidden, while the letter shows) */}
        <div
          className={`center-stage env-center${state === "open" && settled ? " hidden" : ""}`}
        >
          <div
            className={`env-stage sway ${gone ? "gone" : ""}`}
            data-state={state}
            role="button"
            tabIndex={gone ? -1 : 0}
            aria-hidden={gone}
            aria-label="Press the wax seal to open the envelope"
            onClick={breakSeal}
            onKeyDown={(e) =>
              (e.key === "Enter" || e.key === " ") &&
              (e.preventDefault(), state === "closed" && breakSeal())
            }
          >
            <div className="env-body">
              {/* static aged-paper layer: fibres, tea stains, foxing, worn edges */}
              <span className="env-bg" aria-hidden="true">
                <GrainLayer />
              </span>

              {/* folded letter waiting inside the pocket */}
              <span className="letter-pocket" aria-hidden="true">
                <span className="letter-peek">
                  <i className="lp-fold f1" />
                  <i className="lp-fold f2" />
                </span>
              </span>

              {/* diagonal side folds of the envelope back */}
              <svg
                className="env-creases"
                viewBox="0 0 142 100"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <path d="M34 0 L34 70 L0 100 L0 0 Z" fill="rgba(146,112,78,.16)" />
                <path d="M108 0 L108 70 L142 100 L142 0 Z" fill="rgba(146,112,78,.13)" />
                <g stroke="rgba(114,88,60,.55)" strokeWidth="0.7" fill="none">
                  <path d="M34 0 L34 70 L108 70 L108 0" />
                  <path d="M0 100 L34 70 M142 100 L108 70" />
                </g>
              </svg>

              {/* handwriting, brown-black ink */}
              <span className="env-hand" aria-hidden="true">
                <b className="hand-name">Nemo's</b>
                <b className="hand-22">22</b>
              </span>
            </div>

            {/* the V flap — hinged at its top edge, dusty pink lining behind */}
            <span className="env-flap" aria-hidden="true">
              <i className="flap-face front">
                <GrainLayer />
              </i>
              <i className="flap-face back" />
            </span>

            {/* vintage stamp with perforated edge — tucked into the top-right corner */}
            <span className="env-stamp" aria-hidden="true">
              <svg viewBox="0 0 60 72">
                <defs>
                  <mask id="stamp-perf">
                    <rect width="60" height="72" fill="#fff" />
                    {PERF.map(([cx, cy], i) => (
                      <circle key={i} cx={cx} cy={cy} r="3.4" fill="#000" />
                    ))}
                  </mask>
                  <g mask="url(#stamp-perf)">
                    <rect width="60" height="72" fill="#EFE4CB" />
                    <rect x="4" y="4" width="52" height="64" fill="none" stroke="#B89A74" strokeWidth="1" />
                    <path d="M30 40 C29 34 30 30 30 26" stroke="#7C9A6A" strokeWidth="1.6" fill="none" />
                    <path d="M30 34 C26 33 23 30 23.6 27.6 C26.6 28.4 29.4 30.6 30 34 Z" fill="#7C9A6A" />
                    {[0, 72, 144, 216, 288].map((a) => (
                      <ellipse
                        key={a}
                        cx="30"
                        cy="19"
                        rx="3.6"
                        ry="5.4"
                        fill={a === 144 ? "#3B5BA9" : a % 144 === 0 ? "#6F8FD6" : "#B7CCE8"}
                        transform={`rotate(${a} 30 24)`}
                      />
                    ))}
                    <circle cx="30" cy="24" r="2.6" fill="#F6D5DD" />
                    <text
                      x="30"
                      y="62"
                      textAnchor="middle"
                      fontFamily="Cormorant Garamond, serif"
                      fontSize="11"
                      fill="#6B1E2E"
                      letterSpacing="1"
                    >
                      22
                    </text>
                  </g>
                </defs>
              </svg>
            </span>

            {/* faint circular postmark, overlapping the stamp */}
            <span className="env-postmark" aria-hidden="true">
              <svg viewBox="0 0 100 100">
                <circle cx="50" cy="50" r="40" fill="none" stroke="#5B4636" strokeWidth="3" opacity="0.5" />
                <circle cx="50" cy="50" r="33" fill="none" stroke="#5B4636" strokeWidth="1.4" opacity="0.45" />
                <text
                  x="50"
                  y="45"
                  textAnchor="middle"
                  fontFamily="Cormorant Garamond, serif"
                  fontSize="12"
                  letterSpacing="2"
                  fill="#5B4636"
                  opacity="0.6"
                >
                  22 DEC
                </text>
                <text
                  x="50"
                  y="62"
                  textAnchor="middle"
                  fontFamily="Cormorant Garamond, serif"
                  fontSize="10"
                  letterSpacing="2"
                  fill="#5B4636"
                  opacity="0.55"
                >
                  9 PM
                </text>
                <path
                  d="M24 74 q7 -5 14 0 t14 0 t14 0"
                  fill="none"
                  stroke="#5B4636"
                  strokeWidth="1.6"
                  opacity="0.4"
                />
              </svg>
            </span>

            {/* glossy maroon wax seal with an embossed heart, two crackable halves */}
            <span className="wax-seal" aria-hidden="true">
              <i className="seal-piece p1">
                <svg viewBox="0 0 80 80">
                  <defs>
                    <radialGradient id="wax-g" cx="0.38" cy="0.3" r="0.85">
                      <stop offset="0" stopColor="#A03549" />
                      <stop offset="0.55" stopColor="#7A2335" />
                      <stop offset="1" stopColor="#51121E" />
                    </radialGradient>
                    <path
                      d="M40 4 C52 3, 63 8, 70 17 C78 26, 78 40, 74 51 C71 62, 62 72, 50 75 C39 79, 26 76, 17 69 C8 62, 3 50, 4 38 C5 26, 11 14, 22 8 C27 5, 34 4, 40 4 Z"
                      fill="url(#wax-g)"
                    />
                  </defs>
                  <ellipse cx="28" cy="22" rx="13" ry="8" fill="rgba(255,225,230,.2)" transform="rotate(-24 28 22)" />
                  <path
                    d="M40 56 S26 46, 26 37 c0-5 4-8.4 8-8.4 3 0 5.2 2 6 4.2.8-2.2 3-4.2 6-4.2 4 0 8 3.4 8 8.4 0 9-14 19-14 19Z"
                      fill="none"
                      stroke="rgba(46,10,18,.55)"
                      strokeWidth="3.4"
                    />
                    <path
                      d="M40 53.4 S28.6 44.6, 28.6 37.4 c0-3.9 3.1-6.6 6.2-6.6 2.3 0 4 1.5 4.7 3.3"
                      fill="none"
                      stroke="rgba(255,214,220,.35)"
                      strokeWidth="1.8"
                    />
                    <path
                      d="M40 53.4 S28.6 44.6, 28.6 37.4 c0-3.9 3.1-6.6 6.2-6.6 2.3 0 4 1.5 4.7 3.3"
                      fill="none"
                      stroke="rgba(255,214,220,.35)"
                      strokeWidth="1.8"
                    />
                </svg>
              </i>
              <i className="seal-piece p2">
                <svg viewBox="0 0 80 80">
                  <path d="M40 4 C52 3, 63 8, 70 17 C78 26, 78 40, 74 51 C71 62, 62 72, 50 75 C39 79, 26 76, 17 69 C8 62, 3 50, 4 4 Z" fill="url(#wax-g)" />
                  <ellipse cx="28" cy="22" rx="13" ry="8" fill="rgba(255,225,230,.2)" transform="rotate(-24 28 22)" />
                  <path d="M40 56 S26 46, 26 37 c0-5 4-8.4 8-8.4 3 0 5.2 2 6 4.2.8-2.2 3-4.2 6-4.2 4 0 8 3.4 8 8.4 0 9-14 19-14 19Z" fill="none" stroke="rgba(46,10,18,.55)" strokeWidth="3.4" />
                  <path d="M40 53.4 S28.6 44.6, 28.6 37.4 c0-3.9 3.1-6.6 6.2-6.6 2.3 0 4 1.5 4.7 3.3" fill="none" stroke="rgba(255,214,220,.35)" strokeWidth="1.8" />
                </svg>
              </i>
            </span>

            {state === "closed" && (
              <span className="tap-hint" aria-hidden="true">
                press the seal
              </span>
            )}
          </div>
        </div>

        {/* the letter — one single sheet that fills the view and scrolls itself */}
        {state === "open" && (
          <div className={`letter-full${settled ? " settled" : ""}`}>
            <div className="letter-paper">
              <span className="letter-bg" aria-hidden="true">
                <GrainLayer />
              </span>

              <div className="letter-scroll">
                <h3 className="letter-head">{LETTER_HEADING}</h3>
                <span className="head-orn" aria-hidden="true">
                  <svg viewBox="0 0 240 30">
                    <g fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
                      <path d="M18 20 C50 7 84 7 106 16" />
                      <path d="M222 20 C190 7 156 7 134 16" />
                      <path d="M18 20 c7 4 14 3 20 -1" strokeWidth="1.2" />
                      <path d="M222 20 c-7 4 -14 3 -20 -1" strokeWidth="1.2" />
                    </g>
                    <path d="M120 8 l5.5 7.5 -5.5 7.5 -5.5 -7.5 Z" fill="currentColor" />
                    <circle cx="106" cy="16" r="2.6" fill="currentColor" />
                    <circle cx="134" cy="16" r="2.6" fill="currentColor" />
                    <circle cx="41" cy="18" r="1.7" fill="currentColor" opacity="0.75" />
                    <circle cx="199" cy="18" r="1.7" fill="currentColor" opacity="0.75" />
                  </svg>
                </span>

                {ENVELOPE_PARAGRAPHS.slice(0, 4).map((t, i) => (
                  <div className={`letter-row ${i % 2 ? "flip" : ""}`} key={i}>
                    <div className="letter-copy">
                      <p dangerouslySetInnerHTML={{ __html: t }}></p>
                    </div>
                    <figure className="polaroid letter-photo">
                      <TapeDeco
                        style={{
                          left: "28%",
                          top: -12,
                          width: "46%",
                          transform: `rotate(${i % 2 ? 5 : -6}deg)`,
                        }}
                      />
                      <img
                        src={asset(STORY_SECTIONS[i].photo)}
                        alt={STORY_SECTIONS[i].caption}
                        draggable={false}
                      />
                      <figcaption>{STORY_SECTIONS[i].caption}</figcaption>
                    </figure>
                  </div>
                ))}

                <p className="script-line letter-sign">{LETTER_SIGNOFF}</p>
              </div>

              {/* edge scrapbook decoration — gutters and corners only, never the text */}
              <TapeDeco
                style={{ left: "3%", top: -12, width: "13%", transform: "rotate(-7deg)" }}
              />
              <TapeDeco
                style={{ right: "3%", bottom: -10, width: "12%", transform: "rotate(6deg)" }}
              />
              <Sprig seed={3} style={{ left: "3%", top: "34%", width: "5%", rotate: "-14deg" }} />
              <Sprig seed={7} style={{ right: "3%", top: "60%", width: "5%", rotate: "12deg" }} />
              <MiniHeart
                style={{ left: "4.5%", bottom: "7%", width: "2.2%", transform: "rotate(-10deg)" }}
              />
              <span className="blue-sprig" aria-hidden="true">
                <svg viewBox="0 0 40 64">
                  <path d="M20 62 C19 50 21 42 20 32" stroke="#7C9A6A" strokeWidth="2.4" fill="none" strokeLinecap="round" />
                  <path d="M20 46 C15 45 11.6 41.6 12.4 38.4 C16 39.4 19.2 42.4 20 46 Z" fill="#7C9A6A" />
                  {[0, 72, 144, 216, 288].map((a) => (
                    <ellipse
                      key={a}
                      cx="20"
                      cy="17"
                      rx="5.4"
                      ry="8"
                      fill={a === 144 ? "#3B5BA9" : a % 144 === 0 ? "#6F8FD6" : "#B7CCE8"}
                      transform={`rotate(${a} 20 25)`}
                    />
                  ))}
                  <circle cx="20" cy="25" r="4" fill="#F6D5DD" />
                  <circle cx="20" cy="25" r="1.7" fill="#FBEAEE" />
                </svg>
              </span>
            </div>
          </div>
        )}

        <button className="letter-close" onClick={foldBack} aria-label="Fold the letter back into the envelope">
          <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </button>
      </div>
    </div>
  );
}