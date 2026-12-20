-- ============================================================================
-- Treenio — migratie 0040: Academy en Lessen (module) opruimen
-- ----------------------------------------------------------------------------
-- Academy en Lesvoorbereiding/Lessenarchief zijn uit de app verwijderd
-- (migraties 0026, 0035 en eerder). Nu ook de database-tabellen en functies
-- droppen — onomkeerbaar, draai dit alleen als je zeker weet dat de inhoud
-- niet meer nodig is.
-- ============================================================================

drop function if exists public.academy_quiz_afronden(uuid, uuid, jsonb);
drop function if exists public.academy_spelers_voor_quiz(uuid);
drop function if exists public.academy_quiz_vragen(uuid);

drop table if exists public.academy_quiz_resultaten cascade;
drop table if exists public.academy_quizvragen cascade;
drop table if exists public.academy_secties cascade;
drop table if exists public.academy_hoofdstukken cascade;

drop table if exists public.lessen cascade;

notify pgrst, 'reload schema';
