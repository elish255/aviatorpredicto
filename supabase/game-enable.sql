-- Run ONLY after game-wallet.sql, successful testing with a controlled account,
-- review of game rules/local regulatory requirements, and a database backup.
-- This enables NEW real-wallet stakes. It does not import any browser balance.
update public.aviator_config set enabled = true where id = 1;
-- To pause new stakes (cashout/refund/automatic settlement remain available):
-- update public.aviator_config set enabled = false where id = 1;
