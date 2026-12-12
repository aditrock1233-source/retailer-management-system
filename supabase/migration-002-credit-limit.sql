-- Run once in Supabase SQL Editor (adds the optional credit limit per retailer).
alter table retailers add column if not exists credit_limit_paise bigint not null default 0;
