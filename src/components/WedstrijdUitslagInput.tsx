"use client";

import { useState, useTransition } from "react";
import { setWedstrijdUitslag } from "@/app/staf/wedstrijden/actions";

function uitslagKleur(uitslag: string): string {
  const m = uitslag.match(/^(\d{1,2})-(\d{1,2})$/);
  if (!m) return "bg-neutral-100 text-neutral-600";
  const [ons, tegen] = [Number(m[1]), Number(m[2])];
  if (ons > tegen) return "bg-green-100 text-green-800";
  if (ons < tegen) return "bg-red-100 text-red-700";
  return "bg-neutral-100 text-neutral-600";
}

// Uitslag ("wij-tegen", bijv. "3-1") inline bewerkbaar, met kleur voor
// winst/gelijk/verlies zodra er een geldige uitslag staat.
export function WedstrijdUitslagInput({ id, begin }: { id: string; begin: string }) {
  const [uitslag, setUitslag] = useState(begin);
  const [, start] = useTransition();

  function bewaar(waarde: string) {
    setUitslag(waarde);
    start(() => { void setWedstrijdUitslag(id, waarde); });
  }

  return (
    <input
      type="text"
      value={uitslag}
      onChange={(e) => bewaar(e.target.value)}
      placeholder="uitslag"
      title="Uitslag (wij-tegen, bijv. 3-1)"
      className={`w-20 rounded-lg border-0 px-2 py-1 text-center text-sm font-semibold ${uitslagKleur(uitslag)}`}
    />
  );
}
