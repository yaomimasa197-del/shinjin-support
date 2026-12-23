export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 9);

const fmt = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export const today = () => fmt(new Date());

export function addDays(date: string, days: number) {
  const [y, m, d] = date.split("-").map(Number);
  return fmt(new Date(y, m - 1, d + days));
}

export function daysBetween(from: string, to: string) {
  const t = (s: string) => {
    const [y, m, d] = s.split("-").map(Number);
    return Date.UTC(y, m - 1, d);
  };
  return Math.round((t(to) - t(from)) / 86400000);
}

export const jpDate = (s: string) => {
  const [, m, d] = s.split("-").map(Number);
  return `${m}月${d}日`;
};
