import { useState } from "react";
import { Link } from "react-router-dom";
import { asset } from "../components/Deco";
import { Petals } from "../components/Petals";
import { FinalGarden } from "../components/FloralDeco";
import { useStore } from "../state/store";
import { FINAL_PARAGRAPHS } from "../data/content";

const SHOTS = [
  { src: "photo-1", cap: "the café, always" },
  { src: "photo-3", cap: "golden hour" },
  { src: "photo-2", cap: "flowers on a tuesday" },
];

export default function Final() {
  const { replies, addReply } = useStore();
  const [draft, setDraft] = useState("");

  function send() {
    const t = draft.trim();
    if (!t) return;
    addReply(t);
    setDraft("");
  }

  return (
    <div className="final paper">
      <FinalGarden />

      <div className="final-inner">
        <span className="candle-glow" aria-hidden="true" />
        <h1 className="script">Happy 22nd Birthday, Nemo</h1>
        <div className="final-sub">the last page · keep it somewhere you will find it</div>

        <div className="final-polaroids">
          {SHOTS.map((s, i) => (
            <figure className="polaroid" key={s.cap} style={{ transform: `rotate(${i === 1 ? 2.4 : -2}deg)` }}>
              <img
                src={asset(s.src)}
                alt={s.cap}
                draggable={false}
              />
              <figcaption>{s.cap}</figcaption>
            </figure>
          ))}
        </div>

        <article className="final-letter serif-body">
          {FINAL_PARAGRAPHS.map((t, i) => (
            <p key={i} className={i === 0 ? "drop" : undefined}>
              {t}
            </p>
          ))}
          <p className="script" style={{ fontSize: "1.7rem", color: "var(--maroon)", marginBottom: 0 }}>
            — your best friend, always
          </p>
        </article>

        <section className="reply-box">
          <h3>Want to say something back?</h3>
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="write it here — anything, even just 'hi'…"
            aria-label="Write a reply"
          />
          <div className="row">
            <button className="btn" onClick={send}>
              Send
            </button>
          </div>

          {replies.map((r, i) => (
            <div className="sent-note" key={i} style={{ animationDelay: `${i * 0.05}s` }}>
              {r}
            </div>
          ))}
          {replies.length > 0 && (
            <div className="caption" style={{ textAlign: "center", marginTop: 14 }}>
              tucked into the back cover — i will read them all tonight
            </div>
          )}
        </section>

        <div className="final-footer">
          <Link to="/home" className="back-link" style={{ marginBottom: 18 }}>
            ← back to the front page
          </Link>
          <div>made with love</div>
        </div>
      </div>

      <Petals count={16} />
    </div>
  );
}
