import { ReactNode } from "react";

const INK = "#26324d";

function Art({ children, className = "size-16" }: { children: ReactNode; className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={`shrink-0 ${className}`} aria-hidden>
      {children}
    </svg>
  );
}

/** 目と口 */
function Face({ y = 38, ink = INK, mouthY = y + 8 }: { y?: number; ink?: string; mouthY?: number }) {
  return (
    <g>
      <circle cx="25" cy={y} r="2.4" fill={ink} /><circle cx="39" cy={y} r="2.4" fill={ink} />
      <path d={`M28.5 ${mouthY}q3.5 3 7 0`} fill="none" stroke={ink} strokeWidth="2" strokeLinecap="round" />
    </g>
  );
}

const ANIMALS: { bg: string; draw: ReactNode }[] = [
  { bg: "#f9d5dc", draw: <><ellipse cx="24" cy="17" rx="5.5" ry="13" fill="#fff" /><ellipse cx="40" cy="17" rx="5.5" ry="13" fill="#fff" /><ellipse cx="24" cy="18" rx="2.5" ry="9" fill="#ff9db3" /><ellipse cx="40" cy="18" rx="2.5" ry="9" fill="#ff9db3" /><circle cx="32" cy="40" r="17" fill="#fff" /><Face /></> },
  { bg: "#f8e5b0", draw: <><circle cx="19" cy="24" r="7" fill="#b87545" /><circle cx="45" cy="24" r="7" fill="#b87545" /><circle cx="19" cy="24" r="3.5" fill="#f0c9a0" /><circle cx="45" cy="24" r="3.5" fill="#f0c9a0" /><circle cx="32" cy="39" r="18" fill="#cf8f5b" /><ellipse cx="32" cy="46" rx="8.5" ry="6.5" fill="#fbe6cf" /><ellipse cx="32" cy="42.5" rx="2.6" ry="1.8" fill={INK} /><Face y={36} mouthY={47} /></> },
  { bg: "#c8e4f4", draw: <><path d="M16 34L17 13l13 10zM48 34L47 13 34 23z" fill="#f59a3e" /><path d="M20 24l.6-6 5 4zM44 24l-.6-6-5 4z" fill="#ffd0b0" /><circle cx="32" cy="39" r="17.5" fill="#ffb35c" /><path d="M32 22v6M27 23l1 4M37 23l-1 4" stroke="#d9772a" strokeWidth="2.4" strokeLinecap="round" /><path d="M9 41l8 1M9 47l8-1M55 41l-8 1M55 47l-8-1" stroke={INK} strokeWidth="1.4" strokeLinecap="round" /><Face /></> },
  { bg: "#cbead9", draw: <><circle cx="32" cy="36" r="20" fill="#3d5488" /><path d="M32 28c-3-6-15-4-14 8 1 11 8 16 14 16s13-5 14-16c1-12-11-14-14-8z" fill="#fff" /><path d="M28 41h8l-4 5z" fill="#ff9d2e" /><Face y={36} mouthY={48} /></> },
  { bg: "#dfd6f3", draw: <><circle cx="18" cy="23" r="7" fill={INK} /><circle cx="46" cy="23" r="7" fill={INK} /><circle cx="32" cy="39" r="18" fill="#fff" /><ellipse cx="25" cy="37" rx="5" ry="6" fill={INK} transform="rotate(20 25 37)" /><ellipse cx="39" cy="37" rx="5" ry="6" fill={INK} transform="rotate(-20 39 37)" /><circle cx="25" cy="37" r="2" fill="#fff" /><circle cx="39" cy="37" r="2" fill="#fff" /><Face ink={INK} /><circle cx="25.6" cy="37" r="1.1" fill="#fff" /><circle cx="39.6" cy="37" r="1.1" fill="#fff" /></> },
  { bg: "#f9dcc0", draw: <><circle cx="22" cy="23" r="8" fill="#69c65a" /><circle cx="42" cy="23" r="8" fill="#69c65a" /><ellipse cx="32" cy="40" rx="20" ry="16" fill="#7cd66c" /><Face y={36} /></> },
];

/** 新人ごとの色 */
export const characterColor = (index: number) => ANIMALS[((index % ANIMALS.length) + ANIMALS.length) % ANIMALS.length].bg;

/** 新人を見分けるための小さな印 */
export function Character({ index, className = "size-11" }: { index: number; className?: string }) {
  const a = ANIMALS[((index % ANIMALS.length) + ANIMALS.length) % ANIMALS.length];
  return <Art className={className}><circle cx="32" cy="32" r="32" fill={a.bg} /><g transform="translate(5 5) scale(.84)">{a.draw}</g></Art>;
}

/** この数の達成で花が咲く */
export const BLOOM = 10;

/** 達成が1つ増えるたびに育つ植物。1〜8で葉が1枚ずつ増え、9でつぼみ、10で花、その後は小さな花が増える */
export function Plant({ count, className = "size-16" }: { count: number; className?: string }) {
  const n = Math.min(count, BLOOM);
  const top = 44 - n * 3;
  const side = (k: number) => (k % 2 ? 1 : -1);
  const flower = (x: number, y: number, r: number, key?: number) => (
    <g key={key}>
      {[0, 72, 144, 216, 288].map((d) => <circle key={d} cx={x} cy={y - r} r={r * 0.72} fill="#ec92a4" transform={`rotate(${d} ${x} ${y})`} />)}
      <circle cx={x} cy={y} r={r * 0.6} fill="#f3cf66" />
    </g>
  );
  return (
    <Art className={className}>
      {n === 0 && <ellipse cx="32" cy="46" rx="4" ry="5" fill="#94714f" />}
      {n > 0 && <path d={`M32 48V${top}`} stroke="#4b9465" strokeWidth="2.5" strokeLinecap="round" />}
      {Array.from({ length: Math.min(n, 8) }, (_, i) => i + 1).map((k) => (
        <path key={k} d="M0 0c2-7 9-9 14-7-1 6-7 9-14 7z" fill={k % 4 < 2 ? "#62b57e" : "#84c898"} transform={`translate(32 ${45 - k * 3}) scale(${side(k)} 1)`} />
      ))}
      {n === 9 && <path d="M32 9c4 3 4 8 0 10-4-2-4-7 0-10z" fill="#ec92a4" />}
      {n === BLOOM && flower(32, 12, 5.5)}
      {Array.from({ length: Math.min(Math.max(count - BLOOM, 0), 8) }, (_, i) => i + 1).map((k) => flower(32 + side(k) * 14, 38 - k * 3, 2.6, k))}
      <path d="M20 48h24l-3 13H23z" fill="#cf8a68" /><rect x="18" y="46.5" width="28" height="4.5" rx="1.5" fill="#dd9d7c" />
    </Art>
  );
}
