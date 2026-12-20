"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ONDERBALK_ITEMS, stafMenu } from "@/lib/stafMenu";
import { SignOutButton } from "@/components/SignOutButton";

// Vaste navigatie: onderbalk op mobiel, zijbalk op desktop. Je komt nooit
// meer terug op het dashboard om ergens anders heen te gaan.
export function StafNav({ magAlles }: { magAlles: boolean }) {
  const pathname = usePathname();

  function isActief(href: string) {
    if (href === "/staf") return pathname === "/staf";
    return pathname === href || pathname.startsWith(href + "/");
  }

  return (
    <>
      {/* Zijbalk — desktop */}
      <aside className="fixed inset-y-0 left-0 hidden w-60 flex-col border-r border-navy-700 bg-navy-800 px-3 py-6 print:hidden sm:flex">
        <Link href="/staf" className="mb-6 px-2 text-lg font-bold text-white">
          Treenio
        </Link>
        <nav className="flex-1 space-y-1 overflow-y-auto">
          <Link
            href="/staf"
            className={`block rounded-lg px-3 py-2 text-sm font-semibold ${
              isActief("/staf") && pathname === "/staf" ? "bg-sparta text-white" : "text-neutral-300 hover:bg-navy-700"
            }`}
          >
            Dashboard
          </Link>
          {stafMenu(magAlles).map((m) => (
            <Link
              key={m.href}
              href={m.href}
              className={`block rounded-lg px-3 py-2 text-sm font-semibold ${
                isActief(m.href) ? "bg-sparta text-white" : "text-neutral-300 hover:bg-navy-700"
              }`}
            >
              {m.titel}
            </Link>
          ))}
        </nav>
        <div className="space-y-1 border-t border-navy-700 pt-3">
          <Link
            href="/staf/account"
            className={`block rounded-lg px-3 py-2 text-sm font-medium ${
              isActief("/staf/account") ? "bg-sparta text-white" : "text-neutral-300 hover:bg-navy-700"
            }`}
          >
            Mijn account
          </Link>
          <SignOutButton className="block w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-neutral-400 transition hover:bg-navy-700 hover:text-white" />
        </div>
      </aside>

      {/* Onderbalk — mobiel */}
      <nav className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-navy-700 bg-navy-800 print:hidden sm:hidden">
        {ONDERBALK_ITEMS.map((item) => {
          const actief = isActief(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium ${
                actief ? "text-sparta" : "text-neutral-400"
              }`}
            >
              <span className="text-lg leading-none">{item.icoon}</span>
              {item.titel}
            </Link>
          );
        })}
      </nav>
    </>
  );
}
