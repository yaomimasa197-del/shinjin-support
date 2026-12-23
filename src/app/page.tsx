"use client";

import Link from "next/link";
import { cardCls, PageHead, Quote, Tag } from "@/components/ui";
import { buildIssues, commonIssues, dueText, Issue, LEVELS, skillScores, Tier, traineeStatus, voiceName, workload } from "@/lib/analysis";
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
    <>
      <IssueItems issues={issues.slice(0, 2)} from={0} />
      {issues.length > 2 && (
        <details className="mt-4 border-t border-line pt-4">
          <summary className="font-bold text-main">ほかの課題を見る（{issues.length - 2}件）</summary>
          <div className="mt-4"><IssueItems issues={issues.slice(2)} from={2} /></div>
        </details>
      )}
    </>
  );
}

function IssueItems({ issues, from }: { issues: Issue[]; from: number }) {
  return (
    <ol className="space-y-4">
      {issues.map((x, n) => ({ x, n, i: n + from })).map(({ x, n, i }) => (
        <li key={x.key} className={n ? "border-t border-line pt-4" : ""}>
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

function CommonIssues() {
  const { data } = useStore();
  const list = commonIssues(data).slice(0, 3);
  if (!list.length) return null;
  return (
    <section aria-labelledby="common" className={`${cardCls} mb-6`}>
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="common" className="text-xl font-bold">みんなに多いつまずき</h2>
        <Link href="/frictions" className="font-bold text-main underline underline-offset-4">すべての声を見る</Link>
      </div>
      <ol className="grid gap-5 lg:grid-cols-3">
        {list.map((x, i) => (
          <li key={x.theme.id} className="flex flex-col">
            <h3 className="font-bold">{i + 1}. {x.theme.label}</h3>
            <p><span className="text-2xl font-bold">{x.voices.length}件</span>{x.people.length > 0 && <span className="ml-2">{x.people.join("・")}</span>}</p>
            <p className="text-sm text-sub">{x.works.join("、")}{x.open > 0 && `（未対応 ${x.open}件）`}</p>
            <p className="my-2 rounded-lg bg-main-soft p-3"><b className="block text-sm text-main">みんなにまとめて教えるなら</b>{x.theme.tip}</p>
            <details className="mb-2">
              <summary className="font-bold text-main">本人の言葉を読む</summary>
              <ul className="mt-2 space-y-3">
                {x.voices.map((f) => <li key={f.id}><Quote text={f.quote} /><p className="mt-1 text-sub">{voiceName(data, f)}・{jpDate(f.date)} <Tag value={f.status} /></p></li>)}
              </ul>
            </details>
            <Link href={`/frictions?theme=${x.theme.id}`} className={`${linkBtn} mt-auto self-start border-line hover:bg-main-soft`}>この種類の声を見る</Link>
          </li>
        ))}
      </ol>
    </section>
  );
}

function Person({ t, issues, now }: { t: Trainee; issues: Issue[]; now: string }) {
  const { data } = useStore();
  const s = traineeStatus(data, t, now);
  const w = workload(data, t, now);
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
        <dl className="mt-4 space-y-2">
          {skillScores(data, t).map((x) => (
            <div key={x.skill}>
              <div className="flex justify-between gap-2 text-sm"><dt>{x.skill}</dt><dd className="tabular-nums">{x.percent}%</dd></div>
              <div aria-hidden className="h-1.5 rounded-sm bg-line"><div className="h-full rounded-sm bg-chart" style={{ width: `${x.percent}%` }} /></div>
            </div>
          ))}
        </dl>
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
        <div className="mb-5 rounded-lg border border-line p-3">
          <dl className="flex flex-wrap gap-x-8 gap-y-2">
            <div><dt className="text-sm text-sub">仕事量</dt><dd className="font-bold">{w.clients.length ? <>{w.label}<span className="font-normal text-sub">（{w.clients.length}社・月{w.total}件、目安の{w.load}%）</span></> : "未登録"}</dd></div>
            <div><dt className="text-sm text-sub">予定に対する進み</dt><dd className="font-bold">{w.pace === null ? "期限が来た目標はまだありません" : `${w.pace}%`}</dd></div>
            {w.pace !== null && w.adjusted !== w.pace && <div><dt className="text-sm text-sub">仕事量を加味した進み</dt><dd className="font-bold">{w.adjusted}%</dd></div>}
          </dl>
          <p className="mt-2">{w.view}{!w.clients.length && <> <Link href="/clients" className="font-bold text-main underline underline-offset-4">客先を登録する</Link></>}</p>
        </div>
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
      <PageHead title="今の課題と次の一手" lead={`${jpDate(now)}時点。みんなに共通するつまずきと、一人ひとりの次の一手をまとめています。`} />
      <CommonIssues />
      <h2 className="text-xl font-bold">一人ひとりの課題</h2>
      <p className="mb-3 text-sub">急いで声をかけたい人から順に並んでいます。</p>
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
          <p><b>レベル</b>：目標の達成率で決まります。1は0%、2は40%未満、3は70%未満、4は100%未満、5はすべて達成です。「メール対応」などの力は、関係する目標の達成度の平均です。</p>
          <p><b>仕事量</b>：担当客先の月間件数の合計を、1人分の目安（月{data.standardLoad}件）と比べます。120%以上は「多い」、80%未満は「少なめ」です。</p>
          <p><b>仕事量を加味した進み</b>：期限が来た目標の達成度の平均に、目安を超えた分を上乗せします（最大1.3倍）。100%以上なら、仕事量のわりに順調と見ます。仕事量が少なくても下げません。</p>
        </div>
      </details>
    </>
  );
}
