"use client";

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
    <header className="border-b border-line bg-white md:sticky md:top-0 md:h-screen md:w-52 md:shrink-0 md:border-b-0 md:border-r">
      <p className="px-5 pt-4 text-lg font-bold md:pt-8">新人育成ノート</p>
      <nav className="flex overflow-x-auto p-2 md:mt-5 md:flex-col md:gap-1 md:p-3">
        {LINKS.map(([href, label]) => (
          <Link key={href} href={href} aria-current={path === href ? "page" : undefined}
            className={`shrink-0 rounded-lg px-3 py-2 ${path === href ? "bg-main-soft font-bold text-main" : "text-sub hover:bg-main-soft"}`}>
            {label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
