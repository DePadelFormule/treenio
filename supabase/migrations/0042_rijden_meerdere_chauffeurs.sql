-- ============================================================================
-- Treenio — migratie 0042: rijden met meerdere chauffeurs per wedstrijd
-- ----------------------------------------------------------------------------
-- Rijden had tot nu toe één vaste chauffeur per wedstrijd, net als vlaggen.
-- In de praktijk zijn er 3 à 4 auto's nodig per wedstrijd. Rijden krijgt nu
-- één rij per (wedstrijd, speler) — elke speler los aan te vinken als
-- chauffeur voor die wedstrijd. Vlaggen blijft ongewijzigd (één speler).
-- De bestaande "rijden"-rijen (oude, enkelvoudige toewijzing) worden gewist;
-- de app genereert ze bij het eerstvolgende bezoek opnieuw, nu per speler.
-- ============================================================================

delete from public.diensten where type = 'rijden';

alter table public.diensten drop constraint if exists diensten_type_wedstrijd_id_key;
alter table public.diensten add constraint diensten_type_wedstrijd_id_speler_id_key unique (type, wedstrijd_id, speler_id);

notify pgrst, 'reload schema';
