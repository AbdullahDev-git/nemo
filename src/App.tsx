import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { useStore } from "./state/store";
import Login from "./screens/Login";
import Home from "./screens/Home";
import GiftsHub from "./screens/GiftsHub";
import FinalGate from "./screens/FinalGate";
import { PaperDefs } from "./components/PaperDefs";

export default function App() {
  const { authed } = useStore();
  const location = useLocation();

  return (
    <>
      <PaperDefs />
      <Routes location={location}>
      <Route path="/" element={authed ? <Navigate to="/home" replace /> : <Login />} />

      <Route
        path="/home"
        element={
          <Guard authed={authed}>
            <Home />
          </Guard>
        }
      />

      <Route
        path="/gifts/*"
        element={
          <Guard authed={authed}>
            <GiftsHub />
          </Guard>
        }
      />

      <Route
        path="/final"
        element={
          <Guard authed={authed}>
            <FinalGate />
          </Guard>
        }
      />

      <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}

function Guard({ authed, children }: { authed: boolean; children: JSX.Element }) {
  if (!authed) return <Navigate to="/" replace />;
  return <>{children}</>;
}
