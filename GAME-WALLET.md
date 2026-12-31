# Muunganiko wa mchezo na wallet

## Usakinishaji (owner wa database)
1. Backup database. Hakikisha Supabase ni ileile inayotumiwa na Production.
2. Endesha `supabase/schema.sql` iliyopo, kisha `supabase/game-wallet.sql`. Script mpya inaweza kurudiwa, haifuti users, salio, deposits, withdrawals au bets zilizohifadhiwa. Hainakili chochote kutoka localStorage.
3. Deploy PR hii kwenye preview iliyo na Supabase iliyotengwa kwa majaribio. Tumia akaunti ya majaribio yenye deposit iliyothibitishwa. Kwa staging/test database tu, wezesha config kama hatua 5; usitumie fedha halisi kwenye majaribio.
4. Pima: salio moja Game/Deposit/Dashboard; stake moja; cancel/refund; manual na auto cashout; loss; tab mbili; reconnect; duplicate request; admin Paid na withdrawal. Hakikisha ledger ina stake/payout/refund moja tu kwa bet. SQL tests zinazokuja na repo si uthibitisho wa load au live provider.
5. Baada ya owner kukagua matokeo, sheria mpya, usalama na mahitaji ya kisheria, endesha `supabase/game-enable.sql` kwenye database husika. Config huanza ikiwa **false**: public wanaweza kutazama rounds, lakini hakuna dau jipya linaloruhusiwa. Endesha `update public.aviator_config set enabled=false where id=1;` kusimamisha dau mpya bila kuzuia cashout/refund/settlement zilizopo.
6. Usirudishe frontend ya localStorage wakati kuna bets za database. Ukiwa na tatizo, pause kwanza, endesha `select public.aviator_state();` kwa owner ili kutatua rounds zilizofika mwisho, kisha kagua balances/ledger. Usi-drop tables au ku-reset salio kama rollback.

## Engine v1 (ni mpya, si sequence ya zamani)
- Countdown: sekunde 5; multiplier: `exp(0.175 * elapsed_server_seconds)` ikikatwa chini kwa desimali 2. Post-crash display: sekunde 2.8.
- Outcome ya kila round hutengenezwa mara moja ndani ya database kwa `gen_random_bytes(4)` ya pgcrypto. `u=(unsigned32+1)/4294967297`, crash=`max(1,min(20,trunc(0.97/u,2)))`. Hii ni distribution yenye house-edge parameter 3%, si ahadi ya RTP iliyothibitishwa: caps, truncation na timing vinaathiri returns. Inaweza ku-crash 1.00x. Hakuna certification au dai la "provably fair" linalotolewa.
- Dau: TZS 500–1,000,000, hadi desimali mbili, slot mbili kila round kwa user. Auto cashout: 0 (imezimwa) au 1.10x–19.99x. Target lazima ifikiwe **kabla** ya crash; equality haishindi. Payout hukatwa chini kwa desimali mbili. Manual cashout hutumia muda wa database baada ya locks kupatikana, si muda/multiplier uliotumwa na browser.
- Server haikubali user ID, balance, payout, crash time au multiplier kutoka kwa browser. Auth ni bearer session ya Supabase; RPC inatumia `auth.uid()`.
- Bets, ledger na future outcomes hazipewi SELECT/INSERT/UPDATE kwa anon/authenticated. Public RPC hurudisha phase, multiplier ya sasa na history ya rounds zilizokwisha tu; private helper functions si callable kwa API roles.
- Global advisory transaction lock inaweka mpangilio mmoja wa actions/round advancement. Profile row lock inaratibu stake/payout/refund na deposits/withdrawals. Bet UUID ni idempotency key; request ileile hairudii debit. Slot uniqueness inazuia dau mbili kwa slot moja. Ledger ina unique `(bet_id, kind)`.
- Settlement ni lazy, kwenye RPC inayofuata (public polling, action, Dashboard au admin refresh). Auto cashout iliyowekwa haihitaji tab kuwa wazi: database hutumia timestamps na target iliyohifadhiwa. Bila request yoyote hakuna kazi inayoendelea nyuma; credit itaonekana request inayofuata. Manual cashout haiwezi kupewa tarehe ya nyuma baada ya disconnect.
- Pause inakataza stakes mpya tu. Invalid state/network husimamisha UI ya betting; hakuna fallback ya kuhesabu salio/ushindi locally.

## Wallet moja
Salio la kuamini ni `public.profiles.balance`, lilelile la payments na withdrawals. `aviator_ledger` ni audit ya **mabadiliko ya game** tu (si ledger mpya ya provider). `getDashboard`, withdrawal preparation na admin reads hufanya settlement kwanza. UI ya game hupokea salio kutoka RPC tu; hai-copy wala kuhifadhi wallet kwenye browser.

Bets/wins za zamani za localStorage ni demo, hazihamishwi kwenye pesa halisi. `/api/game` na `/play` za zamani zinaelekeza homepage mpya; hazitoi engine ya zamani. Navigation ya chini imebaki. Prediction/fake-live-bets na leaderboards za demo hazijawekwa kwenye engine mpya ili zisionekane kama matokeo ya real wallet. Imported sounds na WhatsApp settings hutumia mfumo uliopo; browser inaweza kuzuia autoplay mpaka user awashe sauti.

## Mipaka ya uthibitisho
Tests za SQL hutumia PGlite na RNG double; si connection ya production, multi-instance load test, financial audit au fairness certification. Live deployment inahitaji Supabase schema, pgcrypto kwenye `public` au `extensions`, env zinazolingana, akaunti halali na ukaguzi wa owner. Future outcomes zimezuiwa kwa database roles za app, si dhidi ya database owner. Usitoe service-role key kwa browser.

## Orodha ya wachezaji (All Bets / Top)
Endesha `supabase/game-public-bets.sql` baada ya game-wallet.sql. Hii inaongeza RPC ya kusoma dau halisi za round ya sasa (hadi 100, recent first). Haibadilishi config ya kuwezesha dau wala balances. Majina yanabadilishwa kuwa `Player <random bet prefix>`: hakuna jina kamili, simu, user ID, full bet UUID, salio, auto target au future result inayotolewa. Top huonyesha cashout zilizothibitishwa tu kutoka feed hii; My Bets inaendelea kuonyesha historia binafsi. Bila SQL, UI itaonyesha kuwa Live haipatikani; bila dau halisi, Live itakuwa tupu. Mifano ya Demo imewekewa alama tofauti kama ilivyoelezwa chini. Polling ni kila sekunde 2 ukurasa ukiwa wazi, si live socket au online-user counter. Row za zamani hazichanganywi na round mpya.


### Demo na Live pamoja
Orodha sasa ina mifano 12 iliyoandikwa Demo, pamoja na dau halisi zilizoandikwa Live. Demo ni display-only: haitumii account, haina RPC, haina entry kwenye ledger wala credit ya pesa halisi. Kiasi/idadi ya Live na Demo vinaonyeshwa tofauti; idadi ya Live ni dau zinazoonyeshwa (hadi 100), si count ya watu wote online. Demo inaendelea kuonekana kama live feed haipatikani lakini onyo linaeleza kuwa Live haipatikani. Hakuna ushindi wa Demo unaotumwa database.
