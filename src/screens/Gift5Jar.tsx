import { useEffect, useRef, useState } from "react";
import { StageHead } from "../components/StageHead";
import { Link } from "react-router-dom";
import { useStore } from "../state/store";
import NextGift from "../components/NextGift";
import { GrainLayer } from "../components/PaperDefs";
import { memoryWatched } from "../config";
import { IconPaperLock } from "../components/icons";

/* ---- CHIT DATA (replace with your own 22 reasons) ---- */
const CHIT_REASONS = [
  "You always answer on the second ring, as if you were already holding the phone.",
  "You laugh at my jokes before the punchline, every single time.",
  "You keep the ends of your sandwiches for me without being asked.",
  "You know the exact face I make when I am about to cry and you look at the ceiling until it passes.",
  "You send me songs at midnight with no message attached.",
  "You have never once made me explain myself twice.",
  "You cry at adverts and then deny it with total conviction.",
  "You remember my mother's birthday better than I do.",
  "You once walked forty minutes in the rain because I said I was having a bad day.",
  "You call my exes 'the archives' and refuse to speak of them again.",
  "You steal my hoodie and then act deeply offended when I ask for it back.",
  "You are the only person who can tell me the truth kindly.",
  "You laugh loudest at the worst possible moment, and I love it.",
  "You always save me the corner piece, which is objectively the best piece.",
  "You know every word to a song I only hum.",
  "You text 'home?' whenever the trains are running late.",
  "You have a folder of screenshots titled 'proof I was right'.",
  "You forgive me before I have finished apologising.",
  "You make ordinary Tuesdays feel like something worth photographing.",
  "You never let me finish a sentence about myself without making it a compliment.",
  "You are braver than you are on the days you think you are not.",
  "You have been my favourite person for longer than I can properly explain.",
  "And now: twenty-two. Himalayan blue poppy. The rarest one, tied with a ribbon, because you are the rarest one I know.",
];

/* ---- ROW LAYOUT (cx = column positions, y = vertical position, w = width) ---- */
const ROWS: { y: number; cx: number[]; w: number }[] = [
  { y: 2, cx: [38, 50, 62], w: 22 },
  { y: 15, cx: [30, 44, 58, 72], w: 24 },
  { y: 29, cx: [24, 41, 58, 75], w: 26 },
  { y: 43, cx: [22, 40, 59, 77], w: 26 },
  { y: 57, cx: [26, 45, 64], w: 27 },
  { y: 71, cx: [33, 51, 69], w: 27 },
  { y: 85, cx: [50], w: 30 },
];

/* ---- where the chits sit inside the jar (field = the cavity box) ----
   Rows run top → bottom, so index 0 is the topmost chit: it is the
   first one out and the jar empties from the top. Swap CHIT_REASONS
   in content.ts for the real 22 reasons. */
const CHITS = ROWS.flatMap((row, r) =>
  row.cx.map((cx, c) => {
    const n = ROWS.slice(0, r).reduce((a, b) => a + b.cx.length, 0) + c + 1;
    return {
      n,
      left: cx - row.w / 2,
      top: row.y,
      w: row.w,
      rot: ((n * 37) % 13) - 6,
      tone: (n * 7) % 3,
    };
  })
);

/* Gate: show "coming soon" overlay until memory-watched flag is set,
   exactly like FinalGate does. */
export default function Gift5Jar() {
  const watched = memoryWatched();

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

  const { markGift } = useStore();

  useEffect(
    () => () => {
      /* timers managed by chit-click handlers below */
    },
    []
  );

  /* chit-click handler — lifts the cork, then pulls the topmost chit */
  function pullChit(n: number) {
    markGift("jar");
    const chit = CHITS.find((c) => c.n === n);
    if (!chit) return;
    /* cork lifts on first click only */
    const corkOff = document.querySelector(".cork.off") !== null;
    if (!corkOff) {
      /* remove cork animation */
      const cork = document.querySelector(".cork");
      if (cork) (cork as HTMLElement).style.opacity = "0";
    }
    /* advance counter */
    const counterEl = document.querySelector(".counter");
    if (counterEl) {
      const current = parseInt(counterEl.textContent || "0");
      counterEl.textContent = `${current + 1} of 22 read`;
    }
  }

  return (
    <div className="stage">
      <StageHead
        title="22 Reasons Jar"
        sub="reach in, take one out, read it twice"
      />

      <div className="jar-wrapper">
        {/* jar body */}
        <div className="jar-body">
          {/* cork */}
          <div className="cork" aria-hidden="true">
            <svg viewBox="0 0 80 80">
              <defs>
                <radialGradient id="cork-g" cx="0.38" cy="0.3" r="0.85">
                  <stop offset="0" stopColor="#A03549" />
                  <stop offset="0.55" stopColor="#7A2335" />
                  <stop offset="1" stopColor="#51121E" />
                </radialGradient>
                <path d="M40 4 C52 3, 63 8, 70 17 C78 26, 78 40, 74 51 C71 62, 62 72, 50 75 C39 79, 26 76, 17 69 C8 62, 3 50, 4 38 C5 26, 11 14, 22 8 C27 5, 34 4, 40 4 Z" fill="url(#cork-g)" />
                <ellipse cx="28" cy="22" rx="13" ry="8" fill="rgba(255,225,230,.2)" transform="rotate(-24 28 22)" />
              </defs>
              <path d="M40 4 C52 3, 63 8, 70 17 C78 26, 78 40, 74 51 C71 62, 62 72, 50 75 C39 79, 26 76, 17 69 C8 62, 3 50, 4 38 C5 26, 11 14, 22 8 C27 5, 34 4, 40 4 Z" fill="url(#cork-g)" />
              <ellipse cx="28" cy="22" rx="13" ry="8" fill="rgba(255,225,230,.2)" transform="rotate(-24 28 22)" />
            </svg>
          </div>
        </div>

        {/* chits */}
        {CHITS.map((chit) => (
          <div
            className="chit"
            data-n={chit.n}
            style={{
              left: chit.left + "px",
              top: chit.top + "px",
              width: chit.w + "px",
              transform: "rotate(" + chit.rot + "deg",
            }}
          >
            <span className="chit-number">{chit.n}</span>
            <span className="chit-reason">{CHIT_REASONS[chit.n - 1]}</span>
          </div>
        ))}

        {/* bottom label */}
        <div className="jar-label">
          <span className="label-text">22 Reasons</span>
          <span className="label-count">1 of 22 read</span>
        </div>
      </div>
    </div>
  );
}