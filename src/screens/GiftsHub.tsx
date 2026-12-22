import { Route, Routes, useLocation, Link, useNavigate } from "react-router-dom";
import { Sidebar } from "../components/Sidebar";
import { GIFT_META } from "../data/content";
import { useStore } from "../state/store";
import Gift1Chart from "./Gift1Chart";
import Gift2Envelope from "./Gift2Envelope";
import Gift5Jar from "./Gift5Jar";
import Gift6Flowers from "./Gift6Flowers";
import Rewind from "./Rewind";

export default function GiftsHub() {
  const location = useLocation();

  return (
    <div className="hub">
      <Sidebar />
      <main className="hub-main">
        <div className="page-turn" key={location.pathname}>
          <Routes location={location}>
            <Route index element={<Welcome />} />
            <Route path="chart" element={<Gift1Chart />} />
            <Route path="envelope" element={<Gift2Envelope />} />
            <Route path="jar" element={<Gift5Jar />} />
            <Route path="flowers" element={<Gift6Flowers />} />
            <Route path="rewind" element={<Rewind />} />
            <Route path="*" element={<Welcome />} />
          </Routes>
        </div>
      </main>
    </div>
  );
}

function Welcome() {
  const { openedGifts } = useStore();
  const navigate = useNavigate();

  return (
    <div className="hub-welcome fade">
      <h2>Four little things, made by hand</h2>
      <p>
        Take them in any order you like. Nothing here expires and nothing counts
        down — the tape will hold until you decide otherwise.
      </p>
      <p>Start wherever your thumb lands.</p>

      <div className="gift-grid">
        {GIFT_META.map((g) => {
          const isOpened = openedGifts.includes(g.id);
          // Chart (1) and Flowers (4) are always navigable
          const isNavigable = g.id === "chart" || g.id === "flowers";
          const isUpcoming = !isOpened && !isNavigable;
          const handleClick = (e: React.MouseEvent) => {
            e.preventDefault();
            // Show waiting state only for upcoming gifts
            if (isUpcoming) {
              const link = e.currentTarget.querySelector("a");
              if (link) {
                link.textContent = "Wait...";
                link.style.pointerEvents = "none";
              }
              setTimeout(() => {
                navigate(`/gifts/${g.id}`);
              }, 1500);
            } else {
              // Navigate immediately for navigable gifts
              navigate(`/gifts/${g.id}`);
            }
          };
          return (
            <Link
              key={g.id}
              to={`/gifts/${g.id}`}
              className={`chip ${isOpened ? "done" : isUpcoming ? "upcoming" : ""}`}
              onClick={handleClick}
            >
              {g.n}. {g.label}
            </Link>
          );
        })}
        <Link to="/gifts/rewind" className="chip">
          Memory Rewind
        </Link>
      </div>
    </div>
  );
}
