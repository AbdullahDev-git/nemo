import { Link } from "react-router-dom";
import { LogoWide } from "../components/Logo";
import { asset } from "../components/Deco";
import { Petals } from "../components/Petals";
import { HomeGarden } from "../components/FloralDeco";
import { LETTER_PARAGRAPHS } from "../data/content";

const SHOTS = [
  { src: "2", cap: "the café, always", pos: "p1" },
  { src: "7", cap: "golden hour", pos: "p2" },
  { src: "11", cap: "flowers on a tuesday", pos: "p3" },
  { src: "pink", cap: "us, mostly", pos: "p4" },
];

export default function Home() {
  return (
    <div className="home paper">
      <HomeGarden />

      <header className="home-header">
        <LogoWide />
      </header>

      <div className="tag-wrap">
        <span className="tag-string" aria-hidden="true" />
        <div className="tag">Happy 22nd Birthday, Mehrab</div>
      </div>

      <div className="home-body">
        <div className="scatter">
          <div className="scatter-row">
            {SHOTS.map((s) => (
              <figure
                key={s.pos + s.cap}
                className={`polaroid corner ${s.pos}`}
              >
                <span className="tape-img" aria-hidden="true" />
                <img src={asset(s.src)} alt={s.cap} draggable={false} />
              </figure>
            ))}
          </div>

          <article className="letter">
            <h1>For you, on the twenty-second</h1>
            <p className="salute">Nemo —</p>
            {LETTER_PARAGRAPHS.map((t, i) => (
              <p key={i} className={i === 0 ? "drop" : undefined}>
                {t}
              </p>
            ))}
            <p className="sign">— Abdullah</p>
          </article>
        </div>

        <div className="home-cta">
          <Link to="/gifts" className="btn btn-ribbon">
            Start exploring your gifts
          </Link>
        </div>
      </div>

      <Petals count={9} />
    </div>
  );
}
