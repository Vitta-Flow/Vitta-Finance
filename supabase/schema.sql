-- Vitta Flow — Supabase PostgreSQL Schema with Row Level Security (RLS)
-- Execute este script no SQL Editor do seu projeto Supabase.

create extension if not exists pgcrypto;

-- 1. Transactions
create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  title text not null,
  amount double precision not null check (amount >= 0),
  type text not null check (type in ('income', 'expense')),
  category text not null,
  date date not null,
  recurring boolean not null default false,
  notes text,
  created_at timestamptz not null default now()
);

create index if not exists idx_transactions_user_date
  on public.transactions (user_id, date desc, created_at desc);

-- 2. Category Budgets
create table if not exists public.budgets (
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  category text not null,
  limit_amount double precision not null check (limit_amount >= 0),
  updated_at timestamptz not null default now(),
  primary key (user_id, category)
);

-- 3. User Settings
create table if not exists public.user_settings (
  user_id uuid primary key references auth.users(id) on delete cascade default auth.uid(),
  currency text not null default 'BRL' check (currency in ('BRL', 'USD', 'EUR')),
  language text not null default 'pt' check (language in ('pt', 'en')),
  initial_balance double precision not null default 0,
  hide_balances boolean not null default false,
  monthly_goal double precision not null default 0,
  user_name text,
  updated_at timestamptz not null default now()
);

-- 4. Row Level Security
alter table public.transactions enable row level security;
alter table public.budgets enable row level security;
alter table public.user_settings enable row level security;

-- Transactions policies
drop policy if exists "Users can view own transactions" on public.transactions;
create policy "Users can view own transactions"
  on public.transactions for select
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can insert own transactions" on public.transactions;
create policy "Users can insert own transactions"
  on public.transactions for insert
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update own transactions" on public.transactions;
create policy "Users can update own transactions"
  on public.transactions for update
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete own transactions" on public.transactions;
create policy "Users can delete own transactions"
  on public.transactions for delete
  using ((select auth.uid()) = user_id);

-- Budgets policies
drop policy if exists "Users can view own budgets" on public.budgets;
create policy "Users can view own budgets"
  on public.budgets for select
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can insert own budgets" on public.budgets;
create policy "Users can insert own budgets"
  on public.budgets for insert
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update own budgets" on public.budgets;
create policy "Users can update own budgets"
  on public.budgets for update
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete own budgets" on public.budgets;
create policy "Users can delete own budgets"
  on public.budgets for delete
  using ((select auth.uid()) = user_id);

-- Settings policies
drop policy if exists "Users can view own settings" on public.user_settings;
create policy "Users can view own settings"
  on public.user_settings for select
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can insert own settings" on public.user_settings;
create policy "Users can insert own settings"
  on public.user_settings for insert
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update own settings" on public.user_settings;
create policy "Users can update own settings"
  on public.user_settings for update
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete own settings" on public.user_settings;
create policy "Users can delete own settings"
  on public.user_settings for delete
  using ((select auth.uid()) = user_id);
