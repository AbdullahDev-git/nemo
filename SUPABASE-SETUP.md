# Shared notes — Supabase setup (about 5 minutes)

The "Add a note" notepad on the Chart Paper gift works out of the box,
but only on the device that wrote the note. To see the notes the other
person leaves — live, as they type them — connect a free Supabase
project. No new npm packages are needed; the app talks to Supabase with
plain `fetch` and a WebSocket.

Until this is set up, the badge in the notepad reads **"local only"**.
After setup it reads **"live"**.

## 1. Create the project

1. Go to <https://supabase.com> and create a free account.
2. **New project** → give it any name (e.g. `nemos-22`) and a database
   password (you won't need it for this).
3. Wait for the project to finish provisioning.

## 2. Create the notes table

In the Supabase dashboard open **SQL Editor** → **New query**, paste the
whole block below, and press **Run**:

```sql
create table if not exists public.notes (
  id         uuid primary key default gen_random_uuid(),
  text       text not null,
  created_at timestamptz not null default now()
);

alter table public.notes enable row level security;

create policy "anyone can read notes"
  on public.notes for select
  to anon, authenticated
  using (true);

create policy "anyone can add notes"
  on public.notes for insert
  to anon, authenticated
  with check (true);

-- make the table visible to the realtime server (idempotent)
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'notes'
  ) then
    alter publication supabase_realtime add table public.notes;
  end if;
end $$;
```

## 3. Copy the keys

1. **Project Settings** → **API** (Data API).
2. Copy the **Project URL** (looks like
   `https://abcdefgh.supabase.co`).
3. Copy the **anon public** key (a long `eyJ…` string).

## 4. Put them in a `.env` file

In the project root (next to `package.json`) create a file named `.env`:

```
VITE_SUPABASE_URL=https://abcdefgh.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOi…
```

`.env` is ignored by git, so the keys stay on your machine.

## 5. Restart and check

Restart the dev server (`npm run dev`). Open the Chart Paper gift, write
a note, and the badge next to "Add a note" should turn green and say
**live**. Open the site in the other person's browser — their notes
appear on both boards instantly.

## Troubleshooting

| Badge            | Meaning                                                    |
| ---------------- | ---------------------------------------------------------- |
| `local only`     | Keys missing, or the table/realtime step above wasn't run. |
| `connecting…`    | Keys found, still negotiating the live stream.             |
| `live`           | Everything working — notes sync both ways.                 |

- **Notes save but don't sync** → re-run step 2, especially the
  `alter publication` block at the end.
- **CORS / 401 errors** → check the URL has no trailing slash and the
  key is the *anon public* key, not the service_role key.
- Clearing site data resets the local notes; anything already posted to
  Supabase stays and will be pulled back in on the next load.
