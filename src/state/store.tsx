import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  ReactNode,
} from "react";
import {
  fetchNotes,
  liveEnabled,
  postNote,
  subscribe,
  type LiveStatus,
  type RemoteNote,
} from "../lib/notesSync";

type BoardNote = { id: number | string; text: string };

type Store = {
  authed: boolean;
  login: (u: string, p: string) => boolean;
  logout: () => void;

  boardNotes: BoardNote[];
  addBoardNote: (t: string) => void;
  notesLive: LiveStatus;

  readChits: number[];
  readChit: (n: number) => void;
  resetChits: () => void;

  openedFlowers: number[];
  openFlower: (n: number) => void;

  replies: string[];
  addReply: (t: string) => void;

  openedGifts: string[];
  markGift: (id: string) => void;
};

const Ctx = createContext<Store>(null as unknown as Store);

const USER = "nemo";
const PASS = "twentytwo";

/* Own notes are kept in localStorage so a refresh never loses them.
   Remote notes live in Supabase and are merged in on load. */
const NOTES_KEY = "nemo-board-notes";

function loadNotes(): BoardNote[] {
  try {
    const raw = window.localStorage.getItem(NOTES_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (n): n is BoardNote =>
        !!n &&
        typeof n === "object" &&
        typeof (n as BoardNote).id === "number" &&
        typeof (n as BoardNote).text === "string"
    );
  } catch {
    return [];
  }
}

function saveNotes(notes: BoardNote[]) {
  try {
    window.localStorage.setItem(
      NOTES_KEY,
      JSON.stringify(notes.filter((n) => typeof n.id === "number"))
    );
  } catch {
    /* storage unavailable — in-memory only, nothing is lost this session */
  }
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [authed, setAuthed] = useState(false);
  const [boardNotes, setBoardNotes] = useState<BoardNote[]>(loadNotes);
  const [notesLive, setNotesLive] = useState<LiveStatus>(
    liveEnabled ? "connecting" : "off"
  );
  const [readChits, setReadChits] = useState<number[]>([]);
  const [openedFlowers, setOpenedFlowers] = useState<number[]>([]);
  const [replies, setReplies] = useState<string[]>([]);
  const [openedGifts, setOpenedGifts] = useState<string[]>([]);

  /* persist own notes on every change */
  useEffect(() => {
    saveNotes(boardNotes);
  }, [boardNotes]);

  /* pull existing notes + subscribe to inserts while logged in */
  useEffect(() => {
    if (!authed || !liveEnabled) return;
    let alive = true;

    const add = (n: RemoteNote) =>
      setBoardNotes((prev) =>
        prev.some(
          (p) => String(p.id) === String(n.id) || p.text.trim() === n.text.trim()
        )
          ? prev // already here (own echo / previous session)
          : [...prev, { id: n.id, text: n.text }]
      );

    fetchNotes()
      .then((rows) => {
        if (alive) rows.forEach(add);
      })
      .catch(() => {
        /* offline / table not created yet — the live socket may still work */
      });

    const stop = subscribe(add, (s) => {
      if (alive) setNotesLive(s);
    });
    return () => {
      alive = false;
      stop();
    };
  }, [authed]);

  const value = useMemo<Store>(
    () => ({
      authed,
      login: (u, p) => {
        const ok = u.trim().toLowerCase() === USER && p === PASS;
        if (ok) setAuthed(true);
        return ok;
      },
      logout: () => setAuthed(false),

      boardNotes,
      addBoardNote: (t) => {
        const text = t.trim();
        if (!text) return;
        setBoardNotes((prev) => [...prev, { id: Date.now(), text }]);
        if (liveEnabled) void postNote(text); // fire and forget; the echo is deduped
      },
      notesLive,

      readChits,
      readChit: (n) => setReadChits((prev) => (prev.includes(n) ? prev : [...prev, n])),
      resetChits: () => setReadChits([]),

      openedFlowers,
      openFlower: (n) =>
        setOpenedFlowers((prev) => (prev.includes(n) ? prev : [...prev, n])),

      replies,
      addReply: (t) => setReplies((prev) => [...prev, t]),

      openedGifts,
      markGift: (id) =>
        setOpenedGifts((prev) => (prev.includes(id) ? prev : [...prev, id])),
    }),
    [authed, boardNotes, notesLive, readChits, openedFlowers, replies, openedGifts]
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  return useContext(Ctx);
}
