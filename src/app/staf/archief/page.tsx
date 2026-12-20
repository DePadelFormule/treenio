import Link from "next/link";
import { redirect } from "next/navigation";
import { getHuidigeGebruiker } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { PositieVoorkeur, Staf } from "@/lib/types/database";

interface TrainerStatus {
  naam: string;
  aantal: number; // aantal spelers waarvoor iets is ingevuld
  laatst: string | null; // ISO datum van laatste activiteit
}

// Per trainer samenvatten wie posities heeft ingevuld en wanneer. Alleen voor
// wie de conclusie mag zien (hoofdtrainer).
async function positieStatus(): Promise<TrainerStatus[]> {
  const supabase = await createClient();
  const [{ data: staf }, { data: voorkeuren }] = await Promise.all([
    supabase.from("staf").select("id, naam"),
    supabase.from("positie_voorkeuren").select("staf_id, speler_id, created_at"),
  ]);

  const spelersPer = new Map<string, Set<string>>();
  const laatstPer = new Map<string, string>();
  for (const v of (voorkeuren ?? []) as Pick<PositieVoorkeur, "staf_id" | "speler_id" | "created_at">[]) {
    if (!spelersPer.has(v.staf_id)) spelersPer.set(v.staf_id, new Set());
    spelersPer.get(v.staf_id)!.add(v.speler_id);
    const huidig = laatstPer.get(v.staf_id);
    if (!huidig || v.created_at > huidig) laatstPer.set(v.staf_id, v.created_at);
  }

  return ((staf ?? []) as Pick<Staf, "id" | "naam">[])
    .map((s) => ({
      naam: s.naam,
      aantal: spelersPer.get(s.id)?.size ?? 0,
      laatst: laatstPer.get(s.id) ?? null,
    }))
    .sort((a, b) => (b.laatst ?? "").localeCompare(a.laatst ?? ""));
}

// Archief: minder frequent gebruikte onderdelen bij elkaar, los van het
// weekoverzicht op het dashboard.
export default async function ArchiefPage() {
  const gebruiker = await getHuidigeGebruiker();
  if (!gebruiker) redirect("/login");
  if (gebruiker.rol !== "staf") redirect("/");

  const magAlles = gebruiker.staf?.mag_conclusie ?? false;
  const supabase = await createClient();

  const status = magAlles ? await positieStatus() : [];
  const grens = Date.now() - 3 * 24 * 60 * 60 * 1000; // "nieuw" = laatste 3 dagen
  const ingevuld = status.filter((s) => s.aantal > 0);

  let vragenlijstStatus: { ingevuld: number; totaal: number; nogNiet: string[] } | null = null;
  if (magAlles) {
    const [{ data: alleSpelers }, { data: antwoorden }] = await Promise.all([
      supabase.from("spelers").select("*"),
      supabase.from("vragenlijst_antwoorden").select("speler_id"),
    ]);
    const klaarIds = new Set(
      ((antwoorden ?? []) as { speler_id: string }[]).map((a) => a.speler_id),
    );
    const spelers = ((alleSpelers ?? []) as { id: string; naam: string; gast?: boolean }[])
      .filter((s) => !s.gast);
    if (spelers.length > 0) {
      vragenlijstStatus = {
        ingevuld: spelers.filter((s) => klaarIds.has(s.id)).length,
        totaal: spelers.length,
        nogNiet: spelers.filter((s) => !klaarIds.has(s.id)).map((s) => s.naam.split(" ")[0]),
      };
    }
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <Link href="/staf" className="text-sm text-neutral-500 hover:text-sparta hover:underline">
        ← Terug naar dashboard
      </Link>

      <h1 className="mt-4 mb-6 text-2xl font-bold text-sparta">Archief</h1>

      <div className="grid gap-4 sm:grid-cols-2">
        <Link
          href="/staf/spelsituaties"
          className="group rounded-xl border border-neutral-200 bg-white p-5 transition hover:border-sparta hover:shadow-sm"
        >
          <h2 className="text-lg font-semibold text-neutral-800 group-hover:text-sparta">
            Spelsituaties <span className="text-sparta">→</span>
          </h2>
          <p className="mt-1 text-sm text-neutral-500">Tactisch tekenbord: magneetjes slepen, animatie maken en afspelen.</p>
        </Link>

        <Link
          href="/staf/positietaken"
          className="group rounded-xl border border-neutral-200 bg-white p-5 transition hover:border-sparta hover:shadow-sm"
        >
          <h2 className="text-lg font-semibold text-neutral-800 group-hover:text-sparta">
            Taken per positie <span className="text-sparta">→</span>
          </h2>
          <p className="mt-1 text-sm text-neutral-500">Taken per positie (4-3-3) vastleggen en als printbare kaartjes uitdelen.</p>
        </Link>

        {magAlles && (
          <Link
            href="/staf/posities"
            className="group rounded-xl border border-neutral-200 bg-white p-5 transition hover:border-sparta hover:shadow-sm"
          >
            <h2 className="text-lg font-semibold text-neutral-800 group-hover:text-sparta">
              Positie-inventarisatie <span className="text-sparta">→</span>
            </h2>
            <p className="mt-1 text-sm text-neutral-500">Afgeronde inventarisatie: keuzes, uitkomst per speler en conclusie.</p>
          </Link>
        )}
      </div>

      {magAlles && ingevuld.length > 0 && (
        <div className="mt-4 rounded-xl border border-neutral-200 bg-white p-4">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="font-semibold text-neutral-800">Posities ingevuld</h2>
            <Link href="/staf/posities/overzicht" className="text-sm font-semibold text-sparta hover:underline">
              Bekijk keuzes →
            </Link>
          </div>
          <ul className="divide-y divide-neutral-100">
            {ingevuld.map((s) => {
              const nieuw = s.laatst != null && new Date(s.laatst).getTime() >= grens;
              return (
                <li key={s.naam} className="flex items-center justify-between py-1.5 text-sm">
                  <span className="flex items-center gap-2 text-neutral-700">
                    {s.naam}
                    {nieuw && (
                      <span className="rounded-full bg-sparta/10 px-2 py-0.5 text-xs font-semibold text-sparta">nieuw</span>
                    )}
                  </span>
                  <span className="text-neutral-400">
                    {s.aantal} {s.aantal === 1 ? "speler" : "spelers"}
                    {s.laatst && ` · ${new Date(s.laatst).toLocaleDateString("nl-NL", { day: "numeric", month: "short" })}`}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {vragenlijstStatus && (
        <div className="mt-4 rounded-xl border border-neutral-200 bg-white p-4">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="font-semibold text-neutral-800">Vragenlijst seizoensstart</h2>
            <Link href="/staf/vragenlijst/overzicht" className="text-sm font-semibold text-sparta hover:underline">
              Bekijk overzicht →
            </Link>
          </div>
          <p className="text-sm text-neutral-700">
            <span className="font-semibold">{vragenlijstStatus.ingevuld} van {vragenlijstStatus.totaal}</span> spelers hebben ingevuld.
            {vragenlijstStatus.nogNiet.length > 0 && (
              <span className="text-neutral-400"> Nog niet: {vragenlijstStatus.nogNiet.join(", ")}.</span>
            )}
          </p>
          <p className="mt-2 text-xs text-neutral-400">
            Delen met de spelersgroep: stuur ze het app-adres met <span className="font-mono">/vragenlijst</span> erachter.
            De antwoorden verschijnen per speler op de spelerskaart.
          </p>
        </div>
      )}
    </main>
  );
}
