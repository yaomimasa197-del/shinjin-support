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

export const voiceName = (data: AppData, f: Friction) =>
  data.trainees.find((t) => t.id === f.traineeId)?.name ?? f.speaker ?? "匿名";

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

export type Tier = "今日中に" | "今週中に" | "様子を見る";
const TIERS: Tier[] = ["今日中に", "今週中に", "様子を見る"];

/** ある新人の、業務ごとにまとめた未解決のつまずき */
export interface Issue {
  key: string;
  work: string;
  problem: string;
  tier: Tier;
  score: number;
  reasons: string[];
  action: string;
  href: string;
  button: string;
  voices: Friction[];
}

const WEIGHT = { 高: 5, 中: 3, 低: 1 };

/**
 * 優先順位の決め方
 *   今日中に … 深刻度「高」の声が未対応
 *   今週中に … 深刻度「中」の声、期限を過ぎた・期限が近い・要フォローの目標がある
 *   様子を見る … 深刻度「低」の声だけ
 * 同じ段階の中では、件数・深刻度・待たせている日数の合計が大きい順。
 * trainee が null のときは、匿名の声だけをまとめる。
 */
export function buildIssues(data: AppData, trainee: Trainee | null, now: string): Issue[] {
  const groups = new Map<string, { guideId: string | null; work: string; voices: Friction[]; late: number; follow: number; soon: number }>();
  const group = (key: string, guideId: string | null, work: string) => {
    const g = groups.get(key) ?? { guideId, work, voices: [], late: 0, follow: 0, soon: 0 };
    groups.set(key, g);
    return g;
  };
  for (const f of data.frictions)
    if (f.status === "未対応" && f.traineeId === (trainee?.id ?? null)) group(f.guideId ?? "none", f.guideId, guideName(data, f.guideId)).voices.push(f);
  if (trainee)
    for (const g of data.goals) {
      const p = getProgress(data, trainee.id, g.id);
      if (p.status === "達成") continue;
      const left = daysBetween(now, dueDate(trainee, g));
      const late = left < 0;
      const follow = p.status === "要フォロー";
      const soon = !late && left <= 3 && p.percent < 80;
      if (!late && !follow && !soon) continue;
      const x = group(g.guideId ?? `goal-${g.id}`, g.guideId, g.guideId ? guideName(data, g.guideId) : g.title);
      x.late += Number(late);
      x.follow += Number(follow);
      x.soon += Number(soon);
    }

  return [...groups].map(([key, g]) => {
    const waited = (f: Friction) => Math.max(0, daysBetween(f.date, now));
    const voices = g.voices.sort((a, b) => WEIGHT[b.severity] - WEIGHT[a.severity] || a.date.localeCompare(b.date));
    const high = voices.filter((f) => f.severity === "高").length;
    const top = voices[0];
    const oldest = Math.max(0, ...voices.map(waited));
    const tier: Tier = high ? "今日中に" : g.late || g.follow || g.soon || top?.severity === "中" ? "今週中に" : "様子を見る";
    const score = voices.reduce((n, f) => n + WEIGHT[f.severity] + Math.min(3, Math.floor(waited(f) / 3)), 0) + g.late * 4 + g.follow * 2 + g.soon * 2;
    return {
      key, work: g.work, tier, voices, score,
      problem: top ? themesOf(top.quote)[0]?.label ?? "困りごとが出ています"
        : g.late ? "予定より遅れています" : g.follow ? "フォローが必要です" : "期限までに仕上げが必要です",
      reasons: [
        voices.length ? `未対応の声 ${voices.length}件${high ? `（うち深刻度 高 ${high}件）` : ""}` : "",
        oldest >= 3 ? `最長 ${oldest}日 待たせています` : "",
        g.late ? "目標の期限を過ぎています" : "",
        g.follow ? "要フォロー" : "",
        g.soon ? "目標の期限まで3日以内" : "",
      ].filter(Boolean),
      action: top ? makeDraft(top).tip.split("\n")[0] : "手順書を開き、つまずきやすい手順を一緒にもう一度やってみる。",
      href: top ? `/frictions?who=${trainee?.id ?? "none"}&guide=${g.guideId ?? "none"}&status=未対応` : g.guideId ? `/guides?id=${g.guideId}` : "/goals",
      button: top ? "声を読んで対応する" : g.guideId ? "手順書を見る" : "目標を見る",
    };
  }).sort((a, b) => TIERS.indexOf(a.tier) - TIERS.indexOf(b.tier) || b.score - a.score);
}

export const LEVELS = ["はじめたばかり", "教わりながらできる", "一部を1人でできる", "ほとんど1人でできる", "独り立ち"];

/** 達成した目標の割合から、今のレベル（1〜5）と次の一歩を決める */
export function traineeStatus(data: AppData, t: Trainee, now: string) {
  const items = data.goals
    .map((goal) => ({ goal, p: getProgress(data, t.id, goal.id), left: daysBetween(now, dueDate(t, goal)) }))
    .sort((a, b) => a.left - b.left);
  const done = items.filter((x) => x.p.status === "達成");
  const rate = items.length ? done.length / items.length : 0;
  const level = rate === 1 ? 5 : rate >= 0.7 ? 4 : rate >= 0.4 ? 3 : rate > 0 ? 2 : 1;
  const next = items.find((x) => x.p.status !== "達成");
  const late = items.filter((x) => x.p.status !== "達成" && x.left < 0).length;

  let action = items.length ? "すべて達成しました。次の目標を決める" : "最初の目標を決める";
  if (next) {
    const { p, goal } = next;
    const guide = data.guides.find((g) => g.id === goal.guideId);
    const what = guide ? `「${guide.title}」` : "この作業";
    action = p.status === "要フォロー" ? "どこで手が止まるかを聞き、その場面だけを一緒にやり直す"
      : p.percent === 0 ? `${what}を、手順書を見せながら1回やって見せる`
      : p.percent < 50 ? `隣について、${what}を一緒にやる`
      : p.percent < 80 ? "1人でやってもらい、最後に一緒に確認する"
      : `仕上げの確認をする${goal.description ? `（基準：${goal.description}）` : ""}`;
  }
  return { items, done, rate, level, label: LEVELS[level - 1], next, late, action };
}

export const dueText = (left: number) =>
  left < 0 ? `期限を${-left}日過ぎています` : left === 0 ? "今日が期限です" : `期限まであと${left}日`;
