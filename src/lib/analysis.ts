import { AppData, Client, Friction, Goal, Progress, Skill, SKILLS, Trainee } from "./types";
import { Theme, themesOf } from "./points";
import { addDays, daysBetween, jpDate } from "./util";

export function makeDraft(f: Friction) {
  const themes = themesOf(f);
  const base = themes[0];
  return {
    themes,
    step: base.step,
    tip: themes.map((t) => t.tip).join("\n"),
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
  tally(items, (f) => themesOf(f).map((t) => ({ key: t.id, label: t.short })));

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

export interface CommonIssue { theme: Theme; voices: Friction[]; people: string[]; works: string[]; open: number }

/** 解決した声（新しい順）と、教えたあと解決をまだ確かめていない声 */
export function achievements(data: AppData, t: Trainee) {
  const mine = data.frictions.filter((f) => f.traineeId === t.id);
  const day = (f: Friction) => f.solvedAt ?? f.date;
  return {
    solved: mine.filter((f) => f.status === "解決した").sort((a, b) => day(b).localeCompare(day(a))),
    checking: mine.filter((f) => f.status === "指導反映済み" || f.status === "手順書更新済み"),
  };
}

/** みんなに多いつまずき。まだ解決していない同じ種類の声が2件以上あるものを、人数・件数の多い順に並べる */
export function commonIssues(data: AppData): CommonIssue[] {
  const uniq = (a: string[]) => [...new Set(a)];
  const groups = new Map<string, { theme: Theme; voices: Friction[] }>();
  for (const f of data.frictions.filter((x) => x.status !== "解決した"))
    for (const theme of themesOf(f)) {
      const g = groups.get(theme.id) ?? { theme, voices: [] };
      g.voices.push(f);
      groups.set(theme.id, g);
    }
  return [...groups.values()]
    .map(({ theme, voices }) => ({
      theme, voices,
      people: uniq(voices.map((f) => voiceName(data, f)).filter((n) => n !== "匿名")),
      works: uniq(voices.filter((f) => f.guideId).map((f) => guideName(data, f.guideId))),
      open: voices.filter((f) => f.status === "未対応").length,
    }))
    .filter((x) => x.voices.length >= 2)
    .sort((a, b) => b.people.length - a.people.length || b.voices.length - a.voices.length || b.open - a.open);
}

export const countBySkill = (data: AppData, items: Friction[]) =>
  tally(items, (f) => {
    const skill = data.guides.find((g) => g.id === f.guideId)?.skill ?? "その他";
    return [{ key: skill, label: skill }];
  });

/** 力ごとの達成度（その力に関わる目標の平均）。目標がない力は出さない */
export function skillScores(data: AppData, t: Trainee) {
  return SKILLS.flatMap((skill) => {
    const goals = data.goals.filter((g) => (data.guides.find((x) => x.id === g.guideId)?.skill ?? "その他") === skill);
    if (!goals.length) return [];
    const sum = goals.reduce((n, g) => n + getProgress(data, t.id, g.id).percent, 0);
    return [{ skill, percent: Math.round(sum / goals.length) }];
  });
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
  short: string;
  todo: string;
  skill: Skill;
  tier: Tier;
  score: number;
  reasons: string[];
  action: string;
  href: string;
  button: string;
  voices: Friction[];
  /** この業務で出ている細かいつまずき */
  points: string[];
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
    const theme = top && themesOf(top)[0];
    return {
      key,
      short: theme?.short ?? (top ? "困りごと" : g.late ? "予定より遅れ" : g.follow ? "要フォロー" : "期限が近い"),
      todo: theme?.todo ?? (top ? "手が止まる所を一緒にやり直す" : "手順を一緒にもう一度やる"),
      skill: data.guides.find((x) => x.id === g.guideId)?.skill ?? "その他",
      points: [...new Set(voices.flatMap((f) => themesOf(f).map((x) => x.short)))],
      work: g.work, tier, voices, score,
      problem: top ? themesOf(top)[0].short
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

export const clientTotal = (c: Client) => c.orders + c.purchases + c.inquiries;

/**
 * 仕事量と、仕事量を加味した進み具合
 *   仕事量 … 担当客先の月間件数の合計 ÷ 1人分の目安。120%以上で「多い」、80%未満で「少なめ」
 *   予定に対する進み … 期限が来た目標の達成度の平均
 *   加味した進み … 目安を超えた割合だけ高く見る（最大1.3倍）。仕事量が少なくても下げない
 */
export function workload(data: AppData, t: Trainee, now: string) {
  const clients = data.clients.filter((c) => c.traineeId === t.id);
  const total = clients.reduce((n, c) => n + clientTotal(c), 0);
  const load = Math.round((total / data.standardLoad) * 100);
  const label = load >= 120 ? "多い" : load >= 80 ? "ふつう" : "少なめ";

  const due = data.goals.filter((g) => dueDate(t, g) < now).map((g) => getProgress(data, t.id, g.id));
  const pace = due.length ? Math.round(due.reduce((n, p) => n + p.percent, 0) / due.length) : null;
  const adjusted = pace === null ? null : Math.round(pace * Math.min(1.3, Math.max(1, load / 100)));
  const behind = due.some((p) => p.status !== "達成");

  const view = !clients.length ? "担当客先を登録すると、仕事量と合わせて判断できます。"
    : !due.length ? (label === "多い"
      ? "まだ期限が来た目標はありませんが、仕事量は多めです。早めに様子を聞きましょう。"
      : "期限が来た目標がまだないため、進みの判断はこれからです。まずは今のつまずきを解消しましょう。")
    : behind && label === "多い" ? "仕事量の多さが遅れにつながっている可能性があります。教える前に、客先の割り振りや手伝いを検討しましょう。"
    : behind ? `仕事量は${label === "ふつう" ? "目安どおり" : "少なめ"}です。量よりも、つまずきの解消を優先しましょう。`
    : label === "多い" ? "仕事量が多い中で予定どおりです。無理をしていないか声をかけましょう。"
    : label === "少なめ" ? "予定どおりで、余裕があります。慣れてきたら、担当を少しずつ増やせます。"
    : "仕事量も進み具合も予定どおりです。";
  return { clients, total, load, label, pace, adjusted, view };
}
