-- ============================================================
-- FIX RLS — roda no SQL Editor depois do schema.sql e seed.sql
-- O app vanilla JS não tem login (Supabase Auth), então toda
-- requisição chega como "anon", não "authenticated". As policies
-- originais bloqueavam isso sem querer. Aqui trocamos para liberar
-- leitura/escrita tanto pro papel anon quanto authenticated —
-- a proteção real continua sendo a publishable key + você não
-- divulgar o link do app publicamente.
-- ============================================================

drop policy if exists "authenticated read/write players" on players;
drop policy if exists "authenticated read/write matches" on matches;
drop policy if exists "authenticated read/write match_lineup" on match_lineup;
drop policy if exists "authenticated read/write goals" on goals;
drop policy if exists "authenticated read/write cards" on cards;
drop policy if exists "authenticated read/write player_ratings" on player_ratings;
drop policy if exists "authenticated read/write mvp_votes" on mvp_votes;
drop policy if exists "authenticated read/write financial_records" on financial_records;

create policy "anon read/write players" on players
  for all using (true) with check (true);
create policy "anon read/write matches" on matches
  for all using (true) with check (true);
create policy "anon read/write match_lineup" on match_lineup
  for all using (true) with check (true);
create policy "anon read/write goals" on goals
  for all using (true) with check (true);
create policy "anon read/write cards" on cards
  for all using (true) with check (true);
create policy "anon read/write player_ratings" on player_ratings
  for all using (true) with check (true);
create policy "anon read/write mvp_votes" on mvp_votes
  for all using (true) with check (true);
create policy "anon read/write financial_records" on financial_records
  for all using (true) with check (true);
