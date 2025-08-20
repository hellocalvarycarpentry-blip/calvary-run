-- Enable extensions as needed (pgcrypto/uuid-ossp already available in Supabase templates)

create table if not exists public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  role text not null default 'participant',
  created_at timestamptz not null default now()
);

create table if not exists public.events (
  id bigserial primary key,
  event_date date not null,
  start_time time not null default '17:00',
  end_time time not null default '23:59',
  title text default 'Calvary Run',
  notes text,
  unique(event_date)
);

create table if not exists public.attendance (
  id bigserial primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  event_id bigint not null references public.events(id) on delete cascade,
  punched_at timestamptz not null default now(),
  method text default 'self',
  unique(user_id, event_id)
);

create table if not exists public.stamp_counters (
  user_id uuid primary key references auth.users(id) on delete cascade,
  stamps integer not null default 0,
  updated_at timestamptz not null default now()
);

create table if not exists public.redemptions (
  id bigserial primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  requested_at timestamptz not null default now(),
  status text not null default 'pending',
  approved_by uuid references auth.users(id),
  approved_at timestamptz,
  notes text
);

create table if not exists public.notifications (
  id bigserial primary key,
  kind text not null,
  payload jsonb not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

-- RLS
alter table profiles enable row level security;
alter table attendance enable row level security;
alter table stamp_counters enable row level security;
alter table redemptions enable row level security;

-- Policies
drop policy if exists self_read_profiles on profiles;
create policy self_read_profiles on profiles
for select using (auth.uid() = user_id or exists (select 1 from profiles p where p.user_id = auth.uid() and p.role = 'admin'));

drop policy if exists self_update_profiles on profiles;
create policy self_update_profiles on profiles
for update using (auth.uid() = user_id);

drop policy if exists insert_own_attendance on attendance;
create policy insert_own_attendance on attendance
for insert with check (auth.uid() = user_id);

drop policy if exists read_own_attendance on attendance;
create policy read_own_attendance on attendance
for select using (auth.uid() = user_id or exists (select 1 from profiles p where p.user_id = auth.uid() and p.role = 'admin'));

drop policy if exists read_own_counter on stamp_counters;
create policy read_own_counter on stamp_counters
for select using (auth.uid() = user_id or exists (select 1 from profiles p where p.user_id = auth.uid() and p.role = 'admin'));

drop policy if exists insert_own_redemption on redemptions;
create policy insert_own_redemption on redemptions
for insert with check (auth.uid() = user_id);

drop policy if exists read_own_redemption on redemptions;
create policy read_own_redemption on redemptions
for select using (auth.uid() = user_id or exists (select 1 from profiles p where p.user_id = auth.uid() and p.role = 'admin'));

drop policy if exists admin_update_redemption on redemptions;
create policy admin_update_redemption on redemptions
for update using (exists (select 1 from profiles p where p.user_id = auth.uid() and p.role = 'admin'));

-- Trigger: maintain stamp counters
create or replace function public.sync_stamp_counter()
returns trigger language plpgsql as $$
begin
  if (tg_op = 'INSERT') then
    insert into stamp_counters (user_id, stamps)
    values (new.user_id, 1)
    on conflict (user_id) do update set
      stamps = least(5, stamp_counters.stamps + 1),
      updated_at = now();
    return new;
  elsif (tg_op = 'DELETE') then
    update stamp_counters set stamps = greatest(0, stamps - 1), updated_at = now()
    where user_id = old.user_id;
    return old;
  end if;
  return null;
end;$$;

drop trigger if exists attendance_counter_trg on attendance;
create trigger attendance_counter_trg
after insert or delete on attendance
for each row execute function public.sync_stamp_counter();

-- Trigger: auto redeem when 5
create or replace function public.auto_redeem_when_five()
returns trigger language plpgsql as $$
declare current_stamps int;
begin
  select stamps into current_stamps from stamp_counters where user_id = new.user_id;
  if current_stamps >= 5 then
    insert into redemptions(user_id, status) values (new.user_id, 'pending');
    update stamp_counters set stamps = 0, updated_at = now() where user_id = new.user_id;
    insert into notifications(kind, payload)
      values ('redemption_request', jsonb_build_object('user_id', new.user_id, 'attendance_id', new.id));
  end if;
  return new;
end;$$;

drop trigger if exists auto_redeem_trg on attendance;
create trigger auto_redeem_trg
after insert on attendance
for each row execute function public.auto_redeem_when_five();

-- Seed upcoming Fridays (next 52 weeks)
with RECURSIVE fridays as (
  select (date_trunc('week', current_date) + interval '5 days')::date as d
  union all
  select (d + interval '7 days')::date from fridays where d < current_date + interval '365 days'
)
insert into events (event_date)
select d from fridays
on conflict do nothing;

-- Helpful indexes
create index if not exists idx_attendance_user on attendance (user_id);
create index if not exists idx_attendance_event on attendance (event_id);
create index if not exists idx_redemptions_status on redemptions (status, requested_at desc);
create index if not exists idx_notifications_read on notifications (is_read, created_at desc);
