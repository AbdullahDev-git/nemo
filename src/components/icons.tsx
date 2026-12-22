type P = { className?: string };

const base = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.5,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

/** chart paper — a sheet with a snapshot in the corner */
export function IconChart({ className }: P) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" {...base}>
      <path d="M4.5 3.6c4.6-.7 10.4-.6 15 .2.4 4.7.4 11.6-.2 16.5-4.7.5-10.4.5-14.9-.1-.5-4.7-.5-11.6.1-16.6Z" />
      <path d="M7.4 12.1c1.6-.4 3.2-.5 4.8-.3" />
      <path d="M7.4 15.1c2.4-.4 4.9-.5 7.3-.2" />
      <path d="M14.4 6.2h3.1v3.4h-3.1z" />
      <path d="M14.9 9.1l1-1.1.8.9.6-.6" />
    </svg>
  );
}

/** closed envelope with a wax seal */
export function IconEnvelope({ className }: P) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" {...base}>
      <path d="M3.4 6.6c5.7-.6 11.5-.6 17.2 0 .4 3.6.4 7.3 0 10.9-5.7.6-11.5.6-17.2 0-.4-3.6-.4-7.3 0-10.9Z" />
      <path d="M3.7 7c2.8 2.6 5.6 5 8.3 7.3 2.8-2.3 5.6-4.7 8.3-7.3" />
      <circle cx="12" cy="13.4" r="1.7" />
    </svg>
  );
}

/** a little paper padlock — the final page, still shut */
export function IconPaperLock({ className }: P) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" {...base}>
      <path d="M7.9 10.4V8.1a4.1 4.1 0 0 1 8.2 0v2.3" />
      <path d="M5.6 10.4h10.7l2.1 2.1v6.1a1.3 1.3 0 0 1-1.3 1.3H6.9a1.3 1.3 0 0 1-1.3-1.3z" />
      <path d="M16.3 10.4v2.1h2.1" />
      <circle cx="12" cy="15.6" r="1.3" />
      <path d="M12 16.9v1.6" />
    </svg>
  );
}

/** 22 reasons jar */
export function IconJar({ className }: P) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" {...base}>
      <path d="M7.6 4.6h8.8v2.1c1.4.9 2.1 2.3 2.1 4.1v6.4c0 1.4-1 2.4-2.4 2.4H7.9c-1.4 0-2.4-1-2.4-2.4v-6.4c0-1.8.7-3.2 2.1-4.1V4.6Z" />
      <path d="M6.9 3.1h10.2v1.9H6.9z" />
      <path d="M8.6 12.4l2.1-1.4 1.9 1.5 2.4-1.6" />
      <path d="M8.7 16.1l2.2-1.3 1.8 1.4 2.3-1.5" />
    </svg>
  );
}

/** a blue flower */
export function IconFlower({ className }: P) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" {...base}>
      <circle cx="12" cy="8.4" r="1.8" />
      <path d="M12 6.6c.3-1.9 1.4-3 3-3 1.4 0 2.3 1 2.3 2.4 0 1.7-1.3 3-3.3 3.3" />
      <path d="M13.8 8.9c1.7 1 2.6 2.3 2.3 3.8-.3 1.3-1.4 2-2.7 1.8-1.7-.3-2.8-1.9-2.6-3.9" />
      <path d="M10.4 9.1c-1.7.9-3 1.3-4 .6-1-.7-1.1-2-.4-3.1 1-1.5 2.8-2 4.4-1.1" />
      <path d="M12 12.3v8.4" />
      <path d="M12 16.4c1.4-1.3 2.8-1.8 4.2-1.6.2 1.6-.7 3-2.7 3.7" />
    </svg>
  );
}

/** film strip for memory rewind */
export function IconFilm({ className }: P) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" {...base}>
      <path d="M3.4 5.4h17.2v13.2H3.4z" />
      <path d="M3.4 8.4h17.2M3.4 15.6h17.2" />
      <path d="M6.6 5.4v3M10.4 5.4v3M14.2 5.4v3M18 5.4v3" />
      <path d="M6.6 15.6v3M10.4 15.6v3M14.2 15.6v3M18 15.6v3" />
    </svg>
  );
}
