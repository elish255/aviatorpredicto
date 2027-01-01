import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

const adminId = "00000000-0000-4000-8000-000000000001";
const userId = "00000000-0000-4000-8000-000000000002";
const paymentId = "00000000-0000-4000-8000-000000000003";
let db: PGlite;
const schema = readFileSync("supabase/schema.sql", "utf8").replace("create extension if not exists pgcrypto;", "");
beforeAll(async () => {
  db = new PGlite();
  await db.exec(`create role anon; create role authenticated; create role service_role;
    create schema auth; create table auth.users(id uuid primary key, raw_user_meta_data jsonb, phone text);
    create function auth.uid() returns uuid language sql as $$ select nullif(current_setting('test.user_id', true), '')::uuid $$;`);
  await db.exec(schema);
  await db.exec(`insert into auth.users values ('${adminId}', '{"full_name":"Admin","phone":"255712345678"}', null), ('${userId}', '{"full_name":"Doe John","phone":"255712345679"}', null);
    insert into public.user_roles(user_id, role) values ('${adminId}', 'admin');`);
}, 20000);
afterAll(async () => { await db.close(); });
beforeEach(async () => {
  await db.exec(`delete from public.payments; delete from public.withdrawals; update public.profiles set balance=0, verified_at=null; select set_config('test.user_id', '${adminId}', false);`);
});
async function insertPayment(kind = "deposit", status = "pending", amount = 15000) {
  await db.query("insert into public.payments(id,user_id,kind,amount,phone,reference,status) values ($1,$2,$3,$4,'255712345679','AVC-TEST',$5)", [paymentId, userId, kind, amount, status]);
}
async function confirm() { await db.query("select public.admin_confirm_payment($1, 'Pesa zimepokelewa reference 123')", [paymentId]); }
async function profile() { return (await db.query<{ balance: string; verified_at: string | null }>("select balance, verified_at from public.profiles where id=$1", [userId])).rows[0]; }

describe("Admin Paid SQL rules", () => {
  it("creates the limited public audio bucket repeatably without deleting objects", async () => {
    await db.exec("create schema storage; create table storage.buckets(id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);");
    const audioSQL = readFileSync("supabase/audio-storage.sql", "utf8");
    await db.exec(audioSQL); await db.exec(audioSQL);
    expect((await db.query("select id, public, file_size_limit::int, allowed_mime_types from storage.buckets")).rows).toEqual([
      { id: "aviator-sounds", public: true, file_size_limit: 2097152, allowed_mime_types: ["audio/mpeg", "audio/wav", "audio/ogg"] },
    ]);
  });
  it("keeps existing users, balances and settings when the SQL is run again", async () => {
    await db.exec(`update public.profiles set balance=450000 where id='${userId}'; update public.app_settings set value=12000 where key='verification_fee';`);
    await db.exec(schema);
    expect(Number((await profile())?.balance)).toBe(450000);
    expect((await db.query("select value from public.app_settings where key='verification_fee'")).rows[0]).toEqual({ value: "12000.00" });
  });
  it("credits a pending deposit once and records the confirming admin", async () => {
    await insertPayment(); await confirm(); await confirm();
    await db.query("select public.process_splashpay_payment('AVC-TEST','success',null,'{}')");
    expect(Number((await profile())?.balance)).toBe(15000);
    expect((await db.query("select status, confirmed_by, confirmation_reason from public.payments")).rows[0]).toEqual({ status: "success", confirmed_by: adminId, confirmation_reason: "Pesa zimepokelewa reference 123" });
  });
  it("credits provider success once even if the admin confirms afterward", async () => {
    await insertPayment();
    await db.query("select public.process_splashpay_payment('AVC-TEST','success',null,'{}')");
    await db.query("select public.process_splashpay_payment('AVC-TEST','success',null,'{}')");
    await confirm();
    expect(Number((await profile())?.balance)).toBe(15000);
    expect((await db.query("select status from public.payments")).rows[0]).toEqual({ status: "success" });
  });
  it("credits a cancelled deposit once and keeps the previous status in the audit payload", async () => {
    await insertPayment("deposit", "cancelled"); await confirm(); await confirm();
    await db.query("select public.process_splashpay_payment('AVC-TEST','success',null,'{}')");
    await db.query("select public.process_splashpay_payment('AVC-TEST','cancelled',null,'{}')");
    expect(Number((await profile())?.balance)).toBe(15000);
    const row = (await db.query("select confirmed_by, confirmed_at is not null as audited, payload->>'previous_status' as previous_status from public.payments")).rows[0];
    expect(row).toEqual({ confirmed_by: adminId, audited: true, previous_status: "cancelled" });
  });
  it("does not allow an ordinary user to confirm a cancelled payment", async () => {
    await insertPayment("deposit", "cancelled");
    await db.query("select set_config('test.user_id',$1,false)", [userId]);
    await expect(confirm()).rejects.toThrow("Admin access required");
    expect(Number((await profile())?.balance)).toBe(0);
  });
  it("verifies a cancelled verification payment without adding wallet funds", async () => {
    await insertPayment("verification", "cancelled", 12000); await confirm();
    expect((await profile())?.verified_at).not.toBeNull();
    expect(Number((await profile())?.balance)).toBe(0);
  });
  it("verifies a processing verification payment without crediting the fee as balance", async () => {
    await insertPayment("verification", "processing", 12000); await confirm();
    expect((await profile())?.verified_at).not.toBeNull();
    expect(Number((await profile())?.balance)).toBe(0);
  });
  it("rejects manual confirmation by an ordinary user", async () => {
    await insertPayment(); await db.query("select set_config('test.user_id',$1,false)", [userId]);
    await expect(confirm()).rejects.toThrow("Admin access required");
    expect(Number((await profile())?.balance)).toBe(0);
  });
  it("requires a reason and never confirms failed payments", async () => {
    await insertPayment("deposit", "failed");
    await expect(confirm()).rejects.toThrow("Only pending, processing or cancelled payments");
    await expect(db.query("select public.admin_confirm_payment($1, '')", [paymentId])).rejects.toThrow("Confirmation reason required");
  });
  it("allows withdrawal after verification only at TZS 300,000 or above", async () => {
    await db.exec(`update public.profiles set balance=300000 where id='${userId}'; select set_config('test.user_id','${userId}',false);`);
    await expect(db.query("select public.request_withdrawal(300000,'255712345679')")).rejects.toThrow("verification fee");
    await db.exec(`update public.profiles set verified_at=now() where id='${userId}';`);
    await expect(db.query("select public.request_withdrawal(299999,'255712345679')")).rejects.toThrow("300,000");
    await db.query("select public.request_withdrawal(300000,'255712345679')");
    expect(Number((await profile())?.balance)).toBe(0);
  });
});
