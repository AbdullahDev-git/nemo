import { useEffect, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { LogoRound } from "./Logo";
import {
  IconChart,
  IconEnvelope,
  IconJar,
  IconFlower,
  IconFilm,
  IconPaperLock,
} from "./icons";
import { GIFT_META } from "../data/content";
import { memoryWatched, onMemoryWatched } from "../config";

/* Active-item decoration: a pink washi strip that draws itself in
   left → right, a small blue flower that blooms and then sways at the
   corner, and three tiny sparkles. Pure SVG/CSS, behind the text. */
function NavActiveDeco() {
  return (
    <span className="nav-deco" aria-hidden="true">
      <span className="washi" />
      <svg className="nav-flower" viewBox="0 0 44 44">
        <path
          d="M22 40 C21 34 22 30 22 26"
          fill="none"
          stroke="#7C9A6A"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path d="M22 33 C17 32 14 29 14.6 26.6 C18 27.4 21.4 29.6 22 33 Z" fill="#7C9A6A" />
        {[0, 72, 144, 216, 288].map((a) => (
          <ellipse
            key={a}
            cx="22"
            cy="15.5"
            rx="4.6"
            ry="6.6"
            fill={a === 144 ? "#3B5BA9" : a % 144 === 0 ? "#6F8FD6" : "#B7CCE8"}
            transform={`rotate(${a} 22 22)`}
          />
        ))}
        <circle cx="22" cy="22" r="3.2" fill="#F6D5DD" />
        <circle cx="22" cy="22" r="1.4" fill="#FBEAEE" />
      </svg>
      <i className="nav-sparkle n1" />
      <i className="nav-sparkle n2" />
      <i className="nav-sparkle n3" />
    </span>
  );
}

const ICONS: Record<string, (p: { className?: string }) => JSX.Element> = {
  chart: IconChart,
  envelope: IconEnvelope,
  jar: IconJar,
  flowers: IconFlower,
};

function useMobile() {
  const [m, setM] = useState(
    typeof window !== "undefined" ? window.innerWidth <= 860 : false
  );
  useEffect(() => {
    const on = () => setM(window.innerWidth <= 860);
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);
  return m;
}

export function Sidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const [open, setOpen] = useState(false);
  const [watched, setWatched] = useState(memoryWatched());
  const mobile = useMobile();
  const nav = useNavigate();
  const location = useLocation();

  useEffect(() => onMemoryWatched(() => setWatched(memoryWatched())), []);

  useEffect(() => {
    if (!mobile) setOpen(false);
  }, [mobile]);

  /* a gift takes the whole screen: fold the drawer/spine as soon as one
     opens. It stays as the reader left it afterwards (no auto-restore)
     and can always be brought back with the toggle. */
  useEffect(() => {
    if (/^\/gifts\/(chart|envelope|jar|flowers)\/?$/.test(location.pathname)) {
      setOpen(false);
      setCollapsed(true);
    }
  }, [location.pathname]);

  const close = () => setOpen(false);

  return (
    <>
      <button
        className="spine-toggle"
        aria-label={mobile ? "Open the contents" : "Collapse the contents"}
        onClick={() => (mobile ? setOpen((v) => !v) : setCollapsed((v) => !v))}
      >
        <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
          <g
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
          >
            <path d="M4 6.5h16M4 12h16M4 17.5h16" />
          </g>
        </svg>
      </button>

      {mobile && open && <div className="scrim" onClick={close} />}

      <nav
        className={`spine ${collapsed && !mobile ? "collapsed" : ""} ${
          open ? "open" : ""
        }`}
        aria-label="Scrapbook contents"
      >
        <div className="spine-head">
          <LogoRound size={62} />
          <div>
            <div className="spine-title">Nemo's 22</div>
            <div className="nav-sub">a scrapbook</div>
          </div>
        </div>

        <div className="spine-divider" />

        {GIFT_META.map((g) => {
          const Icon = ICONS[g.id];
          return (
            <NavLink
              key={g.id}
              to={`/gifts/${g.id}`}
              onClick={close}
              className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}
            >
              {({ isActive }) => (
                <>
                  {isActive && <NavActiveDeco />}
                  <Icon className="nav-icon" />
                  <span>
                    <span className="nav-label">
                      Gift {g.n} · {g.label}
                    </span>
                    <span className="nav-sub">{g.sub}</span>
                  </span>
                </>
              )}
            </NavLink>
          );
        })}

        <div className="spine-divider" />

        <NavLink
          to="/gifts/rewind"
          onClick={close}
          className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}
        >
          {({ isActive }) => (
            <>
              {isActive && <NavActiveDeco />}
              <IconFilm className="nav-icon" />
              <span>
                <span className="nav-label">Memory Rewind</span>
                <span className="nav-sub">roll the film</span>
              </span>
            </>
          )}
        </NavLink>

        <div className="spine-divider" />

        <button
          className={`nav-item final-item ${watched ? "" : "locked"}`}
          style={{ background: "transparent" }}
          onClick={() => {
            close();
            nav("/final");
          }}
        >
          <span className="nav-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
              <path d="M5 4.6h11.4l3 3v11.8H5z" />
              <path d="M8.4 9.4h7.2M8.4 12.6h7.2M8.4 15.8h4.4" />
            </svg>
          </span>
          <span>
            <span className="nav-label">
              The last page
              {!watched && <IconPaperLock className="nav-lock" />}
            </span>
            <span className="nav-sub">close the book</span>
          </span>
        </button>

        <div style={{ flex: 1 }} />
        <div className="nav-sub" style={{ padding: "10px 22px 0" }}>
          made for nemo · xx
        </div>
      </nav>
    </>
  );
}
