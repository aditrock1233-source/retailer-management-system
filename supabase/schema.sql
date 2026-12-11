-- Run this once in Supabase: SQL Editor > New query > paste > Run.
create table retailers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null,
  contact_person text,
  phone text,
  whatsapp text,
  area text,
  address text,
  opening_paise bigint not null default 0,
  archived boolean not null default false,
  created_at timestamptz not null default now()
);

create table entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  retailer_id uuid not null references retailers on delete cascade,
  kind text not null check (kind in ('order', 'payment')),
  status text not null default 'delivered' check (status in ('pending', 'delivered', 'cancelled')),
  entry_date date not null default current_date,
  amount_paise bigint not null check (amount_paise > 0),
  note text,
  created_at timestamptz not null default now()
);

create index entries_retailer_date on entries (retailer_id, entry_date);

alter table retailers enable row level security;
alter table entries enable row level security;

create policy "own retailers" on retailers for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own entries" on entries for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.retailers to authenticated;
grant select, insert, update, delete on public.entries to authenticated;