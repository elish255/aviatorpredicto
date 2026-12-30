# AVIATOR CASH

Tovuti hii ina mchezo uliokuwepo kwenye folda, pamoja na akaunti za Supabase, wallet, SplashPay mobile money na admin panel.

## Kuweka Supabase

1. Tengeneza project katika Supabase yako.
2. Fungua **SQL Editor** na endesha `supabase/schema.sql` mara moja.
3. Nakili `.env.example` kuwa `.env` (au weka variables kwenye Vercel) kisha jaza:
   - `VITE_SUPABASE_URL` na `SUPABASE_URL`
   - `VITE_SUPABASE_PUBLISHABLE_KEY` na `SUPABASE_PUBLISHABLE_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` (server tu; usiweke kwenye browser)
4. Registration inatumia namba ya simu na password bila email. Akaunti huundwa na server, hivyo email confirmation haihitajiki.
5. Baada ya kujisajili admin wa kwanza, weka role kwa SQL (badilisha namba):

```sql
insert into public.user_roles (user_id, role)
select id, 'admin' from public.profiles where phone = '255712345678';
```

6. Admin panel iko `/admin`. Haionekani kwenye user navigation.

## Kuweka SplashPay

1. Merchant Portal → Developers → API Keys: tumia **Live keys** kwa malipo halisi. Tumia Test keys tu ukiwa unajaribu Sandbox.
2. Weka `SPLASHPAY_KEY`, `SPLASHPAY_SECRET`, `SPLASHPAY_WEBHOOK_SECRET`.
3. `SPLASHPAY_BASE_URL` ya Live ni `https://api.splashpay.co.tz/api/v1`. Sandbox ni `https://sandbox-api.splashpay.co.tz/api/v1` kwa majaribio.
4. Kwenye SplashPay webhook settings weka URL:

```text
https://DOMAIN-YAKO/api/public/splashpay-webhook
```

5. Webhook huhakiki `X-SPLASHPAY-SIGNATURE` kwa HMAC SHA-256. Deposit na verification hubadilishwa tu baada ya `payment.success` halali.
6. Kabla ya Live, hakikisha webhook URL, Live keys na `SPLASHPAY_WEBHOOK_SECRET` zimewekwa kwenye Vercel.

## Vercel

Project imeandaliwa kwa TanStack Start + Nitro na `nitro: { preset: "vercel" }`. Import repository kwenye Vercel, weka environment variables zote, kisha deploy. Vercel itagundua TanStack Start; usiwaeke service-role key kwenye variable inayojulikana kama `VITE_`.

## Maendeleo

```bash
bun install
bun run dev
bun test
```

Deposit minimum: **TZS 15,000**. Withdrawal: salio na kiasi lazima viwe angalau **TZS 300,000**, akaunti iwe verified, kisha admin atatuma pesa manually na kugusa **Paid**.
