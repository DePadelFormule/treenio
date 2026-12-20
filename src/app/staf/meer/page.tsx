import Link from "next/link";
import { redirect } from "next/navigation";
import { getHuidigeGebruiker } from "@/lib/auth";
import { SignOutButton } from "@/components/SignOutButton";
import { stafMenu } from "@/lib/stafMenu";

// Mobiele "Meer"-pagina: alles wat niet op de onderbalk past (Dashboard,
// Team, Wedstrijd en Training staan al in de onderbalk zelf).
export default async function MeerPage() {
  const gebruiker = await getHuidigeGebruiker();
  if (!gebruiker) redirect("/login");
  if (gebruiker.rol !== "staf") redirect("/");

  const magAlles = gebruiker.staf?.mag_conclusie ?? false;
  const overig = stafMenu(magAlles).filter((m) => m.href !== "/staf/team" && m.href !== "/staf/wedstrijden" && m.href !== "/staf/trainingen");

  return (
    <main className="mx-auto max-w-2xl px-4 py-8">
      <h1 className="mb-5 text-2xl font-bold text-sparta">Meer</h1>

      <div className="grid gap-3">
        {overig.map((m) => (
          <Link
            key={m.href}
            href={m.href}
            className="group rounded-xl border border-neutral-200 bg-white p-4 transition hover:border-sparta hover:shadow-sm"
          >
            <h2 className="font-semibold text-neutral-800 group-hover:text-sparta">
              {m.titel} <span className="text-sparta">→</span>
            </h2>
            <p className="mt-1 text-sm text-neutral-500">{m.uitleg}</p>
          </Link>
        ))}
      </div>

      <div className="mt-6 space-y-2 border-t border-navy-700 pt-4">
        <Link
          href="/staf/account"
          className="block rounded-xl border border-navy-700 px-4 py-3 text-sm font-medium text-neutral-300 hover:bg-navy-800"
        >
          Mijn account
        </Link>
        <SignOutButton className="block w-full rounded-xl border border-navy-700 px-4 py-3 text-left text-sm font-medium text-neutral-300 hover:bg-navy-800" />
      </div>
    </main>
  );
}
