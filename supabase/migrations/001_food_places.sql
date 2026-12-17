-- Holiday Helpline: food directory + community submissions.
-- Run in the Supabase dashboard: SQL Editor > New query > paste > Run.
-- Stores places (pantries, kitchens, markets), never information about people.

-- ---------- Published directory ----------
create table if not exists public.food_places (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (char_length(name) between 1 and 200),
  category    text not null check (category in ('food_pantry','soup_kitchen','farmers_market','snap_center')),
  address     text not null check (char_length(address) between 1 and 300),
  borough     text not null check (borough in ('Bronx','Brooklyn','Manhattan','Queens','Staten Island')),
  zip         text not null check (zip ~ '^\d{5}$'),
  hours_text  text check (char_length(hours_text) <= 500),   -- shown as written, e.g. "Saturday 8 a.m. - 4 p.m."
  hours       jsonb,                                         -- optional, for "open now": {"sat":[["08:00","16:00"]]}
  phone       text check (char_length(phone) <= 30),
  website     text check (website is null or website ~ '^https://'),
  notes       text check (char_length(notes) <= 500),
  source      text not null default 'community' check (source in ('nyc_open_data','community','staff')),
  verified_at timestamptz,
  created_at  timestamptz not null default now()
);
create index if not exists food_places_borough_idx on public.food_places (borough);
create index if not exists food_places_zip_idx on public.food_places (zip);

-- ---------- Community submissions (held for review) ----------
create table if not exists public.food_place_submissions (
  id               uuid primary key default gen_random_uuid(),
  name             text not null check (char_length(name) between 1 and 200),
  category         text not null check (category in ('food_pantry','soup_kitchen','farmers_market','snap_center')),
  address          text not null check (char_length(address) between 1 and 300),
  borough          text not null check (borough in ('Bronx','Brooklyn','Manhattan','Queens','Staten Island')),
  zip              text not null check (zip ~ '^\d{5}$'),
  hours_text       text check (char_length(hours_text) <= 500),
  phone            text check (char_length(phone) <= 30),
  website          text check (website is null or website ~ '^https://'),
  notes            text check (char_length(notes) <= 500),
  confirmed_public boolean not null check (confirmed_public), -- "this is a public site, not a private home"
  status           text not null default 'pending' check (status = 'pending'),
  created_at       timestamptz not null default now()
);

-- ---------- Row Level Security ----------
alter table public.food_places            enable row level security;
alter table public.food_place_submissions enable row level security;

revoke all on public.food_places            from anon, authenticated;
revoke all on public.food_place_submissions from anon, authenticated;

-- Anyone can read the directory. Nobody can change it from the browser.
grant select on public.food_places to anon, authenticated;
create policy "directory is public"
  on public.food_places for select to anon, authenticated using (true);

-- Anyone can submit a place. Nobody can read, edit or delete submissions from the browser.
grant insert on public.food_place_submissions to anon, authenticated;
create policy "anyone can submit"
  on public.food_place_submissions for insert to anon, authenticated
  with check (status = 'pending' and confirmed_public);

-- Reviewing: in the dashboard (Table Editor, which bypasses RLS), copy an approved row from
-- food_place_submissions into food_places with source = 'community' and verified_at = now(),
-- then delete the submission.
