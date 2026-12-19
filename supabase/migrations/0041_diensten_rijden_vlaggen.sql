-- ============================================================================
-- Treenio — migratie 0041: diensten rijden en vlaggen
-- ----------------------------------------------------------------------------
-- Generieke diensten-tabel naast materiaaldienst_sessies: één speler per
-- wedstrijd per type ("rijden" of "vlaggen"), simpel aan te vinken als
-- gedaan. Staf-only.
-- ============================================================================

create table if not exists public.diensten (
  id            uuid primary key default gen_random_uuid(),
  type          text not null check (type in ('rijden', 'vlaggen')),
  wedstrijd_id  uuid not null references public.wedstrijden (id) on delete cascade,
  speler_id     uuid not null references public.spelers (id),
  gedaan        boolean not null default false,
  created_at    timestamptz not null default now(),
  unique (type, wedstrijd_id)
);

alter table public.diensten enable row level security;

create policy "diensten_select_staf"
  on public.diensten for select to authenticated using (public.is_staf());
create policy "diensten_insert_staf"
  on public.diensten for insert to authenticated with check (public.is_staf());
create policy "diensten_update_staf"
  on public.diensten for update to authenticated
  using (public.is_staf()) with check (public.is_staf());
create policy "diensten_delete_staf"
  on public.diensten for delete to authenticated using (public.is_staf());

notify pgrst, 'reload schema';
