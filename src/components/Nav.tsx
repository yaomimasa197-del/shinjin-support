"use client";

import { Mascot } from "@/components/art";
import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  ["/", "全体の状況"],
  ["/guides", "指導手順書"],
  ["/goals", "目標と進み具合"],
  ["/clients", "担当客先と仕事量"],
  ["/frictions", "つまずきの声"],
  ["/settings", "データ管理"],
];

export function Nav() {
  const path = usePathname().replace(/(.)\/$/, "$1");
  return (
    <header className="bg-main text-white md:sticky md:top-0 md:h-screen md:w-52 md:shrink-0">
      <p className="flex items-center gap-2 px-4 pt-4 text-lg font-bold md:flex-col md:pt-7"><Mascot className="size-10 md:size-24" />新人育成ノート</p>
      <nav className="flex overflow-x-auto p-2 md:mt-5 md:flex-col md:gap-1 md:p-3">
        {LINKS.map(([href, label]) => (
          <Link key={href} href={href} aria-current={path === href ? "page" : undefined}
            className={`shrink-0 rounded-xl px-3 py-2 ${path === href ? "bg-white font-bold text-main" : "hover:bg-white/15"}`}>
            {label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
