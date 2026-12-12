-- Run once in Supabase: SQL Editor > New query > paste > Run.
-- Adds: individual customers, products, and line items (quantity x rate) on orders.

-- 1. Customer type (retailer or individual)
alter table public.retailers
  add column if not exists customer_type text not null default 'retailer'
  check (customer_type in ('retailer', 'individual'));

-- 2. Products (cement brands, TMT rebars, ...)
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null,
  unit text not null default 'bag' check (unit in ('bag', 'kg', 'tonne', 'piece')),
  default_rate_paise bigint not null default 0 check (default_rate_paise >= 0),
  sort int not null default 0,
  created_at timestamptz not null default now()
);

-- 3. Line items of an order. Name and unit are copied in, so old orders stay correct if a product is edited or deleted.
create table if not exists public.entry_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  entry_id uuid not null references public.entries on delete cascade,
  product_id uuid references public.products on delete set null,
  product_name text not null,
  unit text not null,
  quantity numeric(12,3) not null check (quantity > 0),
  rate_paise bigint not null check (rate_paise >= 0),
  amount_paise bigint not null check (amount_paise >= 0),
  created_at timestamptz not null default now()
);
create index if not exists entry_items_entry on public.entry_items (entry_id);

alter table public.products enable row level security;
alter table public.entry_items enable row level security;

drop policy if exists "own products" on public.products;
drop policy if exists "own entry items" on public.entry_items;
create policy "own products" on public.products for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own entry items" on public.entry_items for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

grant select, insert, update, delete on public.products to authenticated;
grant select, insert, update, delete on public.entry_items to authenticated;

-- 4. Saves an order and its items in one step (all or nothing).
--    The server works out each line (quantity x rate) and the order total itself.
create or replace function public.save_order(p_entry jsonb, p_items jsonb)
returns uuid
language plpgsql
security invoker
as $$
declare
  v_id uuid := coalesce(nullif(p_entry->>'id', '')::uuid, gen_random_uuid());
  v_total bigint;
begin
  select coalesce(sum(round((i->>'quantity')::numeric * (i->>'rate_paise')::numeric)::bigint), 0)
    into v_total
  from jsonb_array_elements(coalesce(p_items, '[]'::jsonb)) as i;

  if v_total = 0 then
    v_total := (p_entry->>'amount_paise')::bigint;
  end if;

  insert into public.entries (id, retailer_id, kind, status, entry_date, amount_paise, note)
  values (v_id, (p_entry->>'retailer_id')::uuid, 'order', coalesce(p_entry->>'status', 'delivered'),
          (p_entry->>'entry_date')::date, v_total, nullif(p_entry->>'note', ''))
  on conflict (id) do update set
    retailer_id = excluded.retailer_id,
    status = excluded.status,
    entry_date = excluded.entry_date,
    amount_paise = excluded.amount_paise,
    note = excluded.note;

  delete from public.entry_items where entry_id = v_id;

  insert into public.entry_items (entry_id, product_id, product_name, unit, quantity, rate_paise, amount_paise)
  select v_id, nullif(i->>'product_id', '')::uuid, i->>'product_name', i->>'unit',
         (i->>'quantity')::numeric, (i->>'rate_paise')::bigint,
         round((i->>'quantity')::numeric * (i->>'rate_paise')::numeric)::bigint
  from jsonb_array_elements(coalesce(p_items, '[]'::jsonb)) as i;

  return v_id;
end;
$$;

grant execute on function public.save_order(jsonb, jsonb) to authenticated;
