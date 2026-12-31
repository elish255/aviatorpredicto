import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

const player = "10000000-0000-4000-8000-000000000001";
const other = "10000000-0000-4000-8000-000000000002";
const betId = "20000000-0000-4000-8000-000000000001";
const secondBetId = "20000000-0000-4000-8000-000000000002";
let db: PGlite;
let round: number;
const schema = readFileSync("supabase/schema.sql", "utf8").replace("create extension if not exists pgcrypto;", "");
const gameSQL = readFileSync("supabase/game-wallet.sql", "utf8");
beforeAll(async () => {
  db = new PGlite();
  await db.exec(`create role anon; create role authenticated; create role service_role;
    create schema auth; grant usage on schema auth to anon, authenticated, service_role;
    create table auth.users(id uuid primary key, raw_user_meta_data jsonb, phone text);
    create function auth.uid() returns uuid language sql as $$ select nullif(current_setting('test.user_id', true), '')::uuid $$;
    -- Fixed randomness is a TEST double only. Production uses pgcrypto.
    create function public.gen_random_bytes(integer) returns bytea language sql as $$ select decode(repeat('80', $1), 'hex') $$;`);
  await db.exec(schema);
  await db.exec("alter default privileges in schema public grant all on tables to anon, authenticated, service_role; alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;");
  await db.exec(gameSQL);
  await db.exec(readFileSync("supabase/game-public-bets.sql", "utf8"));
  await db.exec(`insert into auth.users values ('${player}', '{"full_name":"Player","phone":"255712345670"}',null), ('${other}', '{"full_name":"Other","phone":"255712345671"}',null);`);
}, 20000);
afterAll(async () => { await db.close(); });
beforeEach(async () => {
  await db.exec(`reset role; truncate public.aviator_ledger, public.aviator_bets, public.aviator_rounds restart identity; delete from public.payments; delete from public.withdrawals;
    update public.aviator_config set enabled=true;
    update public.profiles set balance=15000, activation_status='active', verified_at=null;
    insert into public.payments(user_id,kind,amount,phone,reference,status) values ('${player}','deposit',15000,'255712345670','INV-TEST','success');
    select set_config('test.user_id','${player}',false);`);
  const state = await snapshot(); round = state.round.id;
});
type State = { round: { id: number; phase: string; multiplier: number }; account: { balance: number; canBet: boolean } | null; bets: Array<{ id: string; status: string; payout: number; cashout_multiplier: number | null }> };
async function snapshot(): Promise<State> { return (await db.query<{ state: State }>("select public.aviator_state() as state")).rows[0]!.state; }
async function action(name = "bet", id = betId, amount = 500, slot = 1, auto = 0, roundId = round): Promise<State> {
  return (await db.query<{ state: State }>("select public.aviator_action($1,$2,$3,$4,$5,$6) as state", [name,id,roundId,slot,amount,auto])).rows[0]!.state;
}
async function balance() { return Number((await db.query<{ balance: string }>("select balance from public.profiles where id=$1", [player])).rows[0]!.balance); }
async function schedule(startSecondsAgo: number, crashSecondsFromNow: number, endSecondsFromNow = 20) {
  await db.query("update public.aviator_rounds set starts_at=clock_timestamp()-$1 * interval '1 second', crash_at=clock_timestamp()+$2 * interval '1 second', ends_at=clock_timestamp()+$3 * interval '1 second' where id=$4", [startSecondsAgo,crashSecondsFromNow,endSecondsFromNow,round]);
}
async function ledger() { return (await db.query<{ kind: string; delta: string; balance_after: string }>("select kind,delta,balance_after from public.aviator_ledger order by id")).rows; }

describe("Server-authoritative wallet and game", () => {
  it("exposes real current-round bets without account identities or future targets", async () => {
    await action("bet",betId,500,1,1.5);
    await db.exec("set role anon; select set_config('test.user_id','',false)");
    const result = (await db.query<{ feed: { roundId: number; bets: Array<Record<string, unknown>> } }>("select public.aviator_public_bets() as feed")).rows[0]!.feed;
    expect(result.roundId).toBe(round);
    expect(result.bets).toEqual([{ label: "Player 20000000", amount: 500, status: "placed", payout: 0, multiplier: null }]);
    const json = JSON.stringify(result);
    for (const secret of [player, betId, "255712345670", "auto_cashout", "crash_at", "balance", "fullName"]) expect(json).not.toContain(secret);
    await db.exec(`reset role; select set_config('test.user_id','${player}',false)`);
    await action("cancel");
    expect((await db.query<{ feed: { bets: unknown[] } }>("select public.aviator_public_bets() as feed")).rows[0]!.feed.bets).toEqual([]);
  });
  it("does not include previous-round players in the current-round feed", async () => {
    await action(); await schedule(10,-2,-1); await snapshot();
    expect((await db.query<{ feed: { bets: unknown[] } }>("select public.aviator_public_bets() as feed")).rows[0]!.feed.bets).toEqual([]);
  });
  it("pauses new bets without blocking refunds or cashouts", async () => {
    await action(); await db.exec("update public.aviator_config set enabled=false");
    await expect(action("bet",secondBetId,500,2)).rejects.toThrow("zimesitishwa");
    await action("cancel"); expect(await balance()).toBe(15000);
  });
  it("uses the existing database balance and debits a stake exactly once across retries", async () => {
    const initial = await snapshot(); expect(initial.account?.balance).toBe(15000);
    expect((await action()).account?.balance).toBe(14500);
    expect((await action()).account?.balance).toBe(14500);
    expect(await ledger()).toEqual([{ kind: "stake", delta: "-500.00", balance_after: "14500.00" }]);
  });
  it("serializes concurrent duplicate requests and never creates two stakes", async () => {
    await Promise.all([action(), action()]);
    expect(await balance()).toBe(14500); expect(await ledger()).toHaveLength(1);
    await Promise.all([action("cancel"), action("cancel")]);
    expect(await balance()).toBe(15000); expect(await ledger()).toHaveLength(2);
  });
  it("rolls back a stake when any step of its ledger transaction fails", async () => {
    await db.exec("create function public.test_reject_ledger() returns trigger language plpgsql as $$ begin raise exception 'Ledger unavailable'; end $$; create trigger reject_ledger before insert on public.aviator_ledger for each row execute function public.test_reject_ledger();");
    await expect(action()).rejects.toThrow("Ledger unavailable");
    expect(await balance()).toBe(15000);
    expect((await db.query("select * from public.aviator_bets")).rows).toHaveLength(0);
    await db.exec("drop trigger reject_ledger on public.aviator_ledger; drop function public.test_reject_ledger();");
  });
  it("allows two slots but rejects duplicate slots, changed request content and overdraft", async () => {
    await action(); await action("bet",secondBetId,500,2);
    await expect(action("bet","20000000-0000-4000-8000-000000000003")).rejects.toThrow();
    await expect(action("bet",betId,600)).rejects.toThrow("Request ID");
    expect(await balance()).toBe(14000);
    await db.exec(`update public.profiles set balance=100 where id='${player}'`);
    await action("cancel",betId);
    await expect(action("bet","20000000-0000-4000-8000-000000000004",1000)).rejects.toThrow("Salio halitoshi");
    expect(await balance()).toBe(600);
  });
  it("refunds a cancelled bet once and persists request idempotency", async () => {
    await action(); await action("cancel"); await action("cancel"); await action();
    expect(await balance()).toBe(15000);
    expect((await ledger()).map((row) => row.kind)).toEqual(["stake", "refund"]);
  });
  it("rejects client time/round manipulation and invalid numeric inputs atomically", async () => {
    for (const amount of [null, "NaN", "Infinity", -1, 499, 1000001, 500.001]) {
      await expect(db.query("select public.aviator_action('bet',$1,$2,1,$3,0)", [betId, round, amount])).rejects.toThrow();
    }
    await expect(action("bet",betId,500,1,0,round+1)).rejects.toThrow("Subiri round");
    await expect(action("bet",betId,500,1,1.01)).rejects.toThrow("Auto cashout");
    expect(await balance()).toBe(15000); expect(await ledger()).toHaveLength(0);
  });
  it("enforces active account, confirmed deposit and caller identity in SQL", async () => {
    await db.exec(`select set_config('test.user_id','${other}',false);`);
    await expect(action()).rejects.toThrow("deposit");
    await db.exec(`select set_config('test.user_id','${player}',false); update public.profiles set activation_status='suspended' where id='${player}';`);
    await expect(action()).rejects.toThrow("imesitishwa");
    await db.exec(`update public.profiles set activation_status='active' where id='${player}';`);
    await action();
    await db.exec(`select set_config('test.user_id','${other}',false);`);
    await expect(action("cashout")).rejects.toThrow("si lako");
    expect((await snapshot()).bets).toEqual([]);
    await db.exec("select set_config('test.user_id','',false)");
    await expect(action()).rejects.toThrow("Ingia");
  });
  it("rejects bets after countdown and cancellation after takeoff", async () => {
    await action(); await schedule(1,10);
    await expect(action("cancel")).rejects.toThrow("baada ya kupaa");
    await expect(action("bet",secondBetId,500,2)).rejects.toThrow("Subiri round");
  });
  it("credits manual cashout once using the server multiplier and money precision", async () => {
    await action(); await schedule(2,10);
    const result = await action("cashout"); const bet = result.bets[0]!;
    expect(bet.status).toBe("cashed_out");
    expect(bet.cashout_multiplier).toBeGreaterThanOrEqual(1.41);
    expect(bet.payout).toBe(Math.trunc(500 * bet.cashout_multiplier! * 100)/100);
    const paid = await balance(); await action("cashout"); await action("cancel");
    expect(await balance()).toBe(paid); expect(await ledger()).toHaveLength(2);
  });
  it("never pays a late cashout or a losing round, even after retries", async () => {
    await action(); await schedule(4,-1);
    expect((await action("cashout")).bets[0]?.status).toBe("lost");
    await action("cashout"); expect(await balance()).toBe(14500); expect(await ledger()).toHaveLength(1);
  });
  it("settles server auto cashout after disconnect before advancing the round", async () => {
    await action("bet",betId,500,1,1.5); await schedule(4,-1,-0.5);
    const result = await snapshot();
    expect(result.round.id).not.toBe(round);
    expect(result.bets[0]?.status).toBe("cashed_out"); expect(result.bets[0]?.payout).toBe(750);
    expect(await balance()).toBe(15250);
    await snapshot(); expect(await balance()).toBe(15250);
  });
  it("does not auto pay targets reached at or after the crash", async () => {
    await action("bet",betId,500,1,19.99); await schedule(2,-1);
    expect((await snapshot()).bets[0]?.status).toBe("lost"); expect(await balance()).toBe(14500);
  });
  it("does not disclose future outcomes or other users' bets in any public snapshot", async () => {
    await action();
    await db.exec("select set_config('test.user_id','',false)");
    const state = await snapshot(); const json = JSON.stringify(state);
    expect(state.account).toBeNull(); expect(state.bets).toEqual([]);
    for (const field of ["crash_at","crash_multiplier","ends_at","nextCrashPoint",betId,player]) expect(json).not.toContain(field);
  });
  it("prevents table access and internal function calls for every API role", async () => {
    for (const role of ["anon","authenticated","service_role"]) {
      await db.exec(`set role ${role}`);
      await expect(db.query("select public._aviator_tick()" )).rejects.toThrow("permission denied");
      await expect(db.query("select * from public.aviator_rounds")).rejects.toThrow();
      await db.exec("reset role");
    }
    await db.exec("set role anon; select set_config('test.user_id','',false)");
    await expect(action()).rejects.toThrow("permission denied");
    expect((await snapshot()).account).toBeNull(); await db.exec("reset role");
    await db.exec(`set role authenticated; select set_config('test.user_id','${player}',false)`);
    expect((await action()).account?.balance).toBe(14500); await db.exec("reset role");
  });
  it("preserves users, money, wagers and audit entries when setup is rerun", async () => {
    await action(); await db.exec(gameSQL);
    expect(await balance()).toBe(14500); expect((await snapshot()).bets).toHaveLength(1); expect(await ledger()).toHaveLength(1);
  });
  it("combines a confirmed deposit, stake and verified withdrawal in the same balance", async () => {
    await db.exec(`update public.profiles set balance=315000, verified_at=clock_timestamp() where id='${player}'`);
    await action();
    await db.query("select public.request_withdrawal(300000,'255712345670')");
    expect(await balance()).toBe(14500);
    await action("cancel"); expect(await balance()).toBe(15000);
    await db.exec(`insert into public.payments(user_id,kind,amount,phone,reference,status) values('${player}','deposit',15000,'255712345670','INV-NEW','pending')`);
    await db.exec("select public.process_splashpay_payment('INV-NEW','success',null,'{}')");
    expect((await snapshot()).account?.balance).toBe(30000);
  });
});
