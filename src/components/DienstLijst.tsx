"use client";

import { useState, useTransition } from "react";
import { toggleDienstGedaan, wijzigDienstSpeler } from "@/app/staf/materiaaldienst/actions";

export interface DienstRij {
  id: string;
  label: string; // "di 1 sep"
  tegenstander: string;
  vandaag: boolean;
  verleden: boolean;
  spelerId: string;
  gedaan: boolean;
}

export interface SpelerOptie {
  id: string;
  naam: string;
}

// Eén speler per wedstrijd, één groot vinkje: simpeler dan materiaaldienst
// (geen duo, geen aparte halen/opruimen-taken). `icoon` is het emoji voor
// rijden (🚗) of vlaggen (🚩), dat op groen springt zodra het gedaan is.
export function DienstLijst({ rows, spelers, icoon }: { rows: DienstRij[]; spelers: SpelerOptie[]; icoon: string }) {
  return (
    <ul className="space-y-2">
      {rows.map((r) => (
        <DienstRijItem key={r.id} rij={r} spelers={spelers} icoon={icoon} />
      ))}
    </ul>
  );
}

function DienstRijItem({ rij, spelers, icoon }: { rij: DienstRij; spelers: SpelerOptie[]; icoon: string }) {
  const [spelerId, setSpelerId] = useState(rij.spelerId);
  const [gedaan, setGedaan] = useState(rij.gedaan);
  const [, start] = useTransition();
  const naam = spelers.find((s) => s.id === spelerId)?.naam;

  function wisselSpeler(nieuweId: string) {
    const oudeId = spelerId;
    setSpelerId(nieuweId);
    start(async () => {
      const res = await wijzigDienstSpeler(rij.id, nieuweId);
      if (!res.ok) setSpelerId(oudeId);
    });
  }

  function toggleGedaan() {
    const nieuw = !gedaan;
    setGedaan(nieuw);
    start(async () => {
      const res = await toggleDienstGedaan(rij.id, nieuw);
      if (!res.ok) setGedaan(!nieuw);
    });
  }

  return (
    <li
      className={`flex items-center justify-between gap-3 rounded-xl border p-3 ${
        rij.vandaag ? "border-sparta bg-sparta/5" : "border-neutral-200 bg-white"
      } ${rij.verleden && !rij.vandaag ? "opacity-70" : ""}`}
    >
      <div className="min-w-0">
        <p className="font-semibold text-neutral-800">
          {rij.label}
          {rij.vandaag && <span className="ml-2 rounded-full bg-sparta/10 px-2 py-0.5 text-xs font-semibold text-sparta">vandaag</span>}
        </p>
        <p className="text-xs text-neutral-500">vs. {rij.tegenstander}</p>
        {gedaan && naam && (
          <p className="mt-0.5 text-sm font-semibold text-green-700">
            {icoon} {naam}
          </p>
        )}
      </div>
      <div className="flex items-center gap-2">
        <select
          value={spelerId}
          onChange={(e) => wisselSpeler(e.target.value)}
          className="rounded-md border border-neutral-300 bg-transparent py-1 text-sm font-medium text-neutral-700 focus:outline-none focus:ring-1 focus:ring-sparta"
        >
          {spelers.map((o) => (
            <option key={o.id} value={o.id}>
              {o.naam}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={toggleGedaan}
          title={gedaan ? "Gedaan" : "Nog niet gedaan"}
          className={`flex h-10 w-10 items-center justify-center rounded-full text-lg transition ${
            gedaan ? "bg-green-100" : "bg-neutral-100 grayscale"
          }`}
        >
          {icoon}
        </button>
      </div>
    </li>
  );
}
