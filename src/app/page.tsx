"use client";

import Link from "next/link";
import { cardCls, PageHead, Quote, Tag } from "@/components/ui";
import { buildIssues, dueText, Issue, LEVELS, Tier, traineeStatus } from "@/lib/analysis";
import { useStore } from "@/lib/store";
import { Trainee } from "@/lib/types";
import { addDays, daysBetween, jpDate, today } from "@/lib/util";

const TIER_CLS: Record<Tier, string> = {
  今日中に: "bg-bad text-white",
  今週中に: "bg-[#fff0dc] text-warn",
  様子を見る: "bg-page text-sub",
};
const linkBtn = "inline-block whitespace-nowrap rounded-lg border px-4 py-2 font-bold";

function IssueList({ issues }: { issues: Issue[] }) {
  return (
    <ol className="space-y-4">
      {issues.map((x, i) => (
        <li key={x.key} className={i ? "border-t border-line pt-4" : ""}>
          <div className="flex flex-wrap items-center gap-2">
            <span className={`rounded-md px-2 py-0.5 text-sm font-bold ${TIER_CLS[x.tier]}`}>{x.tier}</span>
            <h3 className={`font-bold ${i ? "" : "text-xl"}`}>{i + 1}. {x.work}：{x.problem}</h3>
          </div>
          <p className="text-sm text-sub">{x.reasons.join("・")}</p>
          <div className="mt-2 flex flex-wrap items-center gap-3 rounded-lg bg-main-soft p-3">
            <p className="min-w-0 flex-1 basis-64"><b className="block text-sm text-main">次に指導すること</b><span className={i ? "" : "font-bold"}>{x.action}</span></p>
            <Link href={x.href} className={`${linkBtn} ${i ? "border-line bg-white hover:border-main" : "border-main bg-main text-white hover:opacity-90"}`}>{x.button}</Link>
          </div>
          {x.voices.length > 0 && (
            <details className="mt-2">
              <summary className="font-bold text-main">本人の言葉を読む（{x.voices.length}件）</summary>
              <ul className="mt-2 space-y-3">
                {x.voices.map((f) => (
                  <li key={f.id}><Quote text={f.quote} /><p className="mt-1 text-sub">{jpDate(f.date)} <Tag value={f.severity} prefix="深刻度 " /></p></li>
                ))}
              </ul>
            </details>
          )}
        </li>
      ))}
    </ol>
  );
}

function Person({ t, issues, now }: { t: Trainee; issues: Issue[]; now: string }) {
  const { data } = useStore();
  const s = traineeStatus(data, t, now);
  return (
    <section aria-label={t.name} className={`${cardCls} grid gap-6 lg:grid-cols-[15rem_1fr]`}>
      <div>
        <h2 className="text-2xl font-bold">{t.name}</h2>
        <p className="text-sub">入社{daysBetween(t.startDate, now) + 1}日目</p>
        <p className="mt-3 text-xl font-bold">レベル{s.level}<span className="text-base font-normal text-sub"> / 5</span></p>
        <div role="img" aria-label={`5段階中${s.level}`} className="my-1 flex gap-1">
          {LEVELS.map((l, i) => <span key={l} title={`レベル${i + 1} ${l}`} className={`h-2.5 flex-1 rounded-sm ${i < s.level ? "bg-chart" : "bg-line"}`} />)}
        </div>
        <p className="font-bold">{s.label}</p>
        <p className="text-sub">目標 {s.items.length}件中{s.done.length}件 達成</p>
        {s.next && (
          <div className="mt-4">
            <p className="text-sub">次の目標</p>
            <p className="font-bold">{s.next.goal.title}</p>
            <p className={s.next.left < 0 ? "font-bold text-bad" : "text-sub"}>{s.next.left < 0 && "! "}{dueText(s.next.left)}・達成度{s.next.p.percent}%</p>
            {s.next.p.memo && <p className="text-sm text-sub">メモ：{s.next.p.memo}</p>}
          </div>
        )}
        <Link href={`/goals?trainee=${t.id}`} className={`${linkBtn} mt-4 border-line hover:bg-main-soft`}>進み具合を記録する</Link>
      </div>
      <div className="min-w-0">
        {issues.length > 0 ? <IssueList issues={issues} /> : (
          <>
            <p className="font-bold text-ok">✓ 未解決のつまずきはありません</p>
            <p className="mt-2 rounded-lg bg-main-soft p-3"><b className="block text-sm text-main">次に指導すること</b><span className="font-bold">{s.action}</span></p>
          </>
        )}
      </div>
    </section>
  );
}

export default function Dashboard() {
  const { data } = useStore();
  const now = today();
  const order = { 今日中に: 0, 今週中に: 1, 様子を見る: 2 };
  const rank = (x: Issue[]) => (x.length ? order[x[0].tier] : 3);
  const sum = (x: Issue[]) => x.reduce((n, i) => n + i.score, 0);
  const people = data.trainees
    .map((t) => ({ t, issues: buildIssues(data, t, now) }))
    .sort((a, b) => rank(a.issues) - rank(b.issues) || sum(b.issues) - sum(a.issues));
  const anonymous = buildIssues(data, null, now);
  const status = data.trainees.map((t) => traineeStatus(data, t, now));
  const total = (f: (p: (typeof status)[number]) => number) => status.reduce((n, p) => n + f(p), 0);
  const kpis = [
    ["達成した目標", `${total((p) => p.done.length)} / ${total((p) => p.items.length)}`],
    ["期限を過ぎた目標", `${total((p) => p.late)}件`],
    ["未対応の声", `${data.frictions.filter((f) => f.status === "未対応").length}件`],
    ["直近7日の声", `${data.frictions.filter((f) => f.date >= addDays(now, -6) && f.date <= now).length}件`],
  ];

  return (
    <>
      <PageHead title="一人ひとりの課題と次の一手" lead={`${jpDate(now)}時点。急いで声をかけたい人から順に並んでいます。`} />
      {!people.length && <p className="text-sub">「目標と進み具合」から新人を登録してください。</p>}
      <div className="space-y-5">
        {people.map(({ t, issues }) => <Person key={t.id} t={t} issues={issues} now={now} />)}
        {anonymous.length > 0 && (
          <section className={cardCls}>
            <h2 className="mb-3 text-xl font-bold">匿名の声・一覧にいない人の声</h2>
            <IssueList issues={anonymous} />
          </section>
        )}
      </div>

      <details className="mt-8">
        <summary className="font-bold text-main">全体の数字と、順番・レベルの決め方</summary>
        <dl className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {kpis.map(([k, v]) => <div key={k} className={cardCls}><dt className="text-sub">{k}</dt><dd className="text-2xl font-bold">{v}</dd></div>)}
        </dl>
        <div className={`${cardCls} mt-3 space-y-2`}>
          <p><b>今日中に</b>：深刻度「高」の声が未対応。<b>今週中に</b>：深刻度「中」の声、または期限切れ・期限間近・要フォローの目標がある。<b>様子を見る</b>：深刻度「低」の声だけ。同じ段階では、件数が多く、長く待たせているものが上です。</p>
          <p><b>レベル</b>：目標の達成率で決まります。1は0%、2は40%未満、3は70%未満、4は100%未満、5はすべて達成です。</p>
        </div>
      </details>
    </>
  );
}
