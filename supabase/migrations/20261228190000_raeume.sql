-- Räume und Einstellungen. Beide Tabellen sind für Browser komplett gesperrt:
-- Row Level Security ist an, und es gibt absichtlich keine Regel, die etwas erlaubt.
-- Nur die Edge Function "spiel" darf lesen und schreiben.
create table public.raeume (
  code text primary key check (code ~ '^[A-Z]{5}$'),
  version integer not null default 1,
  sl_token_hash text not null,
  zustand jsonb not null,
  erstellt timestamptz not null default now(),
  geaendert timestamptz not null default now()
);
-- name = 'inhalt': Geschichte mit Geheimnissen. name = 'kennwort': Salz und Hash.
create table public.einstellungen (
  name text primary key,
  wert jsonb not null
);
alter table public.raeume enable row level security;
alter table public.einstellungen enable row level security;
revoke all on public.raeume, public.einstellungen from anon, authenticated;
grant select, insert, update on public.raeume to service_role;
grant select on public.einstellungen to service_role;
