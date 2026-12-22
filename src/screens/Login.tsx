import { useState, FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { LogoRound } from "../components/Logo";
import { asset } from "../components/Deco";
import { useStore } from "../state/store";

export default function Login() {
  const { login } = useStore();
  const nav = useNavigate();
  const [user, setUser] = useState("");
  const [pass, setPass] = useState("");
  const [err, setErr] = useState(false);
  const [pressing, setPressing] = useState(false);

  function submit(e: FormEvent) {
    e.preventDefault();
    // short shimmer while the "seal" is being pressed
    if (pressing) return;
    setPressing(true);
    window.setTimeout(() => setPressing(false), 520);

    if (login(user, pass)) {
      setErr(false);
      nav("/home", { replace: true });
    } else {
      setErr(true);
    }
  }

  return (
    <div className="login-screen">
      <img className="login-bg" src={asset("12")} alt="" aria-hidden="true" />
      <div className="login-veil" aria-hidden="true" />

      <form className="login-card" onSubmit={submit} noValidate>
        <div style={{ display: "grid", placeItems: "center", marginTop: 4 }}>
          <LogoRound size={128} />
        </div>

        <h1 className="login-title">Hello, Nemo</h1>

        <div className="field">
          <label htmlFor="u">Username</label>
          <input
            id="u"
            name="username"
            type="text"
            autoComplete="username"
            value={user}
            onChange={(e) => {
              setUser(e.target.value);
              setErr(false);
            }}
          />
        </div>

        <div className="field">
          <label htmlFor="p">Password</label>
          <input
            id="p"
            name="password"
            type="password"
            autoComplete="current-password"
            value={pass}
            onChange={(e) => {
              setPass(e.target.value);
              setErr(false);
            }}
          />
        </div>

        <button
          className={`seal-btn ${pressing ? "shimmering" : ""}`}
          type="submit"
        >
          <span className="seal-icon" aria-hidden="true">
            {/* small heart-key mark */}
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none">
              <path
                d="M12 20.4s-7.2-4.5-7.2-9.4A4.2 4.2 0 0 1 12 8.3a4.2 4.2 0 0 1 7.2 2.7c0 4.9-7.2 9.4-7.2 9.4Z"
                fill="#F6D5DD"
                stroke="#FBEAEE"
                strokeWidth="1.2"
                strokeLinejoin="round"
              />
              <circle cx="12" cy="11.4" r="1.5" fill="#6B1E2E" />
            </svg>
          </span>
          <span className="seal-label">Open</span>
        </button>

        {err && (
          <div className="login-error" role="alert">
            Hmm, that doesn't look right. Try again.
          </div>
        )}
      </form>
    </div>
  );
}
