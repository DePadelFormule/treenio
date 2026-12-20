import Link from "next/link";
import { redirect } from "next/navigation";
import { getHuidigeGebruiker } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { nieuweWedstrijd, verwijderWedstrijd } from "./actions";
import { PlakProgramma } from "@/components/PlakProgramma";
import { VerwijderKnop } from "@/components/VerwijderKnop";
import { WedstrijdTypeKiezer } from "@/components/WedstrijdTypeKiezer";
import { WedstrijdTijdInput } from "@/components/WedstrijdTijdInput";
import { WedstrijdFaseKiezer } from "@/components/WedstrijdFaseKiezer";
import { WedstrijdUitslagInput } from "@/components/WedstrijdUitslagInput";
import type { Wedstrijd } from "@/lib/types/database";

const DAGEN = ["zo", "ma", "di", "wo", "do", "vr", "za"];
const MAANDEN = [
  "jan", "feb", "mrt", "apr", "mei", "jun",
  "jul", "aug", "sep", "okt", "nov", "dec",
];

function datumLabel(iso: string): string {
  const d = new Date(`${iso}T12:00:00`);
  return `${DAGEN[d.getDay()]} ${d.getDate()} ${MAANDEN[d.getMonth()]}`;
}

interface Stand {
  gespeeld: number;
  gewonnen: number;
  gelijk: number;
  verloren: number;
  voor: number;
  tegen: number;
  punten: number;
}

// Ons eigen seizoensrecord uit de ingevulde competitie-uitslagen (3-1-0). Geen
// ranglijst van de hele poule — die cijfers van andere teams hebben we niet.
function berekenStand(wedstrijden: Wedstrijd[]): Stand {
  const stand: Stand = { gespeeld: 0, gewonnen: 0, gelijk: 0, verloren: 0, voor: 0, tegen: 0, punten: 0 };
  for (const w of wedstrijden) {
    if (w.type !== "competitie" && w.type != null) continue;
    const m = w.uitslag?.match(/^(\d{1,2})-(\d{1,2})$/);
    if (!m) continue;
    const voor = Number(m[1]);
    const tegen = Number(m[2]);
    stand.gespeeld++;
    stand.voor += voor;
    stand.tegen += tegen;
    if (voor > tegen) {
      stand.gewonnen++;
      stand.punten += 3;
    } else if (voor === tegen) {
      stand.gelijk++;
      stand.punten += 1;
    } else {
      stand.verloren++;
    }
  }
  return stand;
}

const TABS = [
  { key: "programma", titel: "Programma" },
  { key: "uitslagen", titel: "Uitslagen" },
] as const;

function StandCel({ label, waarde, kleur }: { label: string; waarde: string | number; kleur?: string }) {
  return (
    <div className="rounded-lg bg-neutral-50 px-2 py-2.5">
      <p className={`text-base font-semibold tabular-nums text-neutral-800 ${kleur ?? ""}`}>{waarde}</p>
      <p className="mt-0.5 text-[11px] uppercase tracking-wide text-neutral-400">{label}</p>
    </div>
  );
}

export default async function WedstrijdenPage({
  searchParams,
}: {
  searchParams: Promise<{ fase?: string; tab?: string }>;
}) {
  const gebruiker = await getHuidigeGebruiker();
  if (!gebruiker) redirect("/login");
  if (gebruiker.rol !== "staf") redirect("/");

  const { fase: faseParam, tab: tabParam } = await searchParams;
  const tab = TABS.some((t) => t.key === tabParam) ? tabParam! : "programma";

  const supabase = await createClient();
  const { data: alleWedstrijden } = await supabase
    .from("wedstrijden")
    .select("*")
    .order("datum", { ascending: true });

  const alle = (alleWedstrijden ?? []) as Wedstrijd[];
  const faseOpties = [...new Set(alle.map((w) => w.fase).filter((f): f is number => f != null))].sort((a, b) => a - b);
  const volgendeFase = (faseOpties.at(-1) ?? 0) + 1;

  const faseFilter = faseParam && /^\d+$/.test(faseParam) ? Number(faseParam) : null;
  const gefilterd = faseFilter != null ? alle.filter((w) => w.fase === faseFilter) : alle;

  const vandaag = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Amsterdam" });
  const programma = gefilterd.filter((w) => w.datum >= vandaag).sort((a, b) => a.datum.localeCompare(b.datum));
  const uitslagen = gefilterd.filter((w) => w.datum < vandaag).sort((a, b) => b.datum.localeCompare(a.datum));
  const wedstrijden = tab === "programma" ? programma : uitslagen;
  const stand = berekenStand(gefilterd);

  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <Link href="/staf" className="text-sm text-neutral-500 hover:text-sparta hover:underline">
        ← Terug naar dashboard
      </Link>

      <div className="mt-4 mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-sparta">Wedstrijden</h1>
        <Link href="/staf/opstelling-formulier" className="text-sm font-semibold text-sparta hover:underline">
          📝 Leeg opstellingsformulier
        </Link>
      </div>

      {/* Programma/uitslagen-tabs, zoals bij voetbal.nl */}
      <div className="mb-5 flex gap-2">
        {TABS.map((t) => (
          <Link
            key={t.key}
            href={`/staf/wedstrijden?tab=${t.key}${faseFilter != null ? `&fase=${faseFilter}` : ""}`}
            className={`rounded-lg px-4 py-2 text-sm font-semibold ${
              tab === t.key ? "bg-sparta text-white" : "bg-neutral-100 text-neutral-600 hover:bg-neutral-200"
            }`}
          >
            {t.titel}
            {t.key === "programma" && programma.length > 0 && ` (${programma.length})`}
          </Link>
        ))}
      </div>

      {/* Stand: eigen seizoensrecord uit de ingevulde competitie-uitslagen. */}
      {stand.gespeeld > 0 && (
        <div className="mb-5 rounded-xl border border-neutral-200 bg-white p-4">
          <div className="mb-3 flex items-center justify-between">
            <p className="text-sm font-semibold text-neutral-700">
              Stand{faseFilter != null ? ` · fase ${faseFilter}` : ""}
            </p>
            <p className="text-xs text-neutral-400">Alleen competitiewedstrijden met een uitslag</p>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center sm:grid-cols-6">
            <StandCel label="Gespeeld" waarde={stand.gespeeld} />
            <StandCel label="Gewonnen" waarde={stand.gewonnen} kleur="text-green-600" />
            <StandCel label="Gelijk" waarde={stand.gelijk} kleur="text-neutral-500" />
            <StandCel label="Verloren" waarde={stand.verloren} kleur="text-red-600" />
            <StandCel
              label="Doelsaldo"
              waarde={`${stand.voor}-${stand.tegen} (${stand.voor - stand.tegen >= 0 ? "+" : ""}${stand.voor - stand.tegen})`}
            />
            <StandCel label="Punten" waarde={stand.punten} kleur="font-bold text-sparta" />
          </div>
        </div>
      )}

      {/* Fase-filter */}
      {faseOpties.length > 0 && (
        <div className="mb-5 flex flex-wrap items-center gap-2">
          <Link
            href={`/staf/wedstrijden?tab=${tab}`}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
              faseFilter == null ? "bg-sparta text-white" : "bg-neutral-100 text-neutral-600 hover:bg-neutral-200"
            }`}
          >
            Alle fases
          </Link>
          {faseOpties.map((f) => (
            <Link
              key={f}
              href={`/staf/wedstrijden?tab=${tab}&fase=${f}`}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                faseFilter === f ? "bg-sparta text-white" : "bg-neutral-100 text-neutral-600 hover:bg-neutral-200"
              }`}
            >
              Fase {f}
            </Link>
          ))}
        </div>
      )}

      <ul className="mb-6 space-y-2">
        {wedstrijden.map((w) => {
          const m = tab === "uitslagen" ? w.uitslag?.match(/^(\d{1,2})-(\d{1,2})$/) : null;
          const randKleur = !m
            ? "border-l-neutral-200"
            : Number(m[1]) > Number(m[2])
              ? "border-l-green-400"
              : Number(m[1]) < Number(m[2])
                ? "border-l-red-400"
                : "border-l-neutral-300";
          return (
          <li key={w.id} className={`flex flex-col gap-3 rounded-xl border border-neutral-200 ${tab === "uitslagen" ? `border-l-4 ${randKleur}` : ""} bg-white p-4 sm:flex-row sm:items-center sm:justify-between`}>
            <div className="flex min-w-0 items-center gap-3">
              <div className="w-14 shrink-0 text-center">
                <p className="text-xs font-semibold uppercase text-neutral-400">{datumLabel(w.datum)}</p>
                {w.tijd && tab === "programma" && <p className="text-xs text-neutral-400">{w.tijd}</p>}
              </div>
              <div className="min-w-0">
                <p className="truncate font-medium text-neutral-800">{w.tegenstander}</p>
                <span className="mt-1 flex flex-wrap items-center gap-2">
                  {tab === "programma" && <WedstrijdTijdInput id={w.id} begin={w.tijd ?? ""} />}
                  {tab === "uitslagen" && <WedstrijdUitslagInput id={w.id} begin={w.uitslag ?? ""} />}
                  <WedstrijdTypeKiezer id={w.id} begin={w.type ?? "competitie"} />
                  <WedstrijdFaseKiezer id={w.id} begin={w.fase ?? null} faseOpties={faseOpties} />
                </span>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                href={`/staf/wedstrijd/${w.id}/opstelling`}
                className="rounded-lg border border-sparta px-3 py-1.5 text-sm font-semibold text-sparta hover:bg-sparta hover:text-white"
              >
                Opstelling
              </Link>
              <Link
                href={`/staf/wedstrijd/${w.id}/verslag`}
                className={`rounded-lg border px-3 py-1.5 text-sm font-semibold ${
                  tab === "uitslagen" && !w.uitslag
                    ? "border-amber-400 text-amber-700 hover:bg-amber-50"
                    : "border-neutral-300 text-neutral-600 hover:border-sparta hover:text-sparta"
                }`}
              >
                Verslag
              </Link>
              <Link
                href={`/staf/wedstrijd/${w.id}/live`}
                className="rounded-lg bg-sparta px-3 py-1.5 text-sm font-semibold text-white hover:bg-sparta-dark"
              >
                Live →
              </Link>
              <VerwijderKnop
                action={verwijderWedstrijd}
                id={w.id}
                bevestig={`Wedstrijd tegen ${w.tegenstander} verwijderen? Ook de opstelling en alle genoteerde events gaan weg.`}
              />
            </div>
          </li>
          );
        })}
      </ul>

      {wedstrijden.length === 0 && (
        <p className="mb-6 rounded-xl border border-dashed border-neutral-300 p-6 text-center text-sm text-neutral-400">
          {tab === "programma" ? "Geen geplande wedstrijden." : "Nog geen gespeelde wedstrijden."}
          {faseFilter != null && " (in deze fase)"}
        </p>
      )}

      {/* Beheer: programma plakken en handmatig toevoegen */}
      <details className="rounded-xl border border-neutral-200 bg-white p-4">
        <summary className="cursor-pointer select-none text-sm font-semibold text-sparta">
          + Wedstrijd toevoegen
        </summary>
        <form action={nieuweWedstrijd} className="mt-3 grid gap-3 sm:grid-cols-[auto_1fr_auto_auto_auto_auto_auto]">
          <input type="date" name="datum" required className="rounded-lg border border-neutral-300 px-2 py-1.5 text-sm" />
          <input type="text" name="tegenstander" placeholder="Tegenstander" required className="rounded-lg border border-neutral-300 px-2 py-1.5 text-sm" />
          <input type="time" name="tijd" title="Aanvangstijd" className="rounded-lg border border-neutral-300 px-2 py-1.5 text-sm" />
          <input type="text" name="uitslag" placeholder="Uitslag (bijv. 3-1)" className="rounded-lg border border-neutral-300 px-2 py-1.5 text-sm" />
          <input type="number" name="fase" min={1} defaultValue={volgendeFase} title="Fase" className="w-20 rounded-lg border border-neutral-300 px-2 py-1.5 text-sm" />
          <select name="type" defaultValue="competitie" className="rounded-lg border border-neutral-300 px-2 py-1.5 text-sm">
            <option value="competitie">Competitie</option>
            <option value="beker">Beker</option>
            <option value="vriendschappelijk">Vriendschappelijk</option>
          </select>
          <button type="submit" className="rounded-lg bg-sparta px-4 py-1.5 text-sm font-semibold text-white hover:bg-sparta-dark">
            Toevoegen
          </button>
        </form>
      </details>

      <div className="mt-3">
        <PlakProgramma volgendeFase={volgendeFase} />
      </div>
    </main>
  );
}
