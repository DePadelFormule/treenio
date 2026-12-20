// Datum van vandaag in Nederlandse tijd, YYYY-MM-DD — zelfde patroon als
// elders in de app (trainingen-pagina, faseoverzicht).
export function vandaagIso(): string {
  return new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Amsterdam" });
}

// Maandag t/m zondag van de week waarin `iso` valt.
function weekBereik(iso: string): { van: string; tot: string } {
  const d = new Date(`${iso}T12:00:00`); // 12:00 om DST-randgevallen te vermijden
  const dag = d.getDay(); // 0 = zondag
  const sindsMaandag = dag === 0 ? 6 : dag - 1;
  const maandag = new Date(d);
  maandag.setDate(d.getDate() - sindsMaandag);
  const zondag = new Date(maandag);
  zondag.setDate(maandag.getDate() + 6);
  const fmt = (x: Date) => x.toISOString().slice(0, 10);
  return { van: fmt(maandag), tot: fmt(zondag) };
}

export interface TrainingKort {
  id: string;
  datum: string;
}

export interface WedstrijdKort {
  id: string;
  datum: string;
  tegenstander: string;
  tijd: string | null;
}

export interface GeblesseerdeSpeler {
  id: string;
  naam: string;
  blessure_notitie: string | null;
}

export interface OpenWedstrijd {
  id: string;
  datum: string;
  tegenstander: string;
  mistUitslag: boolean;
  mistVerslag: boolean;
}

export interface MateriaaldienstRegel {
  datum: string;
  omschrijving: string; // "Training" of "Wedstrijd vs. X"
  speler1: string;
  speler2: string;
}

export interface Weekoverzicht {
  eerstvolgendeTraining: TrainingKort | null;
  eerstvolgendeWedstrijd: WedstrijdKort | null;
  geblesseerd: GeblesseerdeSpeler[];
  openWedstrijden: OpenWedstrijd[];
  materiaaldienstDezeWeek: MateriaaldienstRegel[];
  trainingVandaagId: string | null;
  wedstrijdVandaagId: string | null;
}

export async function haalWeekoverzicht(supabase: any): Promise<Weekoverzicht> {
  const vandaag = vandaagIso();
  const { van, tot } = weekBereik(vandaag);

  const [
    { data: trainingenData },
    { data: wedstrijdenData },
    { data: spelersData },
    { data: verslagenData },
    { data: sessiesData },
  ] = await Promise.all([
    supabase.from("trainingen").select("id, datum").order("datum", { ascending: true }),
    supabase.from("wedstrijden").select("id, datum, tegenstander, uitslag, tijd").order("datum", { ascending: true }),
    supabase.from("spelers").select("id, naam, beschikbaarheid, blessure_notitie, gast"),
    supabase.from("wedstrijd_verslag").select("wedstrijd_id"),
    supabase.from("materiaaldienst_sessies").select("training_id, wedstrijd_id, volgorde, speler_1_id, speler_2_id"),
  ]);

  const trainingen = (trainingenData ?? []) as TrainingKort[];
  const wedstrijden = (wedstrijdenData ?? []) as (WedstrijdKort & { uitslag: string | null })[];
  const spelers = (spelersData ?? []) as { id: string; naam: string; beschikbaarheid: string; blessure_notitie: string | null; gast?: boolean }[];
  const verslagIds = new Set(((verslagenData ?? []) as { wedstrijd_id: string }[]).map((v) => v.wedstrijd_id));

  const eerstvolgendeTraining = trainingen.find((t) => t.datum >= vandaag) ?? null;
  const eerstvolgendeWedstrijd = wedstrijden.find((w) => w.datum >= vandaag) ?? null;

  const geblesseerd = spelers
    .filter((s) => !s.gast && s.beschikbaarheid === "geblesseerd")
    .map((s) => ({ id: s.id, naam: s.naam, blessure_notitie: s.blessure_notitie }))
    .sort((a, b) => a.naam.localeCompare(b.naam));

  // Gespeelde wedstrijden (datum voorbij) zonder uitslag en/of zonder verslag.
  // Laatste 6 om het overzichtelijk te houden.
  const openWedstrijden = wedstrijden
    .filter((w) => w.datum < vandaag && (!w.uitslag || !verslagIds.has(w.id)))
    .sort((a, b) => b.datum.localeCompare(a.datum))
    .slice(0, 6)
    .map((w) => ({
      id: w.id,
      datum: w.datum,
      tegenstander: w.tegenstander,
      mistUitslag: !w.uitslag,
      mistVerslag: !verslagIds.has(w.id),
    }));

  // Materiaaldienst van deze week: sessies gekoppeld aan trainingen/
  // wedstrijden met een datum binnen maandag-zondag.
  const spelerNaam = new Map(spelers.map((s) => [s.id, s.naam]));
  const trainingDatum = new Map(trainingen.map((t) => [t.id, t.datum]));
  const wedstrijdInfo = new Map(wedstrijden.map((w) => [w.id, w]));
  const sessies = (sessiesData ?? []) as {
    training_id: string | null;
    wedstrijd_id: string | null;
    volgorde: number;
    speler_1_id: string;
    speler_2_id: string;
  }[];

  const materiaaldienstDezeWeek: MateriaaldienstRegel[] = [];
  for (const sessie of sessies) {
    let datum: string | null = null;
    let omschrijving = "";
    if (sessie.training_id) {
      datum = trainingDatum.get(sessie.training_id) ?? null;
      omschrijving = "Training";
    } else if (sessie.wedstrijd_id) {
      const w = wedstrijdInfo.get(sessie.wedstrijd_id);
      datum = w?.datum ?? null;
      omschrijving = w ? `Wedstrijd vs. ${w.tegenstander}` : "Wedstrijd";
    }
    if (!datum || datum < van || datum > tot) continue;
    materiaaldienstDezeWeek.push({
      datum,
      omschrijving,
      speler1: spelerNaam.get(sessie.speler_1_id) ?? "?",
      speler2: spelerNaam.get(sessie.speler_2_id) ?? "?",
    });
  }
  materiaaldienstDezeWeek.sort((a, b) => a.datum.localeCompare(b.datum));

  return {
    eerstvolgendeTraining,
    eerstvolgendeWedstrijd,
    geblesseerd,
    openWedstrijden,
    materiaaldienstDezeWeek,
    trainingVandaagId: trainingen.find((t) => t.datum === vandaag)?.id ?? null,
    wedstrijdVandaagId: wedstrijden.find((w) => w.datum === vandaag)?.id ?? null,
  };
}
