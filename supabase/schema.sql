-- AVIATOR CASH: safe to run for a new or existing installation. Does not delete users or money.
begin;
create extension if not exists pgcrypto;

do $$ begin create type public.app_role as enum ('admin', 'user'); exception when duplicate_object then null; end $$;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  phone text not null unique,
  balance numeric(14,2) not null default 0 check (balance >= 0),
  activation_status text not null default 'active' check (activation_status in ('active', 'suspended')),
  verified_at timestamptz,
  created_at timestamptz not null default now()
);
grant select on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;

create table if not exists public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('deposit', 'verification')),
  amount numeric(14,2) not null check (amount > 0),
  phone text not null,
  reference text not null unique,
  status text not null default 'pending',
  provider_reference text,
  payload jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select on public.payments to authenticated;
grant all on public.payments to service_role;
alter table public.payments enable row level security;
create index if not exists payments_user_id_idx on public.payments (user_id);
create index if not exists payments_status_idx on public.payments (status);

create table if not exists public.withdrawals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  amount numeric(14,2) not null check (amount >= 300000),
  phone text not null,
  status text not null default 'submitted' check (status in ('submitted', 'paid', 'rejected')),
  created_at timestamptz not null default now(),
  paid_at timestamptz
);
grant select on public.withdrawals to authenticated;
grant all on public.withdrawals to service_role;
alter table public.withdrawals enable row level security;
create index if not exists withdrawals_user_id_idx on public.withdrawals (user_id);
create index if not exists withdrawals_status_idx on public.withdrawals (status);

create table if not exists public.app_settings (
  key text primary key,
  value numeric(14,2) not null,
  updated_at timestamptz not null default now()
);
grant select on public.app_settings to anon, authenticated;
grant all on public.app_settings to service_role;
alter table public.app_settings enable row level security;
insert into public.app_settings (key, value) values ('verification_fee', 0) on conflict (key) do nothing;

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.user_roles
    where user_id = _user_id and role = _role
  );
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

drop policy if exists "Users read own profile" on public.profiles;
create policy "Users read own profile" on public.profiles
  for select to authenticated using (auth.uid() = id);
drop policy if exists "Admins read all profiles" on public.profiles;
create policy "Admins read all profiles" on public.profiles
  for select to authenticated using (public.has_role(auth.uid(), 'admin'));
drop policy if exists "Users read own roles" on public.user_roles;
create policy "Users read own roles" on public.user_roles
  for select to authenticated using (auth.uid() = user_id);
drop policy if exists "Admins read all roles" on public.user_roles;
create policy "Admins read all roles" on public.user_roles
  for select to authenticated using (public.has_role(auth.uid(), 'admin'));
drop policy if exists "Users read own payments" on public.payments;
create policy "Users read own payments" on public.payments
  for select to authenticated using (auth.uid() = user_id);
drop policy if exists "Admins read all payments" on public.payments;
create policy "Admins read all payments" on public.payments
  for select to authenticated using (public.has_role(auth.uid(), 'admin'));
drop policy if exists "Users read own withdrawals" on public.withdrawals;
create policy "Users read own withdrawals" on public.withdrawals
  for select to authenticated using (auth.uid() = user_id);
drop policy if exists "Admins read all withdrawals" on public.withdrawals;
create policy "Admins read all withdrawals" on public.withdrawals
  for select to authenticated using (public.has_role(auth.uid(), 'admin'));
drop policy if exists "Verification fee is readable" on public.app_settings;
create policy "Verification fee is readable" on public.app_settings
  for select to anon, authenticated using (true);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, phone)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data ->> 'full_name', ''), 'Mtumiaji'),
    coalesce(nullif(new.raw_user_meta_data ->> 'phone', ''), new.phone)
  )
  on conflict (id) do nothing;
  return new;
end;
$$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.request_withdrawal(_amount numeric, _phone text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  _profile public.profiles%rowtype;
  _withdrawal_id uuid;
begin
  if auth.uid() is null then raise exception 'Tafadhali ingia kwenye akaunti yako.'; end if;
  select * into _profile from public.profiles where id = auth.uid() for update;
  if not found then raise exception 'Profile haikupatikana.'; end if;
  if _profile.activation_status <> 'active' then raise exception 'Akaunti yako haijaanishwa.'; end if;
  if _profile.balance < 300000 then raise exception 'Salio lazima lifikishe angalau TZS 300,000 kabla ya withdrawal.'; end if;
  if _amount < 300000 then raise exception 'Kiasi cha withdrawal lazima kiwe angalau TZS 300,000.'; end if;
  if _amount > _profile.balance then raise exception 'Kiasi kimezidi salio lako.'; end if;
  if _profile.verified_at is null then raise exception 'Lipa verification fee kwanza ili kuwasilisha withdrawal.'; end if;
  insert into public.withdrawals (user_id, amount, phone)
  values (auth.uid(), _amount, _phone)
  returning id into _withdrawal_id;
  update public.profiles set balance = balance - _amount where id = auth.uid();
  return _withdrawal_id;
end;
$$;
revoke all on function public.request_withdrawal(numeric, text) from public, anon;
grant execute on function public.request_withdrawal(numeric, text) to authenticated;

create or replace function public.process_splashpay_payment(
  _reference text,
  _status text,
  _provider_reference text,
  _payload jsonb
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  _payment public.payments%rowtype;
begin
  if _status not in ('pending', 'processing', 'success', 'failed', 'cancelled') then raise exception 'Invalid payment status'; end if;
  select * into _payment from public.payments where reference = _reference for update;
  if not found then raise exception 'Payment reference not found'; end if;
  if _payment.status = 'success' then return; end if;
  update public.payments
    set status = _status,
        provider_reference = coalesce(_provider_reference, provider_reference),
        payload = _payload,
        updated_at = now()
    where id = _payment.id;
  if _status = 'success' then
    if _payment.kind = 'deposit' then
      update public.profiles set balance = balance + _payment.amount where id = _payment.user_id;
    elsif _payment.kind = 'verification' then
      update public.profiles set verified_at = coalesce(verified_at, now()) where id = _payment.user_id;
    end if;
  end if;
end;
$$;
revoke all on function public.process_splashpay_payment(text, text, text, jsonb) from public, anon, authenticated;
grant execute on function public.process_splashpay_payment(text, text, text, jsonb) to service_role;

-- Public display settings only. No secrets or user data are stored here.
create table if not exists public.site_settings (
  id integer primary key default 1 check (id = 1),
  whatsapp_channel text not null default '',
  flight_sound_enabled boolean not null default true,
  crash_sound_enabled boolean not null default true,
  flight_sound_url text not null default '',
  crash_sound_url text not null default '',
  updated_at timestamptz not null default now()
);
grant select on public.site_settings to anon, authenticated;
grant all on public.site_settings to service_role;
alter table public.site_settings enable row level security;
drop policy if exists "Public display settings" on public.site_settings;
create policy "Public display settings" on public.site_settings for select to anon, authenticated using (true);
insert into public.site_settings (id) values (1) on conflict (id) do nothing;

alter table public.payments add column if not exists confirmed_by uuid references public.profiles(id);
alter table public.payments add column if not exists confirmed_at timestamptz;
alter table public.payments add column if not exists confirmation_reason text;
create index if not exists payments_confirmed_by_idx on public.payments (confirmed_by);

-- Called with the ADMIN'S user session, not an unverified user ID or the service key.
create or replace function public.admin_confirm_payment(_payment_id uuid, _reason text)
returns void language plpgsql security definer set search_path = public as $$
declare _payment public.payments%rowtype;
begin
  if auth.uid() is null or not public.has_role(auth.uid(), 'admin') then
    raise exception 'Admin access required';
  end if;
  if _reason is null or length(trim(_reason)) < 5 or length(_reason) > 500 then
    raise exception 'Confirmation reason required';
  end if;
  select * into _payment from public.payments where id = _payment_id for update;
  if not found then raise exception 'Payment not found'; end if;
  if _payment.status = 'success' then return; end if;
  if _payment.status not in ('pending', 'processing', 'cancelled') then raise exception 'Only pending, processing or cancelled payments can be confirmed'; end if;
  perform public.process_splashpay_payment(_payment.reference, 'success', _payment.provider_reference,
    jsonb_build_object('source', 'admin_confirmation', 'previous_status', _payment.status, 'previous_provider_payload', _payment.payload));
  update public.payments set confirmed_by = auth.uid(), confirmed_at = now(), confirmation_reason = trim(_reason)
    where id = _payment_id;
end;
$$;
revoke all on function public.admin_confirm_payment(uuid, text) from public, anon;
grant execute on function public.admin_confirm_payment(uuid, text) to authenticated;
commit;
