import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { UNLOCK_AT, MEMORY_VIDEO_SRC, setMemoryWatched } from "../config";

const INTRO = "Let's take a little trip back...";

type Phase = "countdown" | "dissolving" | "video" | "missing";

const pad = (n: number) => String(n).padStart(2, "0");

export default function Rewind() {
  const nav = useNavigate();
  const [typed, setTyped] = useState("");
  const [phase, setPhase] = useState<Phase>("countdown");
  const [ended, setEnded] = useState(false);
  const [prog, setProg] = useState(0);
  const dissolveTimer = useRef<number | null>(null);

  /* the single source of truth: Date.now() vs UNLOCK_AT, never a decrement */
  const target = useMemo(() => new Date(UNLOCK_AT).getTime(), []);
  const valid = !Number.isNaN(target);
  const [now, setNow] = useState(() => Date.now());
  const unlocked = !valid || now >= target;

  /* open the page long after unlock: skip the countdown */
  useEffect(() => {
    if (unlocked && phase === "countdown") setPhase("video");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* tick every second from Date.now(); pause while the tab is hidden */
  useEffect(() => {
    if (unlocked) return;
    const id = window.setInterval(() => {
      if (document.hidden) return;
      setNow(Date.now());
    }, 1000);
    const onVis = () => {
      if (!document.hidden) setNow(Date.now());
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [unlocked]);

  /* at zero: the countdown dissolves and the video takes its place */
  useEffect(() => {
    if (!unlocked || phase !== "countdown") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setPhase("video");
      return;
    }
    setPhase("dissolving");
    dissolveTimer.current = window.setTimeout(() => setPhase("video"), 950);
    return () => {
      if (dissolveTimer.current) window.clearTimeout(dissolveTimer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unlocked]);

  /* typewriter intro */
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setTyped(INTRO);
      return;
    }
    let i = 0;
    const id = window.setInterval(() => {
      i += 1;
      setTyped(INTRO.slice(0, i));
      if (i >= INTRO.length) window.clearInterval(id);
    }, 52);
    return () => window.clearInterval(id);
  }, []);

  const remain = Math.max(0, target - now);
  const hh = Math.floor(remain / 3600000);
  const mm = Math.floor(remain / 60000) % 60;
  const ss = Math.floor(remain / 1000) % 60;

  function onEnded() {
    setEnded(true);
    setProg(1);
    setMemoryWatched(true); // the final page unlocks right here
  }

  const status =
    phase === "countdown" || phase === "dissolving"
      ? "counting down"
      : phase === "missing"
      ? "stand by"
      : ended
      ? "end of reel"
      : "rolling";

  return (
    <div className="rewind">
      <div className="holes top" aria-hidden="true" />
      <div className="holes bottom" aria-hidden="true" />

      <div className="rewind-inner">
        <div className="intro">{typed}</div>
        <h1>Memory rewind</h1>

        <div className="film-frame">
          <div className="sprockets t" aria-hidden="true" />
          <div className="sprockets b" aria-hidden="true" />

          <div className="film-screen">
            {/* --- the countdown --- */}
            {(phase === "countdown" || phase === "dissolving") && (
              <div
                className={`countdown ${phase === "dissolving" ? "dissolving" : ""}`}
                role="timer"
                aria-label={`The memory unlocks at ${UNLOCK_AT}`}
              >
                <p className="cd-label">Your memory unlocks in</p>
                <div className="cd-units" aria-hidden="true">
                  <span className="cd-unit">
                    <b>{pad(hh)}</b>
                    <i>hours</i>
                  </span>
                  <span className="cd-colon">:</span>
                  <span className="cd-unit">
                    <b>{pad(mm)}</b>
                    <i>minutes</i>
                  </span>
                  <span className="cd-colon">:</span>
                  <span className="cd-unit">
                    <b>{pad(ss)}</b>
                    <i>seconds</i>
                  </span>
                </div>
                <p className="cd-when">Unlocks 22 Dec, 9:00 PM (Pakistan time)</p>
              </div>
            )}

            {/* --- the video, in the old film frame --- */}
            {(phase === "dissolving" || phase === "video") && (
              <video
                className={`memory-video ${phase === "dissolving" ? "pre" : ""}`}
                src={MEMORY_VIDEO_SRC}
                controls
                playsInline
                onTimeUpdate={(e) => {
                  const v = e.currentTarget;
                  if (v.duration) setProg(v.currentTime / v.duration);
                }}
                onEnded={onEnded}
                onError={() => setPhase("missing")}
              />
            )}

            {/* --- friendly fallback when the file is not there yet --- */}
            {phase === "missing" && (
              <div className="film-missing">
                <span className="script-line">Your memory is on its way</span>
                <p>The film is still being developed — check back a little later.</p>
              </div>
            )}

            <div className="grain" aria-hidden="true" />
          </div>

          <div className="film-bar">
            <span>{status}</span>
            <div className="film-track">
              <i style={{ width: `${Math.round(prog * 100)}%` }} />
            </div>
            <span>{ended ? "reel 01" : unlocked ? "reel 01" : "wait"}</span>
          </div>
        </div>

        {ended && (
          <div className="rewind-proceed">
            <button className="btn" onClick={() => nav("/final")}>
              Proceed
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
