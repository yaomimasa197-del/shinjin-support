import { Skill } from "@/lib/types";

const PATHS: Record<Skill, string> = {
  "進行・納期の管理": "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M9 15l2 2 4-4",
  メール対応: "M3 6h18v12H3zM3 7l9 7 9-7",
  電話対応: "M6 3h3l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v3a3 3 0 0 1-3 3A15 15 0 0 1 3 6a3 3 0 0 1 3-3z",
  社内システム操作: "M3 4h18v12H3zM9 20h6M12 16v4",
  その他: "M6 3h9l4 4v14H6zM9 12h7M9 16h7",
};

/** 棒の横に置く短い呼び名 */
export const SKILL_SHORT: Record<Skill, string> = {
  "進行・納期の管理": "管理",
  メール対応: "メール",
  電話対応: "電話",
  社内システム操作: "システム",
  その他: "その他",
};

export function SkillIcon({ skill, className = "size-5" }: { skill: Skill; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden className={`shrink-0 ${className}`}>
      <path d={PATHS[skill]} />
    </svg>
  );
}

export function Avatar({ name, small = false }: { name: string; small?: boolean }) {
  return (
    <span title={name} className={`inline-flex shrink-0 items-center justify-center rounded-full bg-main font-bold text-white ${small ? "size-7 text-sm ring-2 ring-white" : "size-12 text-xl"}`}>
      <span aria-hidden>{[...name][0]}</span><span className="sr-only">{name}</span>
    </span>
  );
}
