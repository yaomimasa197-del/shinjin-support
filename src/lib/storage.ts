import {
  AppData, FRICTION_STATUSES, GOAL_STATUSES, PERIODS, SEVERITIES,
} from "./types";

/**
 * 保存先の共通の窓口。DBに切り替えるときは、このインターフェースを実装した
 * クラスを作り、一番下の `storage` を差し替えるだけでよい。
 */
export interface StorageAdapter {
  load(): Promise<AppData | null>;
  save(data: AppData): Promise<void>;
  /** 別のタブなど、外からの変更を受け取る。戻り値は解除関数 */
  subscribe(onChange: () => void): () => void;
}

const KEY = "shinjin-support:v1";

class LocalStorageAdapter implements StorageAdapter {
  async load() {
    const raw = window.localStorage.getItem(KEY);
    if (raw === null) return null;
    try {
      const data = parseAppData(raw);
      // 以前の形式で保存された名前を、ブラウザからも消す
      const clean = JSON.stringify(data);
      if (clean !== raw) window.localStorage.setItem(KEY, clean);
      return data;
    } catch (e) {
      // 読めないデータも消さずに退避しておく
      window.localStorage.setItem(`${KEY}:broken`, raw);
      throw e;
    }
  }
  async save(data: AppData) {
    window.localStorage.setItem(KEY, JSON.stringify(data));
  }
  subscribe(onChange: () => void) {
    const h = (e: StorageEvent) => {
      if (e.key === KEY) onChange();
    };
    window.addEventListener("storage", h);
    return () => window.removeEventListener("storage", h);
  }
}

type Obj = Record<string, unknown>;

/** JSON文字列を検査してAppDataにする。形が違えば理由つきでエラーにする */
export function parseAppData(raw: string): AppData {
  let v: unknown;
  try {
    v = JSON.parse(raw);
  } catch {
    throw new Error("JSONファイルとして読み取れませんでした。");
  }
  const fail = (where: string): never => {
    throw new Error(`このアプリのデータ形式と合いません（${where}）。`);
  };
  const isObj = (x: unknown): x is Obj => typeof x === "object" && x !== null && !Array.isArray(x);
  if (!isObj(v) || v.version !== 1) return fail("バージョン");

  const list = (key: string, label: string, ok: (o: Obj) => boolean) => {
    const a = (v as Obj)[key];
    if (!Array.isArray(a)) return fail(label);
    a.forEach((o, i) => {
      if (!isObj(o) || !ok(o)) fail(`${label}の${i + 1}件目`);
    });
  };
  const str = (o: Obj, ...ks: string[]) => ks.every((k) => typeof o[k] === "string");
  const date = (x: unknown) => typeof x === "string" && /^\d{4}-\d{2}-\d{2}$/.test(x);
  const one = (x: unknown, opts: readonly string[]) => opts.includes(x as string);
  const ref = (x: unknown) => x === null || typeof x === "string";

  list("trainees", "新人", (o) => str(o, "id", "name") && date(o.startDate));
  list("guides", "手順書", (o) =>
    str(o, "id", "title", "tools", "tips", "updatedAt") && one(o.period, PERIODS) &&
    Array.isArray(o.steps) && o.steps.every((s) => typeof s === "string") &&
    Array.isArray(o.faqs) && o.faqs.every((f) => isObj(f) && str(f, "q", "a")));
  list("goals", "目標", (o) =>
    str(o, "id", "title", "description") && one(o.period, PERIODS) &&
    Number.isInteger(o.dueDays) && ref(o.guideId));
  list("progress", "進捗", (o) =>
    str(o, "goalId", "traineeId", "memo") && one(o.status, GOAL_STATUSES) &&
    typeof o.percent === "number" && o.percent >= 0 && o.percent <= 100);
  list("frictions", "つまずきの声", (o) =>
    str(o, "id", "quote", "memo") && date(o.date) && ref(o.guideId) &&
    one(o.severity, SEVERITIES) && one(o.status, FRICTION_STATUSES) &&
    (o.advices === undefined || (Array.isArray(o.advices) &&
      o.advices.every((a) => isObj(a) && str(a, "id", "text") && date(a.date)))));

  const data = v as unknown as AppData;
  // 声は匿名。以前の形式にあった名前は取り除き、アドバイス欄を補う
  const frictions = data.frictions.map((f) => {
    const { speaker: _name, ...rest } = f as typeof f & { speaker?: string };
    void _name;
    return { ...rest, advices: f.advices ?? [] };
  });
  return { ...data, frictions };
}

export const storage: StorageAdapter = new LocalStorageAdapter();
