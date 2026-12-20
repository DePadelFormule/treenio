import Link from "next/link";
import { redirect } from "next/navigation";
import { getHuidigeGebruiker } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { SignOutButton } from "@/components/SignOutButton";
import { haalWeekoverzicht } from "@/lib/weekoverzicht";

function datumLang(iso: string): string {
  return new Date(`${iso}T12:00:00`).toLocaleDateString("nl-NL", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}

function datumKort(iso: string): string {
  return new Date(`${iso}T12:00:00`).toLocaleDateString("nl-NL", { day: "numeric", month: "short" });
}

// Staf-dashboard: weekoverzicht in plaats van een menu (de volledige
// navigatie zit in de zijbalk/onderbalk).
export default async function StafPage() {
  const gebruiker = await getHuidigeGebruiker();
  if (!gebruiker) redirect("/login");
  if (gebruiker.rol !== "staf") redirect("/");

  const supabase = await createClient();
  const week = await haalWeekoverzicht(supabase);

  return (
    <main className="mx-auto max-w-4xl px-4 py-8">
      <header className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-sparta">Treenio</h1>
          <p className="text-sm text-neutral-400">
            Nivo Sparta JO17-2 · {gebruiker.staf?.naam}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/staf/account"
            className="hidden rounded-lg border border-navy-700 px-3 py-1.5 text-sm font-medium text-neutral-300 transition hover:bg-navy-800 sm:inline-block"
          >
            Mijn account
          </Link>
          <SignOutButton className="hidden rounded-lg border border-navy-700 px-3 py-1.5 text-sm font-medium text-neutral-300 transition hover:bg-navy-800 sm:inline-block" />
        </div>
      </header>

      {/* Snelknoppen — alleen als er vandaag iets te doen is */}
      {(week.trainingVandaagId || week.wedstrijdVandaagId) && (
        <div className="mb-6 flex flex-wrap gap-3">
          {week.trainingVandaagId && (
            <Link
              href={`/staf/training/${week.trainingVandaagId}`}
              className="rounded-xl bg-sparta px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-sparta-dark"
            >
              🏃 Opkomst vandaag
            </Link>
          )}
          {week.wedstrijdVandaagId && (
            <Link
              href={`/staf/wedstrijd/${week.wedstrijdVandaagId}/live`}
              className="rounded-xl bg-sparta px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-sparta-dark"
            >
              ⚽ Live wedstrijd
            </Link>
          )}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        {/* Eerstvolgende training */}
        <div className="rounded-xl border border-neutral-200 bg-white p-4">
          <h2 className="mb-1 text-sm font-semibold uppercase tracking-wide text-neutral-400">Eerstvolgende training</h2>
          {week.eerstvolgendeTraining ? (
            <Link href={`/staf/training/${week.eerstvolgendeTraining.id}`} className="font-semibold text-neutral-800 hover:text-sparta">
              {datumLang(week.eerstvolgendeTraining.datum)}
            </Link>
          ) : (
            <p className="text-sm text-neutral-400">Nog geen training gepland.</p>
          )}
        </div>

        {/* Eerstvolgende wedstrijd */}
        <div className="rounded-xl border border-neutral-200 bg-white p-4">
          <h2 className="mb-1 text-sm font-semibold uppercase tracking-wide text-neutral-400">Eerstvolgende wedstrijd</h2>
          {week.eerstvolgendeWedstrijd ? (
            <Link href={`/staf/wedstrijd/${week.eerstvolgendeWedstrijd.id}/opstelling`} className="font-semibold text-neutral-800 hover:text-sparta">
              {datumLang(week.eerstvolgendeWedstrijd.datum)} · {week.eerstvolgendeWedstrijd.tegenstander}
              {week.eerstvolgendeWedstrijd.tijd && ` (${week.eerstvolgendeWedstrijd.tijd})`}
            </Link>
          ) : (
            <p className="text-sm text-neutral-400">Nog geen wedstrijd gepland.</p>
          )}
        </div>

        {/* Geblesseerde spelers */}
        <div className="rounded-xl border border-neutral-200 bg-white p-4">
          <h2 className="mb-1 text-sm font-semibold uppercase tracking-wide text-neutral-400">Geblesseerd</h2>
          {week.geblesseerd.length > 0 ? (
            <ul className="divide-y divide-neutral-100">
              {week.geblesseerd.map((s) => (
                <li key={s.id} className="py-1 text-sm">
                  <Link href={`/staf/speler/${s.id}`} className="font-medium text-neutral-800 hover:text-sparta">
                    {s.naam}
                  </Link>
                  {s.blessure_notitie && <span className="text-neutral-400"> — {s.blessure_notitie}</span>}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-neutral-400">Niemand geblesseerd.</p>
          )}
        </div>

        {/* Materiaaldienst deze week */}
        <div className="rounded-xl border border-neutral-200 bg-white p-4">
          <div className="mb-1 flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-neutral-400">Materiaaldienst deze week</h2>
            <Link href="/staf/materiaaldienst" className="text-xs font-semibold text-sparta hover:underline">Beheer →</Link>
          </div>
          {week.materiaaldienstDezeWeek.length > 0 ? (
            <ul className="divide-y divide-neutral-100">
              {week.materiaaldienstDezeWeek.map((m, i) => (
                <li key={i} className="py-1 text-sm">
                  <span className="font-medium text-neutral-800">{datumKort(m.datum)} · {m.omschrijving}</span>
                  <span className="text-neutral-400"> — {m.speler1} &amp; {m.speler2}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-neutral-400">Niets ingepland deze week.</p>
          )}
        </div>

        {/* Openstaande verslagen/uitslagen */}
        {week.openWedstrijden.length > 0 && (
          <div className="rounded-xl border border-neutral-200 bg-white p-4 sm:col-span-2">
            <h2 className="mb-1 text-sm font-semibold uppercase tracking-wide text-neutral-400">Openstaande verslagen/uitslagen</h2>
            <ul className="divide-y divide-neutral-100">
              {week.openWedstrijden.map((w) => (
                <li key={w.id} className="flex items-center justify-between py-1.5 text-sm">
                  <span className="text-neutral-700">{datumKort(w.datum)} · {w.tegenstander}</span>
                  <span className="flex gap-2">
                    {w.mistUitslag && (
                      <Link href="/staf/wedstrijden" className="rounded bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-700 hover:bg-amber-100">
                        geen uitslag
                      </Link>
                    )}
                    {w.mistVerslag && (
                      <Link href={`/staf/wedstrijd/${w.id}/verslag`} className="rounded bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-700 hover:bg-amber-100">
                        geen verslag
                      </Link>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

    </main>
  );
}
