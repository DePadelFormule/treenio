"use client";

import { useState } from "react";
import Link from "next/link";

export interface FaseRij {
  id: string;
  naam: string;
  rugnummer: number | null;
  opkomst: number | null;
  opkomstGec: number | null;
  teLaat: number;
  materiaalMis: number;
  wedstrijden: number;
  basis: number;
  ingevallen: number;
  gewisseldUit: number;
  bank90: number;
  minuten: number;
  goals: number;
  assists: number;
  geel: number;
  rood: number;
  topPositie: string | null;
  topAantal: number;
  doelenOpen: number;
  doelenBezig: number;
  doelenBehaald: number;
  // Verschil t.o.v. de vergelijkingsfase; undefined = geen vergelijking gekozen.
  dOpkomst?: number | null;
  dOpkomstGec?: number | null;
  dTeLaat?: number | null;
  dMinuten?: number | null;
  dGoals?: number | null;
  dAssists?: number | null;
}

type Type = "num" | "str";
type Kolom = keyof FaseRij;
// Elke kolom hoort bij een groep, zodat we een dikkere scheidingslijn kunnen
// tonen zodra de groep wisselt — dat maakt de brede tabel met korte
// kolomkoppen een stuk makkelijker in één oogopslag te lezen.
type Groep = "aanwezigheid" | "inzet" | "prestaties" | "overig";

const KOLOMMEN: { key: Kolom; label: string; titel?: string; type: Type; delta?: keyof FaseRij; groep: Groep }[] = [
  { key: "rugnummer", label: "#", type: "num", groep: "aanwezigheid" },
  { key: "naam", label: "Naam", type: "str", groep: "aanwezigheid" },
  { key: "opkomst", label: "Opkomst", type: "num", delta: "dOpkomst", groep: "aanwezigheid" },
  { key: "opkomstGec", label: "Opk. gec.", titel: "Opkomst gecorrigeerd (2x te laat telt als 1x afwezig)", type: "num", delta: "dOpkomstGec", groep: "aanwezigheid" },
  { key: "teLaat", label: "Te laat", type: "num", delta: "dTeLaat", groep: "aanwezigheid" },
  { key: "materiaalMis", label: "Mat. mis", titel: "Materiaal vergeten", type: "num", groep: "aanwezigheid" },
  { key: "wedstrijden", label: "Wedstr.", titel: "Aantal wedstrijden meegespeeld", type: "num", groep: "inzet" },
  { key: "basis", label: "Basis", titel: "Keren in de basisopstelling", type: "num", groep: "inzet" },
  { key: "ingevallen", label: "Inval", titel: "Keren ingevallen", type: "num", groep: "inzet" },
  { key: "gewisseldUit", label: "Gewiss.", titel: "Keren gewisseld tijdens de wedstrijd", type: "num", groep: "inzet" },
  { key: "bank90", label: "Bank (90)", titel: "Keren de hele wedstrijd op de bank", type: "num", groep: "inzet" },
  { key: "minuten", label: "Minuten", titel: "Speelminuten", type: "num", delta: "dMinuten", groep: "inzet" },
  { key: "goals", label: "Goals", type: "num", delta: "dGoals", groep: "prestaties" },
  { key: "assists", label: "Assists", type: "num", delta: "dAssists", groep: "prestaties" },
  { key: "geel", label: "🟨", titel: "Gele kaarten", type: "num", groep: "prestaties" },
  { key: "rood", label: "🟥", titel: "Rode kaarten", type: "num", groep: "prestaties" },
];

function deltaBadge(d: number | null | undefined, eenheid = "") {
  if (d === undefined || d === null || d === 0) return null;
  const positief = d > 0;
  return (
    <span className={`ml-1 text-xs font-semibold ${positief ? "text-green-600" : "text-red-600"}`}>
      ({positief ? "+" : ""}{d}{eenheid})
    </span>
  );
}

export function FaseoverzichtTabel({ rows }: { rows: FaseRij[] }) {
  const [sortKey, setSortKey] = useState<Kolom>("rugnummer");
  const [dir, setDir] = useState<"asc" | "desc">("asc");

  function klikKolom(key: Kolom, type: Type) {
    if (key === sortKey) {
      setDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      // Cijfers: hoog→laag eerst (bijv. meeste keren te laat bovenaan).
      setDir(type === "num" ? "desc" : "asc");
    }
  }

  const gesorteerd = [...rows].sort((a, b) => {
    const va = a[sortKey];
    const vb = b[sortKey];
    let vgl: number;
    if (typeof va === "number" || typeof vb === "number") {
      vgl = Number(va ?? -1) - Number(vb ?? -1);
    } else {
      vgl = String(va ?? "").localeCompare(String(vb ?? ""));
    }
    return dir === "asc" ? vgl : -vgl;
  });

  const thCls = "px-2.5 py-2.5 text-left font-semibold text-neutral-600 whitespace-nowrap cursor-pointer select-none hover:text-sparta";
  const tdCls = "px-2.5 py-2.5 whitespace-nowrap";
  // Dikkere linkerrand zodra de kolomgroep wisselt t.o.v. de vorige kolom.
  const groepRand = (i: number) =>
    i > 0 && KOLOMMEN[i].groep !== KOLOMMEN[i - 1].groep ? "border-l-2 border-l-neutral-200" : "";

  return (
    <div className="overflow-x-auto rounded-xl border border-neutral-200 bg-white">
      <table className="w-full text-sm">
        <thead>
          <tr className="sticky top-0 z-30 divide-x divide-neutral-100 border-b border-neutral-200 bg-white text-left text-xs uppercase tracking-wide text-neutral-500">
            {KOLOMMEN.map((k, i) => (
              <th
                key={k.key}
                title={k.titel}
                onClick={() => klikKolom(k.key, k.type)}
                className={`${thCls} ${groepRand(i)} ${
                  k.key === "rugnummer"
                    ? "sticky left-0 z-40 w-10 bg-white"
                    : k.key === "naam"
                      ? "sticky left-10 z-40 bg-white"
                      : ""
                }`}
              >
                {k.label}
                {sortKey === k.key && <span className="ml-1">{dir === "asc" ? "▲" : "▼"}</span>}
              </th>
            ))}
            <th className="border-l-2 border-l-neutral-200 px-2.5 py-2.5 text-left font-semibold text-neutral-600 whitespace-nowrap">Vaste positie</th>
            <th className="px-2.5 py-2.5 text-left font-semibold text-neutral-600 whitespace-nowrap">Doelen (open/bezig/behaald)</th>
          </tr>
        </thead>
        <tbody>
          {gesorteerd.map((r, i) => {
            const rijBg = i % 2 === 1 ? "bg-neutral-50" : "bg-white";
            return (
              <tr key={r.id} className={`divide-x divide-neutral-100 border-b border-neutral-100 last:border-0 ${rijBg}`}>
                <td className={`sticky left-0 z-10 w-10 ${tdCls} ${rijBg}`}>{r.rugnummer ?? "–"}</td>
                <td className={`sticky left-10 z-10 ${tdCls} ${rijBg}`}>
                  <Link href={`/staf/speler/${r.id}`} className="font-medium text-neutral-800 hover:text-sparta hover:underline">
                    {r.naam}
                  </Link>
                </td>
                <td className={tdCls}>{r.opkomst != null ? `${r.opkomst}%` : "—"}{deltaBadge(r.dOpkomst, "%")}</td>
                <td className={`${tdCls} text-neutral-500`}>{r.opkomstGec != null ? `${r.opkomstGec}%` : "—"}{deltaBadge(r.dOpkomstGec, "%")}</td>
                <td className={`${tdCls} ${r.teLaat > 0 ? "font-semibold text-sparta" : ""}`}>{r.teLaat}{deltaBadge(r.dTeLaat)}</td>
                <td className={tdCls}>{r.materiaalMis}</td>
                <td className={`${tdCls} ${groepRand(6)}`}>{r.wedstrijden}</td>
                <td className={tdCls}>{r.basis}</td>
                <td className={tdCls}>{r.ingevallen}</td>
                <td className={tdCls}>{r.gewisseldUit}</td>
                <td className={tdCls}>{r.bank90}</td>
                <td className={`${tdCls} font-semibold text-neutral-800`}>{r.minuten}{deltaBadge(r.dMinuten)}</td>
                <td className={`${tdCls} font-semibold ${groepRand(12)}`}>{r.goals}{deltaBadge(r.dGoals)}</td>
                <td className={`${tdCls} font-semibold`}>{r.assists}{deltaBadge(r.dAssists)}</td>
                <td className={tdCls}>{r.geel}</td>
                <td className={tdCls}>{r.rood}</td>
                <td className={`${tdCls} border-l-2 border-l-neutral-200`}>{r.topPositie ? `${r.topPositie} (${r.topAantal}x)` : "—"}</td>
                <td className={`${tdCls} text-neutral-500`}>{r.doelenOpen}/{r.doelenBezig}/{r.doelenBehaald}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
