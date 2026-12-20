import Link from "next/link";
import { redirect } from "next/navigation";
import { getHuidigeGebruiker } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { genereerMateriaaldienst, genereerDiensten } from "./actions";
import { MateriaaldienstLijst, type MateriaaldienstRij, type SpelerOptie } from "@/components/MateriaaldienstLijst";
import { DienstLijst, type DienstRij } from "@/components/DienstLijst";
import { WedstrijdKiezer, RijdenLijst, type RijdenWedstrijdOptie, type RijdenSpelerRij } from "@/components/RijdenLijst";
import type { MateriaaldienstSessie, Training, Wedstrijd, Speler, Dienst, DienstType } from "@/lib/types/database";

const DAGEN = ["zo", "ma", "di", "wo", "do", "vr", "za"];
const MAANDEN = [
  "januari", "februari", "maart", "april", "mei", "juni",
  "juli", "augustus", "september", "oktober", "november", "december",
];

function label(datum: string) {
  const d = new Date(`${datum}T12:00:00`);
  return `${DAGEN[d.getDay()]} ${d.getDate()} ${MAANDEN[d.getMonth()]}`;
}

const TABS = [
  { key: "materiaal", titel: "Materiaal" },
  { key: "rijden", titel: "🚗 Rijden" },
  { key: "vlaggen", titel: "🚩 Vlaggen" },
] as const;

export default async function MateriaaldienstPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; wedstrijd?: string }>;
}) {
  const gebruiker = await getHuidigeGebruiker();
  if (!gebruiker) redirect("/login");
  if (gebruiker.rol !== "staf") redirect("/");

  const { tab: tabParam, wedstrijd: wedstrijdParam } = await searchParams;
  const tab = TABS.some((t) => t.key === tabParam) ? tabParam! : "materiaal";

  await Promise.all([genereerMateriaaldienst(), genereerDiensten("rijden"), genereerDiensten("vlaggen")]);

  const supabase = await createClient();
  const [{ data: sessies }, { data: trainingen }, { data: wedstrijden }, { data: spelers }, { data: diensten }] =
    await Promise.all([
      supabase.from("materiaaldienst_sessies").select("*").order("volgorde", { ascending: true }),
      supabase.from("trainingen").select("id, datum"),
      supabase.from("wedstrijden").select("id, datum, tegenstander"),
      supabase.from("spelers").select("id, naam, gast").order("naam", { ascending: true }),
      supabase.from("diensten").select("*"),
    ]);

  const trainingMap = new Map(((trainingen ?? []) as Pick<Training, "id" | "datum">[]).map((t) => [t.id, t]));
  const wedstrijdMap = new Map(
    ((wedstrijden ?? []) as Pick<Wedstrijd, "id" | "datum" | "tegenstander">[]).map((w) => [w.id, w]),
  );
  const alleSpelers = ((spelers ?? []) as (Pick<Speler, "id" | "naam"> & { gast?: boolean | null })[]).filter((s) => !s.gast);
  const spelerOpties: SpelerOptie[] = alleSpelers.map((s) => ({ id: s.id, naam: s.naam }));

  const vandaag = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Amsterdam" });

  const rows: MateriaaldienstRij[] = ((sessies ?? []) as MateriaaldienstSessie[])
    .map((s) => {
      const training = s.training_id ? trainingMap.get(s.training_id) : null;
      const wedstrijd = s.wedstrijd_id ? wedstrijdMap.get(s.wedstrijd_id) : null;
      const datum = training?.datum ?? wedstrijd?.datum;
      if (!datum) return null;
      return {
        id: s.id,
        datum,
        label: label(datum),
        soort: training ? "Training" : `Wedstrijd · ${wedstrijd?.tegenstander ?? "?"}`,
        vandaag: datum === vandaag,
        verleden: datum < vandaag,
        speler1Id: s.speler_1_id,
        speler2Id: s.speler_2_id,
        speler1Halen: s.speler_1_halen,
        speler1Opruimen: s.speler_1_opruimen,
        speler2Halen: s.speler_2_halen,
        speler2Opruimen: s.speler_2_opruimen,
      };
    })
    .filter((r): r is MateriaaldienstRij & { datum: string } => r !== null)
    .sort((a, b) => a.datum.localeCompare(b.datum));

  function dienstRijen(type: DienstType): DienstRij[] {
    return ((diensten ?? []) as Dienst[])
      .filter((d) => d.type === type)
      .map((d) => {
        const wedstrijd = wedstrijdMap.get(d.wedstrijd_id);
        if (!wedstrijd) return null;
        return {
          id: d.id,
          label: label(wedstrijd.datum),
          tegenstander: wedstrijd.tegenstander,
          vandaag: wedstrijd.datum === vandaag,
          verleden: wedstrijd.datum < vandaag,
          spelerId: d.speler_id,
          gedaan: d.gedaan,
          datum: wedstrijd.datum,
        };
      })
      .filter((r): r is DienstRij & { datum: string } => r !== null)
      .sort((a, b) => a.datum.localeCompare(b.datum));
  }

  const alleWedstrijden = Array.from(wedstrijdMap.values()).sort((a, b) => a.datum.localeCompare(b.datum));
  const wedstrijdOpties: RijdenWedstrijdOptie[] = alleWedstrijden.map((w) => ({
    id: w.id,
    label: `${label(w.datum)} · vs. ${w.tegenstander}`,
  }));
  const eerstvolgende = alleWedstrijden.find((w) => w.datum >= vandaag) ?? alleWedstrijden[alleWedstrijden.length - 1];
  const geselecteerdeWedstrijdId =
    wedstrijdParam && alleWedstrijden.some((w) => w.id === wedstrijdParam) ? wedstrijdParam : eerstvolgende?.id;

  const rijdenRows: RijdenSpelerRij[] = ((diensten ?? []) as Dienst[])
    .filter((d) => d.type === "rijden" && d.wedstrijd_id === geselecteerdeWedstrijdId)
    .map((d) => ({
      dienstId: d.id,
      naam: alleSpelers.find((s) => s.id === d.speler_id)?.naam ?? "?",
      rijdt: d.gedaan,
    }))
    .sort((a, b) => a.naam.localeCompare(b.naam, "nl"));

  return (
    <main className="mx-auto max-w-2xl px-4 py-8">
      <Link href="/staf" className="text-sm text-neutral-500 hover:text-sparta hover:underline">
        ← Terug naar dashboard
      </Link>

      <h1 className="mt-4 mb-2 text-2xl font-bold text-sparta">Diensten</h1>

      <div className="mb-6 flex flex-wrap gap-2">
        {TABS.map((t) => (
          <Link
            key={t.key}
            href={`/staf/materiaaldienst?tab=${t.key}`}
            className={`rounded-lg px-3 py-1.5 text-sm font-semibold ${
              tab === t.key ? "bg-sparta text-white" : "bg-neutral-100 text-neutral-600 hover:bg-neutral-200"
            }`}
          >
            {t.titel}
          </Link>
        ))}
      </div>

      {tab === "materiaal" && (
        <>
          <p className="mb-6 text-sm text-neutral-500">
            Per training en wedstrijd een duo dat de materialen verzorgt: los aanvinken wie ze heeft
            gehaald en wie ze heeft opgeruimd — dat kan per speler apart, bijvoorbeeld als iemand
            eerder wegging. Met het keuzemenu kies je een andere speler als ze onderling ruilen.
          </p>
          {rows.length > 0 ? (
            <MateriaaldienstLijst rows={rows} spelers={spelerOpties} />
          ) : (
            <p className="rounded-xl border border-dashed border-neutral-300 p-6 text-center text-sm text-neutral-400">
              Nog geen trainingen of wedstrijden om een dienst voor in te delen.
            </p>
          )}
        </>
      )}

      {tab === "rijden" && (
        <>
          <p className="mb-4 text-sm text-neutral-500">
            Kies een wedstrijd en vink per speler aan wie er die wedstrijd rijdt — er mogen
            meerdere auto&apos;s aangevinkt worden.
          </p>
          {wedstrijdOpties.length > 0 && geselecteerdeWedstrijdId ? (
            <>
              <WedstrijdKiezer wedstrijden={wedstrijdOpties} geselecteerd={geselecteerdeWedstrijdId} />
              <RijdenLijst rows={rijdenRows} />
            </>
          ) : (
            <p className="rounded-xl border border-dashed border-neutral-300 p-6 text-center text-sm text-neutral-400">
              Nog geen wedstrijden om voor in te delen.
            </p>
          )}
        </>
      )}

      {tab === "vlaggen" && (
        <>
          <p className="mb-6 text-sm text-neutral-500">
            Per wedstrijd één speler die vlagt. Klik op de vlag zodra het geregeld is.
          </p>
          {dienstRijen("vlaggen").length > 0 ? (
            <DienstLijst rows={dienstRijen("vlaggen")} spelers={spelerOpties} icoon="🚩" />
          ) : (
            <p className="rounded-xl border border-dashed border-neutral-300 p-6 text-center text-sm text-neutral-400">
              Nog geen wedstrijden om voor in te delen.
            </p>
          )}
        </>
      )}
    </main>
  );
}
