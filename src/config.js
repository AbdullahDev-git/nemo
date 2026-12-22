/* ------------------------------------------------------------------
   Nemo's 22 — one place for the timed / unlockable bits.

   UNLOCK_AT          the exact moment the Memory Rewind video unlocks.
                      Written as 22 Dec 2026, 9:00 PM Pakistan time
                      (+05:00). Change the string to move the moment.

   MEMORY_VIDEO_SRC   where the memory video lives. Drop the file at
                      public/memory.mp4 (or change this path to match
                      whatever you upload). If the file is missing the
                      page shows a friendly "on its way" note instead
                      of a broken player.

   memoryWatched      localStorage flag ("memoryWatched") that opens
                      the final page. Wraps localStorage in try/catch
                      and falls back to a plain in-memory variable
                      when storage is blocked.
------------------------------------------------------------------ */

export const UNLOCK_AT = "2026-12-22T21:00:00+05:00";
export const MEMORY_VIDEO_SRC = "memory.mp4";

const KEY = "memoryWatched";

/* in-memory fallback when localStorage is unavailable */
let memoryFallback = false;
const listeners = new Set();

/** is the final page unlocked? */
export function memoryWatched() {
  try {
    return window.localStorage.getItem(KEY) === "true";
  } catch (e) {
    return memoryFallback;
  }
}

/** set / clear the flag and nudge every subscriber */
export function setMemoryWatched(v) {
  memoryFallback = v === true;
  try {
    window.localStorage.setItem(KEY, v ? "true" : "false");
  } catch (e) {
    /* storage blocked — the in-memory flag carries the session */
  }
  listeners.forEach(function (fn) {
    fn();
  });
}

/** subscribe to flag changes; returns the unsubscribe function */
export function onMemoryWatched(fn) {
  listeners.add(fn);
  return function () {
    listeners.delete(fn);
  };
}
