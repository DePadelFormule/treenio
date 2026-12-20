import { redirect } from "next/navigation";
import { getHuidigeGebruiker } from "@/lib/auth";
import { StafNav } from "@/components/StafNav";

// Vaste navigatie om elke staf-pagina heen: zijbalk op desktop, onderbalk op
// mobiel. Elke pagina doet zelf ook nog de rol-check (defence in depth),
// maar hier bepalen we alvast of het volledige menu getoond mag worden.
export default async function StafLayout({ children }: { children: React.ReactNode }) {
  const gebruiker = await getHuidigeGebruiker();
  if (!gebruiker) redirect("/login");
  if (gebruiker.rol !== "staf") redirect("/");

  const magAlles = gebruiker.staf?.mag_conclusie ?? false;

  return (
    <div className="min-h-screen bg-navy-900 text-neutral-100 print:bg-white print:text-black">
      <StafNav magAlles={magAlles} />
      <div className="pb-16 print:pb-0 print:pl-0 sm:pb-0 sm:pl-60">{children}</div>
    </div>
  );
}
