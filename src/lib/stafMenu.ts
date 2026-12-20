// Eén bron voor het staf-menu: gebruikt door het dashboard (tegels), de
// zijbalk (desktop) en de "Meer"-pagina (mobiel).
export interface MenuItem {
  href: string;
  titel: string;
  uitleg: string;
}

// Alle trainers zien dit; alleen de afgeronde positie-inventarisatie is
// exclusief voor de hoofdtrainer (zie MAG_ALLES_MENU).
export const BASIS_MENU: MenuItem[] = [
  { href: "/staf/team", titel: "Team", uitleg: "Alle spelers: als tabel (opkomst, minuten, goals, assists, kaarten) of als spelerskaarten." },
  { href: "/staf/faseoverzicht", titel: "Faseoverzicht", uitleg: "Opkomst, wedstrijdstats en doelen per speler over een zelfgekozen periode." },
  { href: "/staf/wedstrijden", titel: "Wedstrijden", uitleg: "Programma beheren en per wedstrijd registreren (stats, keeper, scouting)." },
  { href: "/staf/trainingen", titel: "Trainingen", uitleg: "Presentielijst bijhouden: wie was er, afmeldingen en inzet." },
  { href: "/staf/materiaaldienst", titel: "Diensten", uitleg: "Materiaal, rijden en vlaggen — wie doet wat bij welke training of wedstrijd." },
  { href: "/staf/spelsituaties", titel: "Spelsituaties", uitleg: "Tactisch tekenbord: magneetjes slepen, animatie maken en afspelen." },
  { href: "/staf/positietaken", titel: "Taken per positie", uitleg: "Taken per positie (4-3-3) vastleggen en als printbare kaartjes uitdelen." },
];

// Extra tegels, alleen voor wie mag_conclusie heeft (hoofdtrainer).
export const MAG_ALLES_MENU: MenuItem[] = [
  { href: "/staf/posities", titel: "Positie-inventarisatie", uitleg: "Afgeronde inventarisatie: keuzes, uitkomst per speler en conclusie." },
];

export function stafMenu(magAlles: boolean): MenuItem[] {
  return magAlles ? [...BASIS_MENU, ...MAG_ALLES_MENU] : BASIS_MENU;
}

// De 4 vaste items op de onderbalk (mobiel); "Meer" is geen link maar opent
// de rest van het menu op /staf/meer.
export const ONDERBALK_ITEMS = [
  { href: "/staf", titel: "Dashboard", icoon: "🏠" },
  { href: "/staf/team", titel: "Team", icoon: "👥" },
  { href: "/staf/wedstrijden", titel: "Wedstrijd", icoon: "⚽" },
  { href: "/staf/trainingen", titel: "Training", icoon: "🏃" },
  { href: "/staf/meer", titel: "Meer", icoon: "☰" },
] as const;
