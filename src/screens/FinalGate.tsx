import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Final from "./Final";
import { IconPaperLock } from "../components/icons";
import { GrainLayer } from "../components/PaperDefs";
import { memoryWatched, onMemoryWatched } from "../config";

/* The final page only renders once the Memory Rewind video has ended
   (localStorage flag "memoryWatched"). Before that, one handwritten
   paper note explains the wait — no countdown, no details.         */
export default function FinalGate() {
  const [watched, setWatched] = useState(memoryWatched());

  useEffect(() => onMemoryWatched(() => setWatched(memoryWatched())), []);

  if (watched) return <Final />;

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
