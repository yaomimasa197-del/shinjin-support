import { AppData, Friction, Goal, Progress, Trainee } from "./types";
import { addDays, daysBetween, jpDate } from "./util";

/** つまずきの種類。言葉が含まれていれば当てはまるとみなす（外部サービス不要） */
export interface Theme {
  id: string;
  label: string;
  words: string[];
  step: string;
  tip: string;
  answer: string;
}

export const THEMES: Theme[] = [
  {
    id: "judge", label: "判断の基準が分からない",
    words: ["判断", "迷", "どっち", "どちら", "していいのか", "でいいのか", "違うこと"],
    step: "迷いやすい場面では、次の基準で判断する：（　　　）のときは進める、（　　　）のときは止めて指導者に確認する",
    tip: "「進める例」と「止める例」を1つずつ見せてから任せる。迷ったら止めて聞いてよいと伝える。",
    answer: "判断の基準は（　　　）です。当てはまらないときは、作業を止めて指導者に確認してください。",
  },
  {
    id: "ask", label: "質問・確認しづらい",
    words: ["聞けま", "聞けな", "聞き返", "怖", "忙しそう", "失礼", "言い出", "申し訳"],
    step: "分からないことがあれば、その場でメモし、（　　　）時の確認タイムに指導者へまとめて聞く",
    tip: "こちらから1日2回、「困っていることは？」ではなく「どこまで進んだ？」と声をかける。聞く時間を先に決めておく。",
    answer: "聞いて大丈夫です。「1点確認させてください」と声をかけてください。",
  },
  {
    id: "term", label: "言葉の意味が分からない",
    words: ["って言われた", "何の", "意味", "用語", "略", "専門"],
    step: "作業の前に、この業務で使う言葉の意味を確認する：（　　　）＝（　　　）",
    tip: "社内だけの言い方や略語は、使うたびに言いかえる。本人の言葉で説明し直してもらう。",
    answer: "（　　　）という意味です。",
  },
  {
    id: "place", label: "どこを見ればよいか分からない",
    words: ["どこを見", "どこに", "探し", "見つか", "場所", "画面のどこ"],
    step: "確認する場所は、画面の（　　　）にある（　　　）の欄。見本の画面を開いて位置を確かめる",
    tip: "画面を指しながら「最初にここ、次にここ」と見る順番を伝える。画面の写しに印をつけて渡す。",
    answer: "画面の（　　　）にある（　　　）の欄を見てください。",
  },
  {
    id: "mismatch", label: "入力・金額が合わない",
    words: ["合わな", "間違え", "入力し直", "ミス", "ずれ", "全角", "半角", "消費税"],
    step: "数字や表記が合わないときは、入力し直す前に（　　　）を確認する。10分たっても分からなければ指導者に相談する",
    tip: "よくあるずれの原因を先に見せる。やり直す前に声をかける目安の時間を決めておく。",
    answer: "まず（　　　）を確認してください。全部やり直す前に相談して大丈夫です。",
  },
  {
    id: "anxious", label: "できたか不安になる",
    words: ["不安", "心配", "自信", "何回も", "緊張"],
    step: "作業の最後に、（　　　）と表示されていることを確かめ、確認欄に印をつける",
    tip: "「ここまでできたら完了」の目印を伝える。できた作業は具体的に言葉にして認める。",
    answer: "（　　　）と表示されていれば完了しています。",
  },
];

const FALLBACK: Omit<Theme, "id" | "label" | "words"> = {
  step: "つまずきやすい点：（　　　）。作業の前に（　　　）を確認する",
  tip: "どこで手が止まったかを一緒に再現し、その場面だけをもう一度やって見せる。",
  answer: "（　　　）",
};

export const themesOf = (quote: string) => THEMES.filter((t) => t.words.some((w) => quote.includes(w)));

export function makeDraft(f: Friction) {
  const themes = themesOf(f.quote);
  const base = themes[0] ?? FALLBACK;
  return {
    themes,
    step: base.step,
    tip: (themes.length ? themes : [FALLBACK]).map((t) => t.tip).join("\n"),
    answer: base.answer,
    memo: `${jpDate(f.date)}の声への対応\n・${base.tip}\n・次に同じ作業をするときに、本人に手順を説明してもらって確かめる`,
  };
}

export interface Count { key: string; label: string; count: number; open: number }

const rank = (m: Map<string, Count>) =>
  [...m.values()].sort((a, b) => b.count - a.count || b.open - a.open);

function tally(items: Friction[], keys: (f: Friction) => { key: string; label: string }[]) {
  const m = new Map<string, Count>();
  for (const f of items)
    for (const { key, label } of keys(f)) {
      const c = m.get(key) ?? { key, label, count: 0, open: 0 };
      c.count++;
      if (f.status === "未対応") c.open++;
      m.set(key, c);
    }
  return rank(m);
}

export const guideName = (data: AppData, id: string | null) =>
  data.guides.find((g) => g.id === id)?.title ?? "業務の指定なし";

export const countByGuide = (data: AppData, items: Friction[]) =>
  tally(items, (f) => [{ key: f.guideId ?? "", label: guideName(data, f.guideId) }]);

export const countByTheme = (items: Friction[]) =>
  tally(items, (f) => themesOf(f.quote).map((t) => ({ key: t.id, label: t.label })));

const STOP = new Set(["自分", "今日", "昨日", "毎回", "全部", "時間", "感じ", "場合", "本当", "先輩"]);

/** 2件以上の声に出てくる言葉（漢字・カタカナの2文字以上） */
export function countWords(items: Friction[]) {
  const seg = new Intl.Segmenter("ja", { granularity: "word" });
  return tally(items, (f) => {
    const words = new Set<string>();
    for (const { segment } of seg.segment(f.quote))
      if (/^[一-龠々ァ-ヶー]{2,}$/.test(segment) && !STOP.has(segment)) words.add(segment);
    return [...words].map((w) => ({ key: w, label: w }));
  }).filter((c) => c.count >= 2);
}

export const getProgress = (data: AppData, traineeId: string, goalId: string): Progress =>
  data.progress.find((p) => p.traineeId === traineeId && p.goalId === goalId) ??
  { traineeId, goalId, status: "未着手", percent: 0, memo: "" };

export const dueDate = (t: Trainee, g: Goal) => addDays(t.startDate, g.dueDays);

export interface Alert {
  id: string;
  level: "急ぎ" | "注意";
  who: string;
  title: string;
  reason: string;
  next: string;
  href: string;
  order: number;
}

export function buildAlerts(data: AppData, now: string): Alert[] {
  const out: Alert[] = [];
  for (const t of data.trainees)
    for (const g of data.goals) {
      const p = getProgress(data, t.id, g.id);
      if (p.status === "達成") continue;
      const left = daysBetween(now, dueDate(t, g));
      const guide = data.guides.find((x) => x.id === g.guideId);
      const soon = left <= 3 && p.percent < 80;
      if (left >= 0 && p.status !== "要フォロー" && !soon) continue;
      out.push({
        id: `${t.id}-${g.id}`,
        level: left < 0 ? "急ぎ" : "注意",
        who: t.name,
        title: g.title,
        reason: [
          left < 0 ? `期限を${-left}日過ぎています` : left === 0 ? "今日が期限です" : `期限まであと${left}日`,
          p.status === "要フォロー" ? "要フォロー" : "",
          `達成度${p.percent}%`,
        ].filter(Boolean).join("・"),
        next: p.memo || (guide ? `「${guide.title}」の手順を一緒にもう一度やってみる` : "どこで手が止まるかを本人に聞く"),
        href: `/goals?trainee=${t.id}`,
        order: left < 0 ? left - 100 : left,
      });
    }
  for (const f of data.frictions) {
    if (f.status !== "未対応" || f.severity !== "高") continue;
    const waited = Math.max(0, daysBetween(f.date, now));
    out.push({
      id: f.id, level: "急ぎ", who: f.speaker,
      title: `「${guideName(data, f.guideId)}」でつまずいています`,
      reason: `深刻度 高・${waited === 0 ? "今日の声" : `${waited}日前から未対応`}`,
      next: makeDraft(f).tip.split("\n")[0],
      href: `/frictions?open=${f.id}`,
      order: -100 - waited,
    });
  }
  return out.sort((a, b) => a.order - b.order);
}
