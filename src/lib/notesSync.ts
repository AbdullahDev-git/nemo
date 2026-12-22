/* ---------------------------------------------------------------
   Shared notes over Supabase — plain fetch + a raw WebSocket.
   No SDK, no new dependency: the REST API does the initial pull and
   the POST, and the realtime channel (postgres_changes INSERT) does
   the live delivery so both people see each other's notes pin onto
   the board as they are written.

   Everything degrades gracefully: without VITE_SUPABASE_URL /
   VITE_SUPABASE_ANON_KEY the module reports liveEnabled = false and
   the notepad simply stays in local-only mode (notes persist in
   localStorage and never leave this browser).
   --------------------------------------------------------------- */

export type RemoteNote = { id: string; text: string; created_at?: string };

/** "off" = no keys, "connecting" = negotiating, "live" = stream up,
 *  "local" = keys present but the live stream failed (REST still works). */
export type LiveStatus = "off" | "connecting" | "live" | "local";

const BASE = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.replace(/\/+$/, "") ?? "";
const KEY = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) ?? "";

/** true only when both env vars are present. */
export const liveEnabled = Boolean(BASE && KEY);

const TABLE = "notes";
const LIMIT = 200;
const TOPIC = "realtime:notes";

function headers(extra?: Record<string, string>): Record<string, string> {
  return {
    apikey: KEY,
    Authorization: `Bearer ${KEY}`,
    "Content-Type": "application/json",
    ...extra,
  };
}

/** Defensive row normaliser — keeps only usable {id, text} pairs. */
function norm(row: unknown): RemoteNote | null {
  if (!row || typeof row !== "object") return null;
  const o = row as Record<string, unknown>;
  const text = typeof o.text === "string" ? o.text.trim() : "";
  if (!text) return null;
  return {
    id: String(o.id ?? ""),
    text,
    created_at: typeof o.created_at === "string" ? o.created_at : undefined,
  };
}

/** Initial pull of every note currently on the board. */
export async function fetchNotes(): Promise<RemoteNote[]> {
  if (!liveEnabled) return [];
  const res = await fetch(
    `${BASE}/rest/v1/${TABLE}?select=id,text,created_at&order=created_at.asc&limit=${LIMIT}`,
    { headers: headers() }
  );
  if (!res.ok) throw new Error(`notes fetch ${res.status}`);
  const rows: unknown = await res.json();
  if (!Array.isArray(rows)) return [];
  return rows.map(norm).filter((n): n is RemoteNote => n !== null);
}

/** Save one note; returns the stored row (or null when unavailable). */
export async function postNote(text: string): Promise<RemoteNote | null> {
  if (!liveEnabled) return null;
  try {
    const res = await fetch(`${BASE}/rest/v1/${TABLE}`, {
      method: "POST",
      headers: headers({ Prefer: "return=representation" }),
      body: JSON.stringify({ text }),
    });
    if (!res.ok) return null;
    const data: unknown = await res.json();
    const row = Array.isArray(data) ? data[0] : data;
    return norm(row);
  } catch {
    return null;
  }
}

/* ------------------------------------------------------------
   Realtime subscription (Phoenix wire protocol, vsn 1.0.0).
   Message shapes vary between gateway versions, so every frame is
   unpacked defensively:
     frame            : [join_ref, ref, topic, event, payload]
     batch            : [frame, frame, …]
     record extraction: payload.record ?? payload.data ??
                        payload.records[0] ?? payload
   ------------------------------------------------------------ */
export function subscribe(
  onInsert: (n: RemoteNote) => void,
  onStatus: (s: LiveStatus) => void
): () => void {
  if (!liveEnabled) {
    onStatus("off");
    return () => {};
  }
  if (typeof WebSocket === "undefined") {
    onStatus("local");
    return () => {};
  }

  onStatus("connecting");

  let gone = false;
  let ws: WebSocket | null = null;
  let tries = 0;
  let ref = 0;
  let hbTimer = 0;
  let retryTimer = 0;

  const url = `${BASE.replace(/^http/, "ws")}/realtime/v1/websocket?apikey=${encodeURIComponent(
    KEY
  )}&vsn=1.0.0`;

  const raw = (topic: string, event: string, payload: unknown, joinRef: string | null) => {
    if (!ws || ws.readyState !== 1) return;
    ref += 1;
    try {
      ws.send(JSON.stringify([joinRef, String(ref), topic, event, payload]));
    } catch {
      /* the close handler will retry */
    }
  };

  const push = (p: unknown) => {
    let cur: unknown = p;
    // drill through {record|data|records|payload: …} wrappers (max 3 levels)
    for (let i = 0; i < 3; i++) {
      if (!cur || typeof cur !== "object") return;
      const n = norm(cur);
      if (n) {
        onInsert(n);
        return;
      }
      const o = cur as Record<string, unknown>;
      let nxt: unknown =
        o.record ?? o.data ?? (Array.isArray(o.records) ? o.records[0] : null) ?? o.payload;
      if (Array.isArray(nxt)) nxt = nxt[0];
      if (!nxt || nxt === cur) return;
      cur = nxt;
    }
  };

  const treat = (topic: string, event: string, payload: unknown) => {
    const p = (payload ?? {}) as Record<string, unknown>;

    if (event === "phx_reply") {
      if (p.status === "ok") {
        const resp = (p.response ?? {}) as Record<string, unknown>;
        const subs = resp.postgres_changes;
        const broken =
          Array.isArray(subs) && subs.some((s) => s && typeof s === "object" && "error" in s);
        // join accepted but the table isn't in the realtime publication
        onStatus(broken ? "local" : "live");
      } else {
        onStatus("local"); // rejected (RLS / auth) — REST may still work
      }
      return;
    }
    if (event === "phx_error" || event === "phx_close") {
      drop();
      return;
    }
    const carriesNote =
      "text" in p || "record" in p || "data" in p || "records" in p;
    if (
      event === "INSERT" ||
      event === "postgres_changes" ||
      topic.includes("postgres") ||
      carriesNote
    ) {
      push(p);
    }
  };

  const handleFrame = (frame: unknown) => {
    if (!Array.isArray(frame) || frame.length < 4) {
      if (frame && typeof frame === "object") {
        const o = frame as Record<string, unknown>;
        treat(String(o.topic ?? TOPIC), String(o.event ?? ""), o.payload ?? o);
      }
      return;
    }
    treat(String(frame[2] ?? TOPIC), String(frame[3] ?? ""), frame[4]);
  };

  const detach = (sock: WebSocket | null) => {
    if (!sock) return;
    sock.onopen = null;
    sock.onmessage = null;
    sock.onclose = null;
    sock.onerror = null;
    try {
      sock.close();
    } catch {
      /* already closing */
    }
  };

  function drop() {
    if (gone) return;
    detach(ws);
    ws = null;
    if (hbTimer) {
      clearInterval(hbTimer);
      hbTimer = 0;
    }
    if (tries >= 5) onStatus("local");
    else onStatus("connecting");
    tries += 1;
    const wait = Math.min(30000, 1000 * 2 ** Math.min(tries, 5));
    retryTimer = window.setTimeout(connect, wait);
  }

  function connect() {
    if (gone) return;
    let sock: WebSocket;
    try {
      sock = new WebSocket(url);
    } catch {
      drop();
      return;
    }
    ws = sock;

    sock.onopen = () => {
      if (gone || ws !== sock) return;
      tries = 0;
      raw(
        TOPIC,
        "phx_join",
        {
          config: { postgres_changes: [{ event: "INSERT", schema: "public", table: TABLE }] },
          access_token: KEY,
        },
        "1"
      );
      if (!hbTimer) {
        hbTimer = window.setInterval(() => raw("phoenix", "heartbeat", {}, null), 25000);
      }
      onStatus("connecting");
    };

    sock.onmessage = (ev) => {
      if (gone) return;
      let data: unknown;
      try {
        data = JSON.parse(String(ev.data));
      } catch {
        return; // plain-text frames (e.g. "ok" pongs) are ignored
      }
      if (Array.isArray(data) && data.length > 0 && Array.isArray(data[0])) {
        data.forEach(handleFrame); // batched frames
      } else {
        handleFrame(data);
      }
    };

    sock.onclose = () => drop();
    sock.onerror = () => {
      /* onclose follows and handles the retry */
    };
  }

  connect();

  return () => {
    gone = true;
    if (retryTimer) clearTimeout(retryTimer);
    if (hbTimer) clearInterval(hbTimer);
    detach(ws);
    ws = null;
  };
}
