"use client";

import Link from "next/link";
import { Bars, cardCls, Meter, PageHead, Quote, Tag } from "@/components/ui";
import { buildAlerts, countByGuide, dueDate, getProgress, guideName } from "@/lib/analysis";
import { useStore } from "@/lib/store";
import { GOAL_STATUSES } from "@/lib/types";
import { addDays, daysBetween, jpDate, today } from "@/lib/util";

export default function Dashboard() {
  const { data } = useStore();
  const now = today();
  const alerts = buildAlerts(data, now);
  const people = data.trainees.map((t) => {
    const items = data.goals.map((g) => ({ g, p: getProgress(data, t.id, g.id) }));
    const done = items.filter((x) => x.p.status === "達成").length;
    return {
      t, items, done,
      rate: items.length ? Math.round((done / items.length) * 100) : 0,
      late: items.filter((x) => x.p.status !== "達成" && dueDate(t, x.g) < now).length,
      follow: items.filter((x) => x.p.status === "要フォロー").length,
      alert: alerts.find((a) => a.who === t.name),
    };
  });
  const sum = (f: (p: (typeof people)[number]) => number) => people.reduce((n, p) => n + f(p), 0);
  const recent = data.frictions.filter((f) => f.date >= addDays(now, -6) && f.date <= now).length;
  const open = data.frictions.filter((f) => f.status === "未対応");
  const latest = [...data.frictions].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3);
  const kpis = [
    ["達成した目標", `${sum((p) => p.done)} / ${data.goals.length * people.length}`, "/goals"],
    ["期限を過ぎた目標", `${sum((p) => p.late)}件`, "/goals"],
    ["要フォローの目標", `${sum((p) => p.follow)}件`, "/goals"],
    ["直近7日のつまずきの声", `${recent}件`, "/frictions"],
  ];

  return (
    <>
      <PageHead title="全体の状況" lead={`${jpDate(now)}時点。上から順に確認すると、次に指導することが分かります。`} />
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {kpis.map(([label, value, href]) => (
          <Link key={label} href={href} className={`${cardCls} hover:border-main`}>
            <span className="text-sub">{label}</span>
            <span className="block text-3xl font-bold">{value}</span>
          </Link>
        ))}
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[3fr_2fr]">
        <section className={cardCls}>
          <h2 className="mb-3 text-lg font-bold">次に指導すること（{alerts.length}件）</h2>
          {!alerts.length && <p className="text-sub">急ぎの対応はありません。</p>}
          <ul className="divide-y divide-line">
            {alerts.slice(0, 6).map((a) => (
              <li key={a.id} className="py-3">
                <Link href={a.href} className="block rounded-lg hover:bg-main-soft">
                  <span className={`mr-2 font-bold ${a.level === "急ぎ" ? "text-bad" : "text-warn"}`}>{a.level === "急ぎ" ? "! 急ぎ" : "△ 注意"}</span>
                  <b>{a.who}：{a.title}</b>
                  <span className="block text-sub">{a.reason}</span>
                  <span className="block">次の一手：{a.next}</span>
                </Link>
              </li>
            ))}
          </ul>
          {alerts.length > 6 && <p className="text-sub">ほか{alerts.length - 6}件は「目標と進み具合」「つまずきの声」で確認できます。</p>}
        </section>
        <section className={cardCls}>
          <h2 className="mb-3 text-lg font-bold">今つまずいている業務（未対応の声）</h2>
          <Bars rows={countByGuide(data, open).slice(0, 5)} empty="未対応の声はありません。" />
        </section>
      </div>

      <h2 className="mb-3 mt-8 text-lg font-bold">新人ごとの達成率</h2>
      {!people.length && <p className="text-sub">「目標と進み具合」から新人を登録してください。</p>}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {people.map(({ t, items, done, rate, late }) => (
          <Link key={t.id} href={`/goals?trainee=${t.id}`} className={`${cardCls} hover:border-main`}>
            <b className="text-lg">{t.name}</b>
            <span className="ml-2 text-sub">入社{daysBetween(t.startDate, now) + 1}日目</span>
            <p className="mb-1 mt-2"><span className="text-3xl font-bold">{rate}%</span> <span className="text-sub">{items.length}件中{done}件 達成</span></p>
            <Meter value={rate} label={`${t.name}の達成率`} />
            <p className="mt-3 flex flex-wrap gap-1.5">
              {GOAL_STATUSES.map((s) => {
                const n = items.filter((x) => x.p.status === s).length;
                return n > 0 && <span key={s}><Tag value={s} /> {n}</span>;
              })}
            </p>
            {late > 0 && <p className="mt-2 font-bold text-bad">! 期限超過 {late}件</p>}
          </Link>
        ))}
      </div>

      <h2 className="mb-3 mt-8 text-lg font-bold">最新のつまずきの声（原文）</h2>
      <div className="space-y-4">
        {latest.map((f) => (
          <Link key={f.id} href={`/frictions?open=${f.id}`} className={`${cardCls} block hover:border-main`}>
            <Quote text={f.quote} />
            <p className="mt-2 text-sub">{f.speaker}・{jpDate(f.date)}・{guideName(data, f.guideId)} <Tag value={f.status} /></p>
          </Link>
        ))}
      </div>
    </>
  );
}
