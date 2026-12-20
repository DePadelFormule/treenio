"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toggleDienstGedaan } from "@/app/staf/materiaaldienst/actions";

export interface RijdenWedstrijdOptie {
  id: string;
  label: string; // "di 1 sep · vs. Ajax"
}

export interface RijdenSpelerRij {
  dienstId: string;
  naam: string;
  rijdt: boolean;
}

// Kies eerst de wedstrijd, dan per speler los aanvinken wie er die wedstrijd
// rijdt — er passen meerdere chauffeurs per wedstrijd (3-4 auto's).
export function WedstrijdKiezer({ wedstrijden, geselecteerd }: { wedstrijden: RijdenWedstrijdOptie[]; geselecteerd: string }) {
  const router = useRouter();
  return (
    <select
      value={geselecteerd}
      onChange={(e) => router.push(`/staf/materiaaldienst?tab=rijden&wedstrijd=${e.target.value}`)}
      className="mb-4 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm font-medium text-neutral-700 focus:outline-none focus:ring-1 focus:ring-sparta"
    >
      {wedstrijden.map((w) => (
        <option key={w.id} value={w.id}>
          {w.label}
        </option>
      ))}
    </select>
  );
}

export function RijdenLijst({ rows }: { rows: RijdenSpelerRij[] }) {
  const aantal = rows.filter((r) => r.rijdt).length;
  return (
    <>
      <p className="mb-3 text-sm font-semibold text-neutral-600">
        {aantal} {aantal === 1 ? "auto" : "auto's"} geregeld
      </p>
      <ul className="space-y-2">
        {rows.map((r) => (
          <RijdenRijItem key={r.dienstId} rij={r} />
        ))}
      </ul>
    </>
  );
}

function RijdenRijItem({ rij }: { rij: RijdenSpelerRij }) {
  const [rijdt, setRijdt] = useState(rij.rijdt);
  const [, start] = useTransition();

  function toggle() {
    const nieuw = !rijdt;
    setRijdt(nieuw);
    start(async () => {
      const res = await toggleDienstGedaan(rij.dienstId, nieuw);
      if (!res.ok) setRijdt(!nieuw);
    });
  }

  return (
    <li
      className={`flex items-center justify-between gap-3 rounded-xl border p-3 ${
        rijdt ? "border-green-300 bg-green-50" : "border-neutral-200 bg-white"
      }`}
    >
      <span className={`font-medium ${rijdt ? "text-green-800" : "text-neutral-700"}`}>{rij.naam}</span>
      <button
        type="button"
        onClick={toggle}
        title={rijdt ? "Rijdt mee" : "Rijdt niet mee"}
        className={`flex h-10 w-10 items-center justify-center rounded-full text-lg transition ${
          rijdt ? "bg-green-100" : "bg-neutral-100 grayscale"
        }`}
      >
        🚗
      </button>
    </li>
  );
}
