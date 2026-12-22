import { Link } from "react-router-dom";

export function StageHead({
  title,
  sub,
}: {
  title: string;
  sub?: string;
}) {
  return (
    <div className="stage-head">
      <Link to="/gifts" className="back-link">
        ← back to the contents
      </Link>
      <h1>{title}</h1>
      {sub && <div className="sub">{sub}</div>}
    </div>
  );
}
