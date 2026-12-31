import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

const player = "10000000-0000-4000-8000-000000000001";
const otherPlayer = "10000000-0000-4000-8000-000000000002";
const betId = "20000000-0000-4000-8000-000000000001";
let db: PGlite;
let roundId: number;
const schema = readFileSync("supabase/schema.sql", "utf8").replace("create extension if not exists pgcrypto;", "");
const gameSQL = readFileSync("supabase/game-wallet.sql", "utf8");

beforeAll(async () => {
  db = new PGlite();
  await db.exec(`create role anon; create role authenticated; create role service_role;
    create schema auth; create schema extensions;
    grant usage on schema auth to anon, authenticated, service_role;
    create table auth.users(id uuid primary key, raw_user_meta_data jsonb, phone text);
    create function auth.uid() returns uuid language sql as $$ select nullif(current_setting('test.user_id', true), '')::uuid $$;
    create function extensions.gen_random_bytes(integer) returns bytea language sql as $$ select decode(repeat('80', $1), 'hex') $$;`);
  await db.exec(schema);
  await db.exec("alter default privileges in schema public grant all on tables to anon, authenticated, service_role; alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;");
  await db.exec(gameSQL);
  await db.exec(readFileSync("supabase/game-public-bets.sql", "utf8"));
  await db.exec(`insert into auth.users values ('${player}', '{"full_name":"Player","phone":"255712345670"}', null), ('${otherPlayer}', '{"full_name":"Other","phone":"255712345671"}', null);`);
}, 20_000);

afterAll(async () => { await db.close(); });

beforeEach(async () => {
  await db.exec(`reset role;
    truncate public.aviator_ledger, public.aviator_bets, public.aviator_rounds restart identity;
    delete from public.payments;
    update public.aviator_config set enabled=true;
    update public.profiles set balance=15000, activation_status='active', verified_at=null;
    insert into public.payments(user_id,kind,amount,phone,reference,status)
      values ('${player}','deposit',15000,'255712345670','INV-TEST','success');
    select set_config('test.user_id','${player}',false);`);
  const state = await snapshot();
  roundId = state.round.id;
});

type GameSnapshot = { round: { id: number }; account: { balance: number } | null; bets: Array<{ id: string; status: string }> };
async function snapshot(): Promise<GameSnapshot> {
  return (await db.query<{ state: GameSnapshot }>("select public.aviator_state() as state")).rows[0]!.state;
}
async function placeBet() {
  return (await db.query<{ state: GameSnapshot }>("select public.aviator_action('bet',$1,$2,1,500,0) as state", [betId, roundId])).rows[0]!.state;
}
async function balance() {
  return Number((await db.query<{ balance: string }>("select balance from public.profiles where id=$1", [player])).rows[0]!.balance);
}

describe("Server-authoritative game wallet SQL", () => {
  it("shows deposit credits and game wagers through the same profile balance", async () => {
    await db.query(`insert into public.payments(user_id,kind,amount,phone,reference,status)
      values ($1,'deposit',15000,'255712345670','INV-SECOND-DEPOSIT','pending')`, [player]);
    await db.query("select public.process_splashpay_payment('INV-SECOND-DEPOSIT','success',null,'{}')");

    expect((await snapshot()).account?.balance).toBe(30_000);
    expect((await placeBet()).account?.balance).toBe(29_500);
    expect(await balance()).toBe(29_500);
  });

  it("debits the shared wallet exactly once and refunds a cancelled stake once", async () => {
    expect((await placeBet()).account?.balance).toBe(14_500);
    expect((await placeBet()).account?.balance).toBe(14_500);
    await db.query("select public.aviator_action('cancel',$1,null,null,null,0)", [betId]);
    await db.query("select public.aviator_action('cancel',$1,null,null,null,0)", [betId]);
    expect(await balance()).toBe(15_000);
    const ledger = await db.query<{ kind: string; delta: string }>("select kind, delta from public.aviator_ledger order by id");
    expect(ledger.rows).toEqual([{ kind: "stake", delta: "-500.00" }, { kind: "refund", delta: "500.00" }]);
  });

  it("rejects a wrong account, missing deposit, and invalid amount without touching the wallet", async () => {
    await db.exec(`select set_config('test.user_id','${otherPlayer}',false);`);
    await expect(placeBet()).rejects.toThrow("deposit");
    await db.exec(`select set_config('test.user_id','${player}',false);`);
    await expect(db.query("select public.aviator_action('bet',$1,$2,1,1000001,0)", [betId, roundId])).rejects.toThrow();
    expect(await balance()).toBe(15_000);
    expect((await db.query("select id from public.aviator_bets")).rows).toHaveLength(0);
  });

  it("allows only the owning account to cash out its bet", async () => {
    await placeBet();
    await db.exec(`select set_config('test.user_id','${otherPlayer}',false);`);
    await expect(db.query("select public.aviator_action('cancel',$1,null,null,null,0)", [betId])).rejects.toThrow("si lako");
    expect(await balance()).toBe(14_500);
  });
});
