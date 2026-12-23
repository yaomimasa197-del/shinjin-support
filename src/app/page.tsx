"use client";

import Link from "next/link";
import { BLOOM, Character, characterColor, Plant } from "@/components/art";
import { SKILL_COLOR, SKILL_SHORT, SkillBadge } from "@/components/icons";
import { cardCls, Quote, Tag } from "@/components/ui";
import { achievements, buildIssues, commonIssues, dueText, Issue, LEVELS, skillScores, Tier, traineeStatus, workload } from "@/lib/analysis";
import { themesOf } from "@/lib/points";
import { useStore } from "@/lib/store";
import { Trainee } from "@/lib/types";
import { addDays, daysBetween, jpDate, today } from "@/lib/util";

const TIER_CLS: Record<Tier, string> = {
  今日中に: "bg-bad text-white",
  今週中に: "bg-[#ffe2ae] text-[#6b3f00]",
  様子を見る: "bg-page text-sub",
};
const linkBtn = "inline-block whitespace-nowrap rounded-lg border px-4 py-2 font-bold";

const Pill = ({ tier }: { tier: Tier }) => <span className={`whitespace-nowrap rounded-md px-2 py-0.5 text-sm font-bold ${TIER_CLS[tier]}`}>{tier}</span>;

function CommonIssues() {
  const { data } = useStore();
  const indexOf = (name: string) => data.trainees.findIndex((t) => t.name === name);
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
            <Link href={`/frictions?theme=${encodeURIComponent(x.theme.id)}`} title={x.theme.tip} className={`${cardCls} flex h-full items-start gap-3 hover:border-main`}>
              <SkillBadge skill={x.theme.skill} />
              <span className="min-w-0 flex-1">
                <span className="block font-bold leading-snug">{x.theme.short}</span>
                <span className="mt-1 flex flex-wrap gap-x-2">{x.people.map((n) => <span key={n} className="flex items-center gap-1 text-sm">{indexOf(n) >= 0 && <Character index={indexOf(n)} className="size-6" />}{n}</span>)}</span>
                <span className="mt-1 block text-sm text-main">→ {x.theme.todo}</span>
              </span>
              <span className="whitespace-nowrap font-bold">{x.voices.length}件</span>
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
    <div className="rounded-lg p-4" style={{ background: SKILL_COLOR[issue.skill].bg }}>
      <p className="flex items-center gap-2 text-sm"><SkillBadge skill={issue.skill} small />{issue.work}</p>
      <p className="mt-1 text-lg font-bold leading-snug">{issue.short}</p>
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

/** できるようになったこと。新しい3件を見せ、残りは一覧へ */
function Wins({ t, done, total }: { t: Trainee; done: number; total: number }) {
  const { data } = useStore();
  const { solved, checking } = achievements(data, t);
  const list = (status: string) => `/frictions?who=${t.id}&status=${encodeURIComponent(status)}`;
  return (
    <section aria-label={`${t.name}のできるようになったこと`} className="mb-4 rounded-lg bg-[#e9f6ec] p-4">
      <h4 className="flex items-center gap-2 font-bold">できるようになったこと<span className="ml-auto text-lg">{solved.length}件</span></h4>
      {solved.length > 0 ? (
        <ul className="mt-2 space-y-1">
          {solved.slice(0, 3).map((f) => (
            <li key={f.id}><Link href={`/frictions?who=${t.id}&open=${f.id}`} title={f.quote} className="flex items-baseline gap-2 hover:underline"><span aria-hidden className="font-bold text-ok">✓</span><span className="min-w-0 flex-1">{themesOf(f)[0].short}</span><span className="text-sm text-sub">{jpDate(f.solvedAt ?? f.date)}</span></Link></li>
          ))}
        </ul>
      ) : <p className="mt-2 text-sm text-sub">解決した声に「解決した」を押すと、ここに並びます。</p>}
      <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
        <span>達成した目標 <b>{done}/{total}</b></span>
        {solved.length > 3 && <Link href={list("解決した")} className="font-bold text-main underline underline-offset-4">すべて見る</Link>}
        {checking.length > 0 && <Link href={`/frictions?who=${t.id}&open=${checking[0].id}`} className="font-bold text-main underline underline-offset-4">解決したか確認する {checking.length}件</Link>}
      </p>
    </section>
  );
}

function Person({ t, issues, now }: { t: Trainee; issues: Issue[]; now: string }) {
  const { data } = useStore();
  const s = traineeStatus(data, t, now);
  const w = workload(data, t, now);
  const index = data.trainees.findIndex((x) => x.id === t.id);
  // 達成した目標と、解決したつまずきの数だけ植物が育つ
  const grown = s.done.length + achievements(data, t).solved.length;
  const others = [...new Set(issues.flatMap((x) => x.points))].filter((x) => x !== issues[0].short);
  return (
    <section aria-label={t.name} className={cardCls}>
      <div className="-mx-5 -mt-5 flex items-center gap-3 rounded-t-[11px] px-5 py-3" style={{ background: `color-mix(in srgb, ${characterColor(index)} 50%, white)` }}>
        <Character index={index} />
        <div className="min-w-0 flex-1">
          <h3 className="break-words text-xl font-bold">{t.name}</h3>
          <p className="text-sm text-sub">入社{daysBetween(t.startDate, now) + 1}日目</p>
        </div>
        {issues[0] && <Pill tier={issues[0].tier} />}
      </div>

      <div className="mt-4 flex items-center gap-3">
        <Plant count={grown} />
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-baseline justify-between gap-x-2"><b>レベル{s.level}</b><span className="text-sm text-sub">{s.label}</span></p>
          <div role="img" aria-label={`5段階中${s.level}`} className="mt-1 flex gap-1">
            {LEVELS.map((l, i) => <span key={l} title={`レベル${i + 1} ${l}`} className={`h-2 flex-1 rounded-sm ${i < s.level ? "bg-[#3f9d63]" : "bg-line"}`} />)}
          </div>
          <p className="mt-1 text-sm text-sub">達成 {grown}個・{grown < BLOOM ? `あと${BLOOM - grown}個で花が咲きます` : "花が咲きました"}</p>
        </div>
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

      <Wins t={t} done={s.done.length} total={s.items.length} />

      <dl className="space-y-2">
        {skillScores(data, t).map((x) => (
          <div key={x.skill} className="grid grid-cols-[6.5rem_1fr_2.75rem] items-center gap-2" title={x.skill}>
            <dt className="flex items-center gap-2 text-sm"><SkillBadge skill={x.skill} small />{SKILL_SHORT[x.skill]}</dt>
            <dd aria-hidden className="h-2 rounded-sm bg-line"><div className="h-full rounded-sm" style={{ width: `${x.percent}%`, background: SKILL_COLOR[x.skill].fg }} /></dd>
            <dd className="text-right text-sm tabular-nums">{x.percent}%</dd>
          </div>
        ))}
      </dl>

      <p className="mt-4 flex items-center justify-between border-t border-line pt-3">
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
  const solvedThisWeek = data.frictions.filter((f) => f.status === "解決した" && f.solvedAt && f.solvedAt >= addDays(now, -6) && f.solvedAt <= now).length;
  const urgent = people.filter((x) => x.issues[0]?.tier === "今日中に").map((x) => x.t.name);
  const kpis = [
    ["達成した目標", `${total((p) => p.done.length)} / ${total((p) => p.items.length)}`],
    ["期限を過ぎた目標", `${total((p) => p.late)}件`],
    ["解決したつまずき", `${data.frictions.filter((f) => f.status === "解決した").length}件`],
    ["未対応の声", `${data.frictions.filter((f) => f.status === "未対応").length}件`],
    ["直近7日の声", `${data.frictions.filter((f) => f.date >= addDays(now, -6) && f.date <= now).length}件`],
  ];

  return (
    <>
      <h1 className="text-2xl font-bold">全体の状況</h1>
      <p className="mb-7 mt-1">
        {urgent.length ? <>今日声をかける人：<b className="text-bad">{urgent.join("・")}</b></> : "急ぎの困りごとはありません"}
        {solvedThisWeek > 0 && <span className="ml-4 whitespace-nowrap text-sub">この7日で解決 {solvedThisWeek}件</span>}
      </p>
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
        <dl className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-5">
          {kpis.map(([k, v]) => <div key={k} className={cardCls}><dt className="text-sub">{k}</dt><dd className="text-2xl font-bold">{v}</dd></div>)}
        </dl>
        <div className={`${cardCls} mt-3 space-y-2`}>
          <p><b>今日中に</b>：深刻度「高」の声が未対応。<b>今週中に</b>：深刻度「中」の声、または期限切れ・期限間近・要フォローの目標がある。<b>様子を見る</b>：深刻度「低」の声だけ。</p>
          <p><b>レベル</b>：目標の達成率で決まります。1は0%、2は40%未満、3は70%未満、4は100%未満、5はすべて達成です。</p>
          <p><b>植物</b>：達成した目標と解決したつまずきが1つ増えるたびに育ちます。{BLOOM}個で花が咲き、その後も小さな花が増えます。</p>
          <p><b>管理・メール・電話・システム</b>：関係する目標の達成度の平均です。</p>
          <p><b>仕事量</b>：担当客先の月間件数の合計を、1人分の目安（月{data.standardLoad}件）と比べます。120%以上は「多い」、80%未満は「少なめ」です。</p>
          <p><b>仕事量を加味した進み</b>：期限が来た目標の達成度の平均に、目安を超えた分を上乗せします（最大1.3倍）。仕事量が少なくても下げません。</p>
        </div>
      </details>
    </>
  );
}
