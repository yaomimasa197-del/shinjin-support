"use client";

import Link from "next/link";
import { Avatar, SKILL_SHORT, SkillIcon } from "@/components/icons";
import { cardCls, Quote, Tag } from "@/components/ui";
import { buildIssues, commonIssues, dueText, Issue, LEVELS, skillScores, Tier, traineeStatus, workload } from "@/lib/analysis";
import { useStore } from "@/lib/store";
import { Trainee } from "@/lib/types";
import { addDays, daysBetween, jpDate, today } from "@/lib/util";

const TIER_CLS: Record<Tier, string> = {
  今日中に: "bg-bad text-white",
  今週中に: "bg-[#ffe3b8] text-[#6b3f00]",
  様子を見る: "bg-page text-sub",
};
const linkBtn = "inline-block whitespace-nowrap rounded-lg border px-4 py-2 font-bold";

const Pill = ({ tier }: { tier: Tier }) => <span className={`whitespace-nowrap rounded-md px-2 py-0.5 text-sm font-bold ${TIER_CLS[tier]}`}>{tier}</span>;

function CommonIssues() {
  const { data } = useStore();
  const list = commonIssues(data).slice(0, 6);
  if (!list.length) return null;
  return (
    <section aria-labelledby="common" className="mb-8">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="common" className="text-xl font-bold">みんなに多いつまずき</h2>
        <Link href="/frictions" className="font-bold text-main underline underline-offset-4">すべて見る</Link>
      </div>
      <ol className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {list.map((x) => (
          <li key={x.theme.id}>
            <Link href={`/frictions?theme=${encodeURIComponent(x.theme.id)}`} title={x.theme.tip} className={`${cardCls} flex h-full items-center gap-4 hover:border-main`}>
              <span className="whitespace-nowrap text-4xl font-bold">{x.voices.length}<span className="text-base">件</span></span>
              <span className="min-w-0">
                <span className="flex items-center gap-2 font-bold"><SkillIcon skill={x.theme.skill} className="size-5 text-main" />{x.theme.short}</span>
                <span className="mt-1 flex -space-x-1">{x.people.map((n) => <Avatar key={n} name={n} small />)}</span>
                <span className="mt-1 block text-sm text-main">→ {x.theme.todo}</span>
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}

function Voices({ issue }: { issue: Issue }) {
  return (
    <ul className="mt-2 space-y-2">
      {issue.voices.map((f) => (
        <li key={f.id}><Quote text={f.quote} /><p className="mt-1 text-sm text-sub">{jpDate(f.date)} <Tag value={f.severity} prefix="深刻度 " /></p></li>
      ))}
    </ul>
  );
}

function MainIssue({ issue }: { issue: Issue }) {
  return (
    <div className="rounded-lg bg-main-soft p-4">
      <p className="flex items-center gap-2 text-main"><SkillIcon skill={issue.skill} /><span className="font-bold">{issue.work}</span></p>
      <p className="mt-1 text-xl font-bold">{issue.short}</p>
      <p className="mt-2 font-bold"><span aria-hidden>→ </span><span className="sr-only">次に指導すること：</span>{issue.todo}</p>
      <Link href={issue.href} className={`${linkBtn} mt-3 border-main bg-main text-white hover:opacity-90`}>対応する</Link>
    </div>
  );
}

function IssueDetail({ issue }: { issue: Issue }) {
  return (
    <li className="border-t border-line pt-3">
      <p className="flex flex-wrap items-center gap-2"><Pill tier={issue.tier} /><b>{issue.work}：{issue.short}</b></p>
      <p className="mt-1 text-sm text-sub">{issue.reasons.join("・")}</p>
      <p className="mt-1">{issue.action}</p>
      <Voices issue={issue} />
      <Link href={issue.href} className="mt-2 inline-block font-bold text-main underline underline-offset-4">{issue.button}</Link>
    </li>
  );
}

function Person({ t, issues, now }: { t: Trainee; issues: Issue[]; now: string }) {
  const { data } = useStore();
  const s = traineeStatus(data, t, now);
  const w = workload(data, t, now);
  const others = [...new Set(issues.flatMap((x) => x.points))].filter((x) => x !== issues[0].short);
  return (
    <section aria-label={t.name} className={cardCls}>
      <div className="flex items-center gap-3">
        <Avatar name={t.name} />
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-xl font-bold">{t.name}</h3>
          <p className="text-sm text-sub">入社{daysBetween(t.startDate, now) + 1}日目</p>
        </div>
        {issues[0] && <Pill tier={issues[0].tier} />}
      </div>

      <div className="mt-4 flex items-baseline justify-between gap-2"><b>レベル{s.level}</b><span className="text-sm text-sub">{s.label}</span></div>
      <div role="img" aria-label={`5段階中${s.level}`} className="mt-1 flex gap-1">
        {LEVELS.map((l, i) => <span key={l} title={`レベル${i + 1} ${l}`} className={`h-3 flex-1 rounded-sm ${i < s.level ? "bg-chart" : "bg-line"}`} />)}
      </div>

      <div className="my-4">
        {issues.length ? <MainIssue issue={issues[0]} /> : (
          <div className="rounded-lg bg-main-soft p-4">
            <p className="font-bold text-ok">✓ つまずきなし</p>
            <p className="mt-2 font-bold">→ {s.action}</p>
          </div>
        )}
      </div>

      {others.length > 0 && (
        <div className="mb-4">
          <p className="text-sm text-sub">ほかのつまずき</p>
          <ul className="mt-1 flex flex-wrap gap-1.5">{others.map((x) => <li key={x} className="rounded-md bg-voice px-2 py-0.5 text-sm">{x}</li>)}</ul>
        </div>
      )}

      <dl className="space-y-2">
        {skillScores(data, t).map((x) => (
          <div key={x.skill} className="grid grid-cols-[6.5rem_1fr_2.75rem] items-center gap-2" title={x.skill}>
            <dt className="flex items-center gap-2 text-sm"><SkillIcon skill={x.skill} className="size-4 text-sub" />{SKILL_SHORT[x.skill]}</dt>
            <dd aria-hidden className="h-2 rounded-sm bg-line"><div className="h-full rounded-sm bg-chart" style={{ width: `${x.percent}%` }} /></dd>
            <dd className="text-right text-sm tabular-nums">{x.percent}%</dd>
          </div>
        ))}
      </dl>

      <p className="mt-4 flex items-baseline justify-between border-t border-line pt-3">
        <span className="text-sm text-sub">仕事量</span>
        {w.clients.length ? <b>{w.label}<span className="ml-1 text-sm font-normal text-sub">月{w.total}件</span></b> : <Link href="/clients" className="font-bold text-main underline underline-offset-4">客先を登録</Link>}
      </p>
      {w.pace !== null && (
        <p className="mt-1 flex items-baseline justify-between">
          <span className="text-sm text-sub">仕事量を加味した進み</span>
          <b>{w.adjusted}%{w.adjusted !== w.pace && <span className="ml-1 text-sm font-normal text-sub">元は{w.pace}%</span>}</b>
        </p>
      )}

      <details className="mt-3">
        <summary className="font-bold text-main">くわしく見る</summary>
        <p className="mt-3">{w.view}</p>
        {s.next && (
          <p className="mt-3"><span className="block text-sm text-sub">次の目標</span><b>{s.next.goal.title}</b>
            <span className={`block text-sm ${s.next.left < 0 ? "font-bold text-bad" : "text-sub"}`}>{dueText(s.next.left)}・達成度{s.next.p.percent}%</span>
            {s.next.p.memo && <span className="block text-sm text-sub">メモ：{s.next.p.memo}</span>}
          </p>
        )}
        {issues.length > 0 && <ol className="mt-4 space-y-4">{issues.map((x) => <IssueDetail key={x.key} issue={x} />)}</ol>}
        <Link href={`/goals?trainee=${t.id}`} className={`${linkBtn} mt-4 border-line hover:bg-main-soft`}>進み具合を記録する</Link>
      </details>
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
      <h1 className="sr-only">全体の状況</h1>
      <CommonIssues />
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-xl font-bold">一人ひとりの今と次の一手</h2>
        <p className="text-sm text-sub">急ぐ順・{jpDate(now)}</p>
      </div>
      {!people.length && <p className="text-sub">「目標と進み具合」から新人を登録してください。</p>}
      <div className="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
        {people.map(({ t, issues }) => <Person key={t.id} t={t} issues={issues} now={now} />)}
      </div>

      {anonymous.length > 0 && (
        <details className={`${cardCls} mt-4`}>
          <summary className="font-bold">匿名の声・一覧にいない人の声（{anonymous.reduce((n, x) => n + x.voices.length, 0)}件）</summary>
          <ol className="mt-4 space-y-4">{anonymous.map((x) => <IssueDetail key={x.key} issue={x} />)}</ol>
        </details>
      )}

      <details className="mt-6">
        <summary className="font-bold text-main">全体の数字と、順番・レベルの決め方</summary>
        <dl className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {kpis.map(([k, v]) => <div key={k} className={cardCls}><dt className="text-sub">{k}</dt><dd className="text-2xl font-bold">{v}</dd></div>)}
        </dl>
        <div className={`${cardCls} mt-3 space-y-2`}>
          <p><b>今日中に</b>：深刻度「高」の声が未対応。<b>今週中に</b>：深刻度「中」の声、または期限切れ・期限間近・要フォローの目標がある。<b>様子を見る</b>：深刻度「低」の声だけ。</p>
          <p><b>レベル</b>：目標の達成率で決まります。1は0%、2は40%未満、3は70%未満、4は100%未満、5はすべて達成です。</p>
          <p><b>管理・メール・電話・システム</b>：関係する目標の達成度の平均です。</p>
          <p><b>仕事量</b>：担当客先の月間件数の合計を、1人分の目安（月{data.standardLoad}件）と比べます。120%以上は「多い」、80%未満は「少なめ」です。</p>
          <p><b>仕事量を加味した進み</b>：期限が来た目標の達成度の平均に、目安を超えた分を上乗せします（最大1.3倍）。仕事量が少なくても下げません。</p>
        </div>
      </details>
    </>
  );
}
