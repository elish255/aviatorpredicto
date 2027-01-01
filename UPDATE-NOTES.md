# Maboresho ya Aviator Cashout Live Fixed

## Toleo la v4: ndege, Prediction na watu kama folda ya rejea
- Ndege: inapaa kwa saa moja endelevu ya round (e^(0.175 × sekunde)), kama folda ya rejea, badala ya kusogea kutoka taarifa moja ya server hadi nyingine. Njia ya mchoro imerudi kwenye kipimo cha rejea (inafika juu kwenye 10x). Round ikifungwa, namba ya server ndiyo inaonyeshwa.
- Prediction: ukibonyeza, namba pekee inaonekana kwa sekunde 3.5, inafifia, kisha button inarudi. Haifutiki tena round ikibadilika hatua. Namba bado ni ile iliyohifadhiwa na server; server isipoitoa, button huonyesha “—”.
- Watu chini: All Bets inaonyesha wachezaji 26 wa mfano kwa kila round, idadi ya jumla, “cashed out”, na button ya Previous hand, kama folda ya rejea. Wana alama ya “Live Preview” na maelezo chini; dau halisi zina ngao ya kijani. My Bets na Top bado ni rekodi halisi tu.
- Dau za mfano ni za kuonyesha tu: hazigusi wallet, dau, malipo wala SQL. Hakuna SQL mpya ya kuendesha kwa toleo hili.
- Vipimo 89 katika faili 21, TypeScript na lint vimepita. Mwonekano kwenye kivinjari na server halisi haujajaribiwa kwa toleo hili.
- Sehemu za chini zinaeleza toleo lililotangulia; pale zinapotofautiana kuhusu ndege, button ya Prediction au orodha ya watu, sehemu hii ndiyo sahihi.

## Ndege
- Mwendo wa ndege hauanzishwi upya kila taarifa ya server inapofika.
- Multiplier ya kuonyesha inaendelea kati ya taarifa, na taarifa iliyochelewa haisogezi ndege nyuma.
- Namba kubwa katikati na ndege hutumia mwendo huohuo wa kuonyesha.
- Mchoro hauishii kupanda kwenye 10x; unaendelea hadi kikomo cha mchezo cha 20x.
- Round ikifungwa, namba halisi iliyothibitishwa na server ndiyo inaonyeshwa.

## Cashout
- CASH OUT inaonekana kwa dau lililo hai wakati ndege inapaa.
- Paneli ya pili iliyopunguzwa hufunguka yenyewe ikiwa ina dau lililo hai; haiwezi kuficha cashout.
- Kabla ya kupaa unaweza kufuta dau; baada ya crash cashout haikubaliki.
- Ombi la cashout bado hutumia ID ya dau lililohifadhiwa na server. Malipo na salio hayahesabiwi kama ukweli kwenye kivinjari.

## Prediction halisi kwa wachezaji wote
- Kwa uchaguzi wa mwenye mchezo, wachezaji wote na watazamaji wanaweza kuona namba iliyohifadhiwa na server.
- Wakati COUNTDOWN, kitufe huonyesha multiplier ya round inayosubiri kuanza.
- Wakati FLYING au CRASHED, kitufe huonyesha multiplier iliyohifadhiwa kwa round inayofuata.
- Server huhifadhi namba moja kwenye aviator_next_round na huitumia hiyo hiyo kuunda round inayofuata; haiibadilishi wakati wa kuanza.
- ID ya round inayofuata haibuniwi kwenye kivinjari: kitufe huandika “Round ijayo” hadi ID halisi itolewe.
- Hakuna makadirio ya historia wala mfululizo wa demo unaotumika kama prediction halisi.
- Ikiwa server haitoi prediction, kitufe husema haipatikani badala ya kubuni namba.
- Kitufe huonyesha namba kwa sekunde 3.5, kama folda ya rejea.
- Hii inahusu mchezo wako wenye server hii tu; haitabiri matokeo ya Aviator kwenye tovuti nyingine.
- Kuonyesha multiplier kabla ya round kuanza huondoa usiri wa matokeo na kunaathiri hatari ya malipo ya mchezo wa pesa halisi.

## Kusasisha mradi uliopo
1. Weka msimbo wa ZIP hii kwenye mradi wako uliopo, ukiweka mazingira yako binafsi kama yalivyokuwa.
2. Kwenye SQL editor ya Supabase yako, endesha supabase/game-wallet.sql kutoka ZIP hii. Kwa mradi uliokwisha kusakinishwa, schema.sql haihitaji kuendeshwa tena.
3. Faili hiyo hutumia CREATE TABLE IF NOT EXISTS na CREATE OR REPLACE FUNCTION; haifuti rounds, dau, wallet au historia iliyopo. Endesha mara moja; imerudiwa pia kwenye vipimo bila kubadilisha prediction iliyohifadhiwa.
4. Deploy msimbo mpya baada ya SQL kusasishwa. Msimbo mpya unahitaji prediction kwenye taarifa za server.
5. Jaribu kwa dau la majaribio kwanza. Linganisha prediction ya round ijayo na multiplier ya crash ya round hiyo.

## Vipimo
- Vipimo 87 katika faili 20 vimepita.
- Ukaguzi wa TypeScript, lint na production build umepita.
- Vipimo vya SQL vimethibitisha multiplier iliyohifadhiwa kutumika katika round inayofuata, prediction ya COUNTDOWN/FLYING, ufikiaji wa anon/authenticated, na kurudia SQL bila kubadilisha namba iliyohifadhiwa.
- Ukaguzi wa kivinjari umetumia data za majaribio tu: ndege, cashout zote mbili, ombi lenye ID sahihi, simu 390×844, desktop, crash na countdown.
- Hakuna dau la pesa halisi, akaunti halisi, malipo halisi au server ya mwenye mchezo iliyojaribiwa.
- Faili za majaribio ya muda, node_modules na matokeo ya build hazimo ndani ya ZIP.

Maboresho ya SQL yamo kwenye ZIP lakini hayajaendeshwa kwenye server yako halisi. Malipo na akaunti havijabadilishwa; vitendo vya wallet bado vinathibitishwa na server.
