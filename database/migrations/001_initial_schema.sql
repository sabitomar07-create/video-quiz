-- Video Quiz account, quiz history, usage and manual-transfer billing.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  display_name text,
  plan text not null default 'free' check (plan in ('free','pro','premium')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.quizzes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  source_type text not null check (source_type in ('youtube','upload')),
  source_title text not null,
  question_count integer not null check (question_count between 1 and 25),
  score numeric(5,2) check (score between 0 and 100),
  quiz_data jsonb not null,
  created_at timestamptz not null default now()
);

create table if not exists public.usage_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  event_type text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.payment_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  plan text not null check (plan in ('pro','premium')),
  payment_method text not null check (payment_method in ('vodafone_cash','instapay')),
  reference text not null,
  amount_egp numeric(10,2) not null check (amount_egp > 0),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  reviewed_by uuid references auth.users(id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  plan text not null check (plan in ('pro','premium')),
  status text not null check (status in ('active','cancelled','expired')),
  provider text not null,
  payment_request_id uuid references public.payment_requests(id),
  created_at timestamptz not null default now()
);

create index if not exists quizzes_user_created_idx on public.quizzes(user_id,created_at desc);
create index if not exists usage_user_created_idx on public.usage_events(user_id,created_at desc);
create index if not exists payments_user_created_idx on public.payment_requests(user_id,created_at desc);

alter table public.profiles enable row level security;
alter table public.quizzes enable row level security;
alter table public.usage_events enable row level security;
alter table public.payment_requests enable row level security;
alter table public.subscriptions enable row level security;

drop policy if exists "profile owner reads profile" on public.profiles;
create policy "profile owner reads profile" on public.profiles for select using (auth.uid() = id);
drop policy if exists "profile owner updates own display name" on public.profiles;
create policy "profile owner updates own display name" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);
drop policy if exists "quiz owner reads own quizzes" on public.quizzes;
create policy "quiz owner reads own quizzes" on public.quizzes for select using (auth.uid() = user_id);
drop policy if exists "usage owner reads own usage" on public.usage_events;
create policy "usage owner reads own usage" on public.usage_events for select using (auth.uid() = user_id);
drop policy if exists "payment owner reads own requests" on public.payment_requests;
create policy "payment owner reads own requests" on public.payment_requests for select using (auth.uid() = user_id);
drop policy if exists "subscription owner reads own subscriptions" on public.subscriptions;
create policy "subscription owner reads own subscriptions" on public.subscriptions for select using (auth.uid() = user_id);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  insert into public.profiles(id,email,display_name)
  values(new.id,new.email,coalesce(new.raw_user_meta_data->>'full_name',new.raw_user_meta_data->>'name'))
  on conflict(id) do update set email=excluded.email;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_video_quiz on auth.users;
create trigger on_auth_user_created_video_quiz after insert on auth.users
for each row execute procedure public.handle_new_user();
