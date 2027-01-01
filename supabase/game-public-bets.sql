-- Run after game-wallet.sql. Exposes only a masked, read-only view of the active round.
begin;
create or replace function public.aviator_public_bets()
returns jsonb language sql security definer set search_path = '' as $$
  select pg_catalog.jsonb_build_object('roundId', r.id, 'bets', coalesce(
    (select pg_catalog.jsonb_agg(row_data order by created_at desc) from (
      select b.created_at, pg_catalog.jsonb_build_object(
        'label', 'Player ' || pg_catalog.left(pg_catalog.replace(b.id::text, '-', ''), 8),
        'amount', b.amount, 'status', b.status, 'payout', b.payout,
        'multiplier', b.cashout_multiplier
      ) as row_data
      from public.aviator_bets b
      where b.round_id = r.id and b.status <> 'cancelled'
      order by b.created_at desc, b.id limit 100
    ) visible_bets), '[]'::jsonb))
  from public.aviator_rounds r order by r.id desc limit 1;
$$;
revoke all on function public.aviator_public_bets() from public, anon, authenticated, service_role;
grant execute on function public.aviator_public_bets() to anon, authenticated, service_role;
commit;
