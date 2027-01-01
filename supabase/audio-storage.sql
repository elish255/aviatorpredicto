-- Run once in the SAME Supabase project as schema.sql. Safe to rerun.
-- Public reads are intentional: the game loads these non-sensitive audio files.
-- No anon/authenticated write policies are created; only the authenticated
-- admin server handler uploads using its server-only service-role client.
begin;
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('aviator-sounds', 'aviator-sounds', true, 2097152, array['audio/mpeg', 'audio/wav', 'audio/ogg'])
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;
commit;
