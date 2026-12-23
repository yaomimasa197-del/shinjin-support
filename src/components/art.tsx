import { ReactNode } from "react";
import { Skill } from "@/lib/types";

const INK = "#26324d";

function Art({ children, className = "size-16", label }: { children: ReactNode; className?: string; label?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={`shrink-0 ${className}`} {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}>
      {children}
    </svg>
  );
}

export type Mood = "happy" | "normal" | "worried";

/** 目・口・ほっぺ。困っているときは眉が下がり、汗が出る */
function Face({ mood, y = 38, ink = INK, mouthY = y + 8 }: { mood: Mood; y?: number; ink?: string; mouthY?: number }) {
  return (
    <g>
      <circle cx="25" cy={y} r="2.4" fill={ink} /><circle cx="39" cy={y} r="2.4" fill={ink} />
      <ellipse cx="20.5" cy={y + 5.5} rx="3" ry="2" fill="#ff8f8f" opacity=".7" /><ellipse cx="43.5" cy={y + 5.5} rx="3" ry="2" fill="#ff8f8f" opacity=".7" />
      <g fill="none" stroke={ink} strokeWidth="2" strokeLinecap="round">
        {mood === "happy" && <path d={`M28 ${mouthY - 1}q4 5 8 0`} />}
        {mood === "normal" && <path d={`M29.5 ${mouthY + 0.5}h5`} />}
        {mood === "worried" && <path d={`M28.5 ${mouthY + 2}q3.5 -4 7 0M21 ${y - 5}l5 -2M43 ${y - 5}l-5 -2`} />}
      </g>
      {mood === "worried" && <path d="M52 20c4 5 4 9 0 9s-4-4 0-9z" fill="#58b8f5" />}
    </g>
  );
}

const ANIMALS: { bg: string; draw: (m: Mood) => ReactNode }[] = [
  { bg: "#ffc2d1", draw: (m) => <><ellipse cx="24" cy="17" rx="5.5" ry="13" fill="#fff" /><ellipse cx="40" cy="17" rx="5.5" ry="13" fill="#fff" /><ellipse cx="24" cy="18" rx="2.5" ry="9" fill="#ff9db3" /><ellipse cx="40" cy="18" rx="2.5" ry="9" fill="#ff9db3" /><circle cx="32" cy="40" r="17" fill="#fff" /><Face mood={m} /></> },
  { bg: "#ffe07a", draw: (m) => <><circle cx="19" cy="24" r="7" fill="#b87545" /><circle cx="45" cy="24" r="7" fill="#b87545" /><circle cx="19" cy="24" r="3.5" fill="#f0c9a0" /><circle cx="45" cy="24" r="3.5" fill="#f0c9a0" /><circle cx="32" cy="39" r="18" fill="#cf8f5b" /><ellipse cx="32" cy="46" rx="8.5" ry="6.5" fill="#fbe6cf" /><ellipse cx="32" cy="42.5" rx="2.6" ry="1.8" fill={INK} /><Face mood={m} y={36} mouthY={47} /></> },
  { bg: "#a9e2ff", draw: (m) => <><path d="M16 34L17 13l13 10zM48 34L47 13 34 23z" fill="#f59a3e" /><path d="M20 24l.6-6 5 4zM44 24l-.6-6-5 4z" fill="#ffd0b0" /><circle cx="32" cy="39" r="17.5" fill="#ffb35c" /><path d="M32 22v6M27 23l1 4M37 23l-1 4" stroke="#d9772a" strokeWidth="2.4" strokeLinecap="round" /><path d="M9 41l8 1M9 47l8-1M55 41l-8 1M55 47l-8-1" stroke={INK} strokeWidth="1.4" strokeLinecap="round" /><Face mood={m} /></> },
  { bg: "#b9f0d8", draw: (m) => <><circle cx="32" cy="36" r="20" fill="#3d5488" /><path d="M32 28c-3-6-15-4-14 8 1 11 8 16 14 16s13-5 14-16c1-12-11-14-14-8z" fill="#fff" /><path d="M28 41h8l-4 5z" fill="#ff9d2e" /><Face mood={m} y={36} mouthY={48} /></> },
  { bg: "#d9ccff", draw: (m) => <><circle cx="18" cy="23" r="7" fill={INK} /><circle cx="46" cy="23" r="7" fill={INK} /><circle cx="32" cy="39" r="18" fill="#fff" /><ellipse cx="25" cy="37" rx="5" ry="6" fill={INK} transform="rotate(20 25 37)" /><ellipse cx="39" cy="37" rx="5" ry="6" fill={INK} transform="rotate(-20 39 37)" /><circle cx="25" cy="37" r="2" fill="#fff" /><circle cx="39" cy="37" r="2" fill="#fff" /><Face mood={m} ink={INK} /><circle cx="25.6" cy="37" r="1.1" fill="#fff" /><circle cx="39.6" cy="37" r="1.1" fill="#fff" /></> },
  { bg: "#ffd3ad", draw: (m) => <><circle cx="22" cy="23" r="8" fill="#69c65a" /><circle cx="42" cy="23" r="8" fill="#69c65a" /><ellipse cx="32" cy="40" rx="20" ry="16" fill="#7cd66c" /><Face mood={m} y={36} /></> },
];

export function Character({ index, mood = "happy", className = "size-16", name }: { index: number; mood?: Mood; className?: string; name?: string }) {
  const a = ANIMALS[((index % ANIMALS.length) + ANIMALS.length) % ANIMALS.length];
  const feel = { happy: "にこにこ", normal: "ふつう", worried: "困っている" }[mood];
  return <Art className={className} label={name && `${name}（${feel}）`}><circle cx="32" cy="32" r="32" fill={a.bg} />{a.draw(mood)}</Art>;
}

export const characterColor = (index: number) => ANIMALS[((index % ANIMALS.length) + ANIMALS.length) % ANIMALS.length].bg;

/** レベル1〜5：種 → 芽 → 葉 → つぼみ → 花 */
export function Plant({ level, className = "size-16" }: { level: number; className?: string }) {
  const g = "#3aa655";
  const leaf = (x: number, y: number, flip: boolean) => <path d={flip ? `M${x} ${y}c-3-9-13-9-15-6 2 7 9 9 15 6z` : `M${x} ${y}c3-9 13-9 15-6-2 7-9 9-15 6z`} fill="#58c96f" />;
  const top = [44, 34, 26, 20, 20][level - 1];
  return (
    <Art className={className}>
      {level > 1 && <path d={`M32 46V${top}`} stroke={g} strokeWidth="3.5" strokeLinecap="round" />}
      {level === 1 && <ellipse cx="32" cy="41" rx="5" ry="6.5" fill="#a8703c" />}
      {level >= 2 && <>{leaf(32, 36, false)}{leaf(32, 36, true)}</>}
      {level >= 3 && <>{leaf(32, 27, false)}{leaf(32, 27, true)}</>}
      {level === 4 && <path d="M32 6c7 6 7 14 0 16-7-2-7-10 0-16z" fill="#ff8fab" />}
      {level === 5 && <>{[0, 60, 120, 180, 240, 300].map((r) => <ellipse key={r} cx="32" cy="7.5" rx="5" ry="6.5" fill="#ff8fab" transform={`rotate(${r} 32 15)`} />)}<circle cx="32" cy="15" r="5.5" fill="#ffd23f" /></>}
      <path d="M18 45h28l-3.5 16h-21z" fill="#f0784e" /><rect x="15" y="42.5" width="34" height="7" rx="3" fill="#ff9068" />
      <circle cx="28" cy="54" r="1.4" fill={INK} /><circle cx="36" cy="54" r="1.4" fill={INK} /><path d="M30 56q2 2 4 0" stroke={INK} strokeWidth="1.4" fill="none" strokeLinecap="round" />
    </Art>
  );
}

/** 力ごとの絵 */
export function SkillArt({ skill, className = "size-16" }: { skill: Skill; className?: string }) {
  const smile = (y: number, x = 32) => <g><circle cx={x - 6} cy={y} r="1.9" fill={INK} /><circle cx={x + 6} cy={y} r="1.9" fill={INK} /><path d={`M${x - 3} ${y + 3}q3 3 6 0`} stroke={INK} strokeWidth="1.8" fill="none" strokeLinecap="round" /></g>;
  const arts: Record<Skill, ReactNode> = {
    "進行・納期の管理": <><rect x="9" y="13" width="46" height="42" rx="7" fill="#fff" stroke={INK} strokeWidth="2.5" /><path d="M9 26v-6a7 7 0 0 1 7-7h32a7 7 0 0 1 7 7v6z" fill="#ff6f61" stroke={INK} strokeWidth="2.5" /><path d="M21 8v9M43 8v9" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />{smile(37)}<path d="M41 47l4 4 9-10" stroke="#2fae66" strokeWidth="4.5" fill="none" strokeLinecap="round" strokeLinejoin="round" /></>,
    メール対応: <><rect x="6" y="15" width="52" height="37" rx="7" fill="#ffd95a" stroke={INK} strokeWidth="2.5" /><path d="M8 19l24 17 24-17" fill="#fff1b8" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />{smile(43)}<circle cx="54" cy="15" r="7" fill="#ff6f61" stroke={INK} strokeWidth="2" /><path d="M54 11.5v4" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" /><circle cx="54" cy="18.6" r="1.2" fill="#fff" /></>,
    電話対応: <><path d="M9 25c0-15 46-15 46 0v5a3 3 0 0 1-3 3h-8a3 3 0 0 1-3-3v-4H23v4a3 3 0 0 1-3 3h-8a3 3 0 0 1-3-3z" fill="#3cbf9d" stroke={INK} strokeWidth="2.5" /><path d="M21 31h22l9 20a4 4 0 0 1-4 5H16a4 4 0 0 1-4-5z" fill="#7fe3c6" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />{smile(42)}</>,
    社内システム操作: <><rect x="6" y="10" width="52" height="36" rx="6" fill="#5aa9ff" stroke={INK} strokeWidth="2.5" /><rect x="11" y="15" width="42" height="26" rx="3" fill="#e8f4ff" />{smile(26)}<path d="M26 46h12l2 8H24z" fill="#b9c6da" stroke={INK} strokeWidth="2.5" /><path d="M18 55h28" stroke={INK} strokeWidth="3.5" strokeLinecap="round" /></>,
    その他: <><path d="M32 7c-13 0-20 9-20 18 0 8 5 11 8 16 1 2 1 4 1 6h22c0-2 0-4 1-6 3-5 8-8 8-16 0-9-7-18-20-18z" fill="#ffe26b" stroke={INK} strokeWidth="2.5" />{smile(27)}<path d="M23 50h18M25 56h14" stroke={INK} strokeWidth="3.5" strokeLinecap="round" /></>,
  };
  return <Art className={className}>{arts[skill]}</Art>;
}

/** 仕事量：多いほど箱が積み上がる */
export function Boxes({ count, className = "size-12" }: { count: 1 | 2 | 3; className?: string }) {
  const box = (x: number, y: number, c: string) => <g key={`${x}${y}`}><rect x={x} y={y} width="24" height="19" rx="3" fill={c} stroke={INK} strokeWidth="2.2" /><path d={`M${x + 12} ${y}v7`} stroke={INK} strokeWidth="3" /></g>;
  const spots = count === 1 ? [[20, 41]] : count === 2 ? [[7, 41], [33, 41]] : [[7, 41], [33, 41], [20, 21]];
  return <Art className={className}>{spots.map(([x, y], i) => box(x, y, ["#ffb45e", "#ffd08a", "#ff9068"][i]))}</Art>;
}

/** できるようになったことに付けるメダル */
export function Medal({ className = "size-8" }: { className?: string }) {
  return (
    <Art className={className}>
      <path d="M18 36L10 58l10-3 6 8 6-18zM46 36l8 22-10-3-6 8-6-18z" fill="#ff6f61" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      <circle cx="32" cy="26" r="21" fill="#ffd23f" stroke={INK} strokeWidth="2.5" />
      <path d="M32 11l4.500 9.500 10.500 1.300-7.700 7.200 2 10.300L32 34.200l-9.300 5.100 2-10.300-7.700-7.200 10.500-1.300z" fill="#fff" />
    </Art>
  );
}

/** 案内役の鳥 */
export function Mascot({ className = "size-24" }: { className?: string }) {
  return (
    <Art className={className}>
      <path d="M22 58v4M40 58v4" stroke="#ff9d2e" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M32 11c-1-5 3-7 5-6M32 11c-3-4-7-3-8-1" stroke="#f0a800" strokeWidth="3" fill="none" strokeLinecap="round" />
      <circle cx="32" cy="36" r="25" fill="#ffd94a" /><ellipse cx="32" cy="46" rx="15" ry="12" fill="#fff3bf" />
      <path d="M8 38c-6-4-7-12-4-15 4 1 8 5 9 10z" fill="#ffc21f" /><path d="M56 38c5 1 8 6 6 10-5 1-9-1-11-5z" fill="#ffc21f" />
      <circle cx="23" cy="31" r="3" fill={INK} /><circle cx="41" cy="31" r="3" fill={INK} /><circle cx="24" cy="30" r="1" fill="#fff" /><circle cx="42" cy="30" r="1" fill="#fff" />
      <path d="M27 36h10l-5 7z" fill="#ff8a3c" /><ellipse cx="17" cy="38" rx="3.5" ry="2.4" fill="#ff9a8a" /><ellipse cx="47" cy="38" rx="3.5" ry="2.4" fill="#ff9a8a" />
    </Art>
  );
}

export type PageArtKind = "guides" | "goals" | "clients" | "voices" | "settings";
export function PageArt({ kind }: { kind: PageArtKind }) {
  const c = "size-16 md:size-20";
  if (kind === "clients") return <Boxes count={3} className={c} />;
  if (kind === "goals") return <Plant level={5} className={c} />;
  if (kind === "guides") return <Art className={c}><path d="M32 16c-7-5-17-6-26-4v38c9-2 19-1 26 4 7-5 17-6 26-4V12c-9-2-19-1-26 4z" fill="#fff" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" /><path d="M32 16v38" stroke={INK} strokeWidth="2.5" /><path d="M13 21c5 0 9 .6 13 2.500M13 29c5 0 9 .6 13 2.500M13 37c5 0 9 .6 13 2.500" stroke="#5aa9ff" strokeWidth="3" fill="none" strokeLinecap="round" /><path d="M41 12v18l5-4 5 4V11z" fill="#ff6f61" stroke={INK} strokeWidth="2" strokeLinejoin="round" /></Art>;
  if (kind === "voices") return <Art className={c}><path d="M12 8h40a7 7 0 0 1 7 7v24a7 7 0 0 1-7 7H31L18 58V46h-6a7 7 0 0 1-7-7V15a7 7 0 0 1 7-7z" fill="#ffe26b" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" /><circle cx="24" cy="24" r="2.600" fill={INK} /><circle cx="40" cy="24" r="2.600" fill={INK} /><path d="M27 34q5-5 10 0" stroke={INK} strokeWidth="2.500" fill="none" strokeLinecap="round" /></Art>;
  return <Mascot className={c} />;
}
