import { Link } from "react-router-dom";
import { GIFT_META } from "../data/content";

/* The order the book is meant to be read in: the four gifts, then the
   rewind. Each gift renders <NextGift from="…" /> at its end so the
   reader can keep going without opening the contents again. */
const ORDER = ["chart", "envelope", "jar", "flowers", "rewind"] as const;
export type GiftId = (typeof ORDER)[number];

const REWIND = { label: "Memory rewind", sub: "roll the film" };

/**
 * A paper gift tag that links to the next thing to read.
 * Returns nothing on the last entry (rewind has no successor).
 */
export default function NextGift({ from }: { from: GiftId }) {
  const i = ORDER.indexOf(from);
  const next = ORDER[i + 1];
  if (!next) return null;

  const meta = GIFT_META.find((g) => g.id === next);
  const label = meta ? meta.label : REWIND.label;
  const sub = meta ? meta.sub : REWIND.sub;

  return (
    <div className="next-gift">
      <Link className="btn-next" to={`/gifts/${next}`}>
        <span className="next-kicker">keep going</span>
        <span className="next-label">{label}</span>
        <span className="next-sub">{sub}</span>
        <span className="next-arrow" aria-hidden="true">
          <svg viewBox="0 0 44 16" width="44" height="16">
            <path
              d="M2 8 H38 M31 2.5 C34 5 36.5 6.8 41 8 C36.5 9.2 34 11 31 13.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
      </Link>
    </div>
  );
}
