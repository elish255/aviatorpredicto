# AVIATOR CASH

Tovuti hii ina mchezo uliokuwepo kwenye folda, pamoja na akaunti za Supabase, wallet, SplashPay mobile money na admin panel.

## Kuweka Supabase

1. Tengeneza project katika Supabase yako.
2. Fungua **SQL Editor** na endesha `supabase/schema.sql` kwa usakinishaji mpya au uliopo; SQL hii inaweza kurudiwa bila kufuta data.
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

6. Admin panel iko `/elly`. Haionekani kwenye user navigation.

## Kuweka SplashPay

1. Merchant Portal → Developers → API Keys: tumia **Live keys** kwa malipo halisi. Tumia Test keys tu ukiwa unajaribu Sandbox.
2. Weka `SPLASHPAY_KEY` na `SPLASHPAY_SECRET` kwenye Vercel (server tu).
3. `SPLASHPAY_BASE_URL` ya Live ni `https://api.splashpay.co.tz/api/v1`. Sandbox ni `https://sandbox-api.splashpay.co.tz/api/v1` kwa majaribio.
4. Hakuna webhook inayotumika. Ondoa webhook URL ya zamani kwenye SplashPay kama uliiweka; webhook secret haihitajiki.
5. Deposit, Dashboard, Withdrawal na admin hukagua malipo yanayosubiri kupitia `POST /payments/check-status` kila sekunde 15 ukurasa ukiwa wazi. Button ya kukagua pia ipo kwa user.
6. Admin anaweza kuthibitisha deposit/verification iliyo pending/processing/cancelled kwa Paid baada ya kuthibitisha pesa zimepokelewa, akiandika sababu; SQL huhifadhi admin, muda na sababu na kuzuia kuongeza salio mara mbili. Ukaguzi wa kawaida hubadilisha salio/verification baada ya SplashPay kurudisha reference, kiasi na currency sahihi pamoja na status `success`. Ukifunga kurasa zote, ukaguzi unasubiri ufungue tena; hakuna kazi ya nyuma.
7. `process_splashpay_payment` kwenye schema iliyopo hutumika kuzuia kuongeza salio mara mbili. Endesha schema iliyosasishwa kwa site_settings na admin_confirm_payment.

## Vercel

Project imeandaliwa kwa TanStack Start + Nitro na `nitro: { preset: "vercel" }`. Import repository kwenye Vercel, weka environment variables zote, kisha deploy. Vercel itagundua TanStack Start; usiwaeke service-role key kwenye variable inayojulikana kama `VITE_`.

## Maendeleo

```bash
bun install
bun run dev
bun test
```

Deposit minimum: **TZS 15,000**. Withdrawal: salio na kiasi lazima viwe angalau **TZS 300,000**, akaunti iwe verified, kisha admin atatuma pesa manually na kugusa **Paid**.

## Masasisho ya admin

`/elly` → Users: tafuta na activate/suspend accounts, angalia malipo. Payments: Paid kwa pending/processing/cancelled, baada ya kuthibitisha pesa zimepokelewa. Settings: verification fee, WhatsApp Channel link, sauti ya kupaa na ku-crash. Import sauti ya MP3, WAV au OGG kutoka kifaa (kila faili hadi MB 2), kisha bonyeza Hifadhi WhatsApp na sauti. Rudisha sauti ya awali huondoa uchaguzi wa custom bila kufuta faili kwenye storage. Faili hizi ni za umma; usipakie taarifa binafsi. Endesha `supabase/audio-storage.sql` kwenye Supabase ileile kuandaa bucket kabla ya upload. Hakuna key mpya inayohitajika. Settings za user na mchezo hukaguliwa kila sekunde 15 ukurasa ukiwa wazi. Matokeo ya mchezo hayabadilishwi na settings za sauti.

SQL haiseti admin kwa jina: tumia namba halisi ya akaunti yako kwa SQL ya role. Doe John ni mfano wa jina tu.

## Mchezo na wallet moja

Homepage sasa hutumia engine ya server na `public.profiles.balance`, si wallet ya localStorage. `/api/game` na `/play` za zamani zinaelekeza homepage hiyo. Bets za demo hazihamishwi kwenye pesa halisi.

**Lazima:** endesha `supabase/game-wallet.sql` baada ya schema.sql, kagua deployment na akaunti ya majaribio, kisha tumia `supabase/game-enable.sql` kuwasha dau kwa uamuzi wa owner. Dau mpya zimesimamishwa kwa default. Soma [GAME-WALLET.md](GAME-WALLET.md) kwa sheria mpya, limits, randomness, settlement, testing na pause/rollback.

### Paid kwa Cancelled
Endesha tena `supabase/schema.sql` kabla ya kutumia Paid kwa Cancelled. Kwenye Payments au historia ya malipo ya user, kagua kiasi/reference na hakikisha pesa zimepokelewa, weka tiki ya uthibitisho, andika sababu na ukubali onyo. Failed haijawezeshwa. SQL huhifadhi admin, muda, sababu na previous_status; row lock na shared credit path huzuia double credit. Hakuna muamala uliopo unaobadilishwa na kuendesha SQL hii.

### Sauti za admin
Endesha `supabase/audio-storage.sql` baada ya schema.sql; tengeneza bucket ya public audio tu, bila write policy kwa users. Upload inahitaji admin iliyothibitishwa server-side, ukubwa hadi MB 2 na audio header inayokubalika. Mfumo hubadilisha faili kuwa URL ya public kiotomatiki; admin hahitaji kuandika URL. Upload pekee haiwashi sauti hadi Hifadhi ibonyezwe. Faili za zamani hazifutwi ili kurasa zinazotumia mipangilio ya awali zisiathirike. Authenticated upload/playback na malipo halisi vinahitaji owner kupima kwenye project iliyosanidiwa.
