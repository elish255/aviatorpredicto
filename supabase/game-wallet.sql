-- Run after schema.sql in the same Supabase database. No browser balance import.
-- Amounts are TZS with two decimals; every wallet change is atomic with its bet.
begin;
create table if not exists public.aviator_config (id integer primary key check(id=1), enabled boolean not null default false);
insert into public.aviator_config(id) values(1) on conflict(id) do nothing;
alter table public.aviator_config enable row level security;
revoke all on public.aviator_config from public, anon, authenticated, service_role;
create table if not exists public.aviator_rounds (
  id bigint generated always as identity primary key,
  starts_at timestamptz not null,
  crash_at timestamptz not null,
  ends_at timestamptz not null,
  crash_multiplier numeric(6,2) not null check (crash_multiplier between 1 and 20),
  settled boolean not null default false
);
create table if not exists public.aviator_bets (
  id uuid primary key,
  user_id uuid not null references public.profiles(id),
  round_id bigint not null references public.aviator_rounds(id),
  slot integer not null check (slot in (1,2)),
  amount numeric(14,2) not null check (amount between 500 and 1000000),
  auto_cashout numeric(6,2) not null default 0 check (auto_cashout = 0 or auto_cashout between 1.10 and 19.99),
  status text not null default 'placed' check (status in ('placed','cashed_out','lost','cancelled')),
  payout numeric(14,2) not null default 0,
  cashout_multiplier numeric(6,2),
  created_at timestamptz not null default clock_timestamp(),
  settled_at timestamptz
);
create unique index if not exists aviator_one_live_slot on public.aviator_bets(user_id, round_id, slot) where status <> 'cancelled';
create index if not exists aviator_open_round_bets on public.aviator_bets(round_id) where status = 'placed';
create index if not exists aviator_user_history on public.aviator_bets(user_id, created_at desc);
create table if not exists public.aviator_ledger (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id),
  bet_id uuid not null references public.aviator_bets(id),
  kind text not null check (kind in ('stake','payout','refund')),
  delta numeric(14,2) not null,
  balance_after numeric(14,2) not null,
  created_at timestamptz not null default clock_timestamp(),
  unique(bet_id, kind)
);
alter table public.aviator_rounds enable row level security;
alter table public.aviator_bets enable row level security;
alter table public.aviator_ledger enable row level security;
create table if not exists public.aviator_next_round (
  id integer primary key check (id = 1),
  crash_multiplier numeric(6,2) not null check (crash_multiplier between 1 and 20),
  created_at timestamptz not null default clock_timestamp()
);
alter table public.aviator_next_round enable row level security;
revoke all on public.aviator_rounds, public.aviator_bets, public.aviator_ledger, public.aviator_next_round from public, anon, authenticated, service_role;
revoke all on sequence public.aviator_rounds_id_seq, public.aviator_ledger_id_seq from public, anon, authenticated, service_role;

create or replace function public._aviator_finish(_id uuid, _status text, _multiplier numeric, _payout numeric)
returns void language plpgsql security definer set search_path = '' as $$
declare b public.aviator_bets%rowtype; new_balance numeric;
begin
  select * into b from public.aviator_bets where id = _id for update;
  if not found or b.status <> 'placed' then return; end if;
  if _status not in ('cashed_out','lost','cancelled') then raise exception 'Invalid settlement'; end if;
  update public.aviator_bets set status = _status, payout = _payout,
    cashout_multiplier = _multiplier, settled_at = clock_timestamp() where id = b.id;
  if _payout > 0 then
    update public.profiles set balance = balance + _payout where id = b.user_id returning balance into new_balance;
    insert into public.aviator_ledger(user_id, bet_id, kind, delta, balance_after)
      values(b.user_id, b.id, case when _status = 'cancelled' then 'refund' else 'payout' end, _payout, new_balance);
  end if;
end;
$$;

create or replace function public._aviator_random_crash()
returns numeric language plpgsql security definer set search_path = '' as $$
declare random_bytes bytea; u numeric;
begin
  random_bytes := extensions.gen_random_bytes(4);
  u := (get_byte(random_bytes,0)::numeric * 16777216 + get_byte(random_bytes,1)::numeric * 65536
    + get_byte(random_bytes,2)::numeric * 256 + get_byte(random_bytes,3)::numeric + 1) / 4294967297;
  return greatest(1, least(20, trunc(0.97 / u, 2)));
end;
$$;

create or replace function public._aviator_tick()
returns public.aviator_rounds language plpgsql security definer set search_path = '' as $$
declare r public.aviator_rounds%rowtype; b public.aviator_bets%rowtype;
  t timestamptz; auto_at timestamptz; crash numeric;
begin
  perform pg_catalog.pg_advisory_xact_lock(148917, 1);
  t := clock_timestamp();
  select * into r from public.aviator_rounds order by id desc limit 1 for update;
  if found then
    for b in select * from public.aviator_bets where round_id = r.id and status = 'placed'
      and (t >= r.crash_at or (auto_cashout > 0 and r.starts_at + (ln(nullif(auto_cashout,0)) / 0.175) * interval '1 second' <= t))
      order by user_id, id for update loop
      if b.auto_cashout > 0 then
        auto_at := r.starts_at + (ln(b.auto_cashout) / 0.175) * interval '1 second';
        if auto_at <= t and auto_at < r.crash_at then
          perform public._aviator_finish(b.id, 'cashed_out', b.auto_cashout, trunc(b.amount * b.auto_cashout, 2));
          continue;
        end if;
      end if;
      if t >= r.crash_at then perform public._aviator_finish(b.id, 'lost', null, 0); end if;
    end loop;
    if t >= r.crash_at and not r.settled then
      update public.aviator_rounds set settled = true where id = r.id;
      r.settled := true;
    end if;
  end if;
  -- The public prediction reads this row. The next round consumes this exact value.
  insert into public.aviator_next_round(id, crash_multiplier)
    values(1, public._aviator_random_crash()) on conflict(id) do nothing;
  if r.id is null or t >= r.ends_at then
    select crash_multiplier into crash from public.aviator_next_round where id = 1 for update;
    t := clock_timestamp() + interval '5 seconds';
    insert into public.aviator_rounds(starts_at, crash_at, ends_at, crash_multiplier)
      values(t, t + (ln(crash) / 0.175) * interval '1 second', t + (ln(crash) / 0.175) * interval '1 second' + interval '2.8 seconds', crash)
      returning * into r;
    update public.aviator_next_round set crash_multiplier = public._aviator_random_crash(), created_at = clock_timestamp() where id = 1;
  end if;
  return r;
end;
$$;

create or replace function public._aviator_snapshot(_round bigint)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare r public.aviator_rounds%rowtype; t timestamptz := clock_timestamp(); p public.profiles%rowtype;
  phase text; multiplier numeric; prediction jsonb; history jsonb; bets jsonb; can_bet boolean := false;
begin
  select * into r from public.aviator_rounds where id = _round;
  phase := case when t < r.starts_at then 'COUNTDOWN' when t < r.crash_at then 'FLYING' else 'CRASHED' end;
  multiplier := case when phase = 'COUNTDOWN' then 1 when phase = 'CRASHED' then r.crash_multiplier
    else greatest(1, trunc(exp(0.175 * extract(epoch from (t-r.starts_at)))::numeric, 2)) end;
  -- Owner choice: every viewer may see the actual crash value for the waiting or following round.
  prediction := case when phase = 'COUNTDOWN'
    then jsonb_build_object('roundId', r.id, 'multiplier', r.crash_multiplier, 'target', 'current')
    else (select jsonb_build_object('roundId', null, 'multiplier', n.crash_multiplier, 'target', 'next') from public.aviator_next_round n where n.id = 1) end;
  select coalesce(jsonb_agg(h order by h.id desc), '[]') into history from
    (select id, crash_multiplier as multiplier from public.aviator_rounds where crash_at <= t order by id desc limit 20) h;
  if auth.uid() is not null then
    select * into p from public.profiles where id = auth.uid();
    can_bet := (select enabled from public.aviator_config where id=1) and p.activation_status = 'active' and exists(select 1 from public.payments where user_id = p.id and kind = 'deposit' and status = 'success' and amount >= 15000);
    select coalesce(jsonb_agg(b order by b.created_at desc), '[]') into bets from
      (select id, round_id, slot, amount, auto_cashout, status, payout, cashout_multiplier, created_at
       from public.aviator_bets where user_id = auth.uid() order by created_at desc limit 50) b;
  end if;
  return jsonb_build_object('enabled', (select enabled from public.aviator_config where id=1), 'round', jsonb_build_object('id', r.id, 'phase', phase, 'multiplier', multiplier,
    'countdown', greatest(0, ceil(extract(epoch from (r.starts_at-t))))), 'prediction', prediction, 'history', history, 'bets', coalesce(bets, '[]'),
    'account', case when p.id is null then null else jsonb_build_object('id',p.id,'fullName',p.full_name,'balance',p.balance,'active',p.activation_status = 'active','canBet',can_bet) end);
end;
$$;

create or replace function public.aviator_state()
returns jsonb language plpgsql security definer set search_path = '' as $$
declare r public.aviator_rounds%rowtype;
begin
  r := public._aviator_tick();
  return public._aviator_snapshot(r.id);
end;
$$;

create or replace function public.aviator_action(_action text, _bet_id uuid, _round_id bigint default null, _slot integer default null, _amount numeric default null, _auto_cashout numeric default 0)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare r public.aviator_rounds%rowtype; b public.aviator_bets%rowtype; p public.profiles%rowtype;
  t timestamptz; mult numeric; new_balance numeric;
begin
  if auth.uid() is null then raise exception 'Ingia kwenye akaunti kwanza.'; end if;
  if _action is null or _action not in ('bet','cancel','cashout') or _bet_id is null then raise exception 'Action si sahihi.'; end if;
  r := public._aviator_tick();
  select * into b from public.aviator_bets where id = _bet_id for update;
  if found then
    if b.user_id <> auth.uid() then raise exception 'Dau hili si lako.'; end if;
    if _action = 'bet' then
      if b.round_id is distinct from _round_id or b.slot is distinct from _slot or b.amount is distinct from _amount or b.auto_cashout is distinct from _auto_cashout then raise exception 'Request ID imetumika kwa dau tofauti.'; end if;
      return public._aviator_snapshot(r.id);
    end if;
  elsif _action <> 'bet' then raise exception 'Dau halikupatikana.';
  end if;
  select * into p from public.profiles where id = auth.uid() for update;
  if not found then raise exception 'Profile haikupatikana.'; end if;
  t := clock_timestamp();
  if _action = 'bet' then
    if not (select enabled from public.aviator_config where id=1) then raise exception 'Dau zimesitishwa kwa sasa.'; end if;
    if p.activation_status <> 'active' then raise exception 'Akaunti imesitishwa.'; end if;
    if not exists(select 1 from public.payments where user_id = p.id and kind = 'deposit' and status = 'success' and amount >= 15000) then raise exception 'Weka deposit ya angalau TZS 15,000 kwanza.'; end if;
    if _round_id is distinct from r.id or t >= r.starts_at then raise exception 'Subiri round inayofuata.'; end if;
    if _slot is null or _slot not in (1,2) or _amount is null or _amount::text in ('NaN','Infinity','-Infinity') or _amount < 500 or _amount > 1000000 or _amount <> trunc(_amount,2) then raise exception 'Dau liwe TZS 500 hadi 1,000,000 kwa desimali mbili.'; end if;
    if _auto_cashout is null or _auto_cashout::text in ('NaN','Infinity','-Infinity') or (_auto_cashout <> 0 and (_auto_cashout < 1.10 or _auto_cashout > 19.99 or _auto_cashout <> trunc(_auto_cashout,2))) then raise exception 'Auto cashout iwe 1.10x hadi 19.99x au 0.'; end if;
    if p.balance < _amount then raise exception 'Salio halitoshi.'; end if;
    insert into public.aviator_bets(id,user_id,round_id,slot,amount,auto_cashout) values(_bet_id,p.id,r.id,_slot,_amount,_auto_cashout);
    update public.profiles set balance = balance - _amount where id = p.id returning balance into new_balance;
    insert into public.aviator_ledger(user_id,bet_id,kind,delta,balance_after) values(p.id,_bet_id,'stake',-_amount,new_balance);
  elsif b.status = 'placed' then
    select * into r from public.aviator_rounds where id = b.round_id;
    if b.auto_cashout > 0 and r.starts_at + (ln(b.auto_cashout) / 0.175) * interval '1 second' <= t
      and r.starts_at + (ln(b.auto_cashout) / 0.175) * interval '1 second' < r.crash_at then
      perform public._aviator_finish(b.id,'cashed_out',b.auto_cashout,trunc(b.amount * b.auto_cashout,2));
    elsif _action = 'cancel' then
      if t >= r.starts_at then raise exception 'Dau haliwezi kufutwa baada ya kupaa.'; end if;
      perform public._aviator_finish(b.id,'cancelled',null,b.amount);
    else
      if t < r.starts_at then raise exception 'Ndege bado haijapaa.'; end if;
      if t >= r.crash_at then
        perform public._aviator_finish(b.id,'lost',null,0);
      else
        mult := least(20, greatest(1, trunc(exp(0.175 * extract(epoch from (t-r.starts_at)))::numeric,2)));
        perform public._aviator_finish(b.id,'cashed_out',mult,trunc(b.amount * mult,2));
      end if;
    end if;
  end if;
  select * into r from public.aviator_rounds order by id desc limit 1;
  return public._aviator_snapshot(r.id);
end;
$$;

revoke all on function public._aviator_finish(uuid,text,numeric,numeric), public._aviator_random_crash(), public._aviator_tick(), public._aviator_snapshot(bigint) from public, anon, authenticated, service_role;
revoke all on function public.aviator_action(text,uuid,bigint,integer,numeric,numeric), public.aviator_state() from public, anon, authenticated, service_role;
grant execute on function public.aviator_state() to anon, authenticated, service_role;
grant execute on function public.aviator_action(text,uuid,bigint,integer,numeric,numeric) to authenticated;
commit;
