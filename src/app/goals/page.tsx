"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Button, cardCls, ConfirmButton, Field, inputCls, Modal, PageHead, Select, Tag } from "@/components/ui";
import { dueDate, getProgress, guideName, traineeStatus } from "@/lib/analysis";
import { useStore } from "@/lib/store";
import { Goal, GOAL_STATUSES, GoalStatus, Period, PERIODS, Progress, Trainee } from "@/lib/types";
import { jpDate, newId, today } from "@/lib/util";

function Goals() {
  const { data, update, setNotice } = useStore();
  const [who, setWho] = useState(useSearchParams().get("trainee") ?? "");
  const [period, setPeriod] = useState<Period | "">("");
  const [status, setStatus] = useState<GoalStatus | "">("");
  const [goal, setGoal] = useState<Goal | null>(null);
  const [person, setPerson] = useState<Trainee | null>(null);
  const now = today();

  const upsert = <T extends { id: string }>(list: T[], x: T) => (list.some((y) => y.id === x.id) ? list.map((y) => (y.id === x.id ? x : y)) : [...list, x]);
  const setP = (p: Progress) => update((d) => ({ ...d, progress: [...d.progress.filter((x) => x.goalId !== p.goalId || x.traineeId !== p.traineeId), p] }));
  const changeStatus = (p: Progress, s: GoalStatus) =>
    setP({ ...p, status: s, percent: s === "達成" ? 100 : s === "未着手" ? 0 : Math.min(p.percent, 95) });
  const changePercent = (p: Progress, n: number) =>
    setP({ ...p, percent: n, status: n === 100 ? "達成" : p.status === "達成" || (p.status === "未着手" && n > 0) ? "進行中" : p.status });

  const goals = data.goals.filter((g) => !period || g.period === period).sort((a, b) => a.dueDays - b.dueDays);
  const people = data.trainees.filter((t) => !who || t.id === who);

  return (
    <>
      <PageHead art="goals" title="目標と進み具合" lead="いつまでに何ができてほしいかを決め、今の状況を記録します。変更は自動で保存されます。">
        <span className="flex flex-wrap gap-2">
          <Button onClick={() => setPerson({ id: newId(), name: "", startDate: now })}>新人を追加</Button>
          <Button kind="main" onClick={() => setGoal({ id: newId(), title: "", description: "", period: "入社1週目", dueDays: 7, guideId: null })}>目標を追加</Button>
        </span>
      </PageHead>
      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        <Field label="新人"><Select value={who} onChange={setWho} options={[{ value: "", label: "全員" }, ...data.trainees.map((t) => ({ value: t.id, label: t.name }))]} /></Field>
        <Field label="時期"><Select value={period} onChange={setPeriod} options={[{ value: "", label: "すべて" }, ...PERIODS]} /></Field>
        <Field label="状況"><Select value={status} onChange={setStatus} options={[{ value: "", label: "すべて" }, ...GOAL_STATUSES]} /></Field>
      </div>

      {people.map((t) => {
        const rows = goals.map((g) => ({ g, p: getProgress(data, t.id, g.id) })).filter((x) => !status || x.p.status === status);
        const lv = traineeStatus(data, t, now);
        return (
          <section key={t.id} className={`${cardCls} mb-6`}>
            <div className="mb-2 flex flex-wrap items-center gap-3">
              <h2 className="text-lg font-bold">{t.name}</h2><span className="text-sub">{jpDate(t.startDate)}入社・レベル{lv.level}（{lv.label}）</span>
              <Button className="ml-auto" onClick={() => setPerson(t)}>名前・入社日を直す</Button>
            </div>
            {!rows.length && <p className="text-sub">この条件に合う目標はありません。</p>}
            {rows.map(({ g, p }) => {
              const due = dueDate(t, g);
              const late = p.status !== "達成" && due < now;
              return (
                <div key={g.id} className="grid gap-3 border-t border-line py-4 md:grid-cols-[2fr_1fr_2fr]">
                  <div>
                    <b>{g.title}</b>
                    <p className={late ? "font-bold text-bad" : "text-sub"}>{jpDate(due)}まで（{g.period}）{late && " ! 期限超過"}</p>
                    <Tag value={p.status} />
                  </div>
                  <div className="space-y-2">
                    <Select label={`${t.name} ${g.title}の状況`} value={p.status} options={GOAL_STATUSES} onChange={(s) => changeStatus(p, s)} />
                    <label className="block">達成度 {p.percent}%
                      <input type="range" min={0} max={100} step={5} value={p.percent} className="w-full accent-main" onChange={(e) => changePercent(p, Number(e.target.value))} />
                    </label>
                  </div>
                  <textarea aria-label={`${t.name} ${g.title}の指導者メモ`} placeholder="指導者メモ" rows={3} className={inputCls} value={p.memo} onChange={(e) => setP({ ...p, memo: e.target.value })} />
                </div>
              );
            })}
          </section>
        );
      })}

      <section className={cardCls}>
        <h2 className="mb-2 text-lg font-bold">目標の一覧（全員共通）</h2>
        {goals.map((g) => (
          <div key={g.id} className="flex flex-wrap items-center gap-3 border-t border-line py-3">
            <div className="min-w-0 flex-1 basis-60"><b>{g.title}</b><p className="text-sub">入社{g.dueDays}日後まで・{guideName(data, g.guideId)}</p><p>{g.description}</p></div>
            <Button onClick={() => setGoal(g)}>編集</Button>
            <ConfirmButton label="削除" confirm="記録ごと削除する" onConfirm={() => update((d) => ({ ...d, goals: d.goals.filter((x) => x.id !== g.id), progress: d.progress.filter((x) => x.goalId !== g.id) }))} />
          </div>
        ))}
      </section>

      {goal && (
        <Modal title="目標を決める" onClose={() => setGoal(null)}>
          <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); update((d) => ({ ...d, goals: upsert(d.goals, goal) })); setGoal(null); setNotice("目標を保存しました"); }}>
            <Field label="できるようになってほしいこと"><input required pattern=".*\S.*" className={inputCls} value={goal.title} onChange={(e) => setGoal({ ...goal, title: e.target.value })} /></Field>
            <Field label="達成とみなす基準"><textarea className={inputCls} value={goal.description} onChange={(e) => setGoal({ ...goal, description: e.target.value })} /></Field>
            <Field label="時期"><Select value={goal.period} options={PERIODS} onChange={(p) => setGoal({ ...goal, period: p })} /></Field>
            <Field label="期限" hint="入社日から何日後か"><input type="number" required min={0} max={730} className={inputCls} value={goal.dueDays} onChange={(e) => setGoal({ ...goal, dueDays: Math.round(Number(e.target.value)) })} /></Field>
            <Field label="関連する手順書" hint="「メール対応」などの力の集計にも使います"><Select value={goal.guideId ?? ""} options={[{ value: "", label: "なし" }, ...data.guides.map((g) => ({ value: g.id, label: g.title }))]} onChange={(v) => setGoal({ ...goal, guideId: v || null })} /></Field>
            <Button kind="main" type="submit">目標を保存する</Button>
          </form>
        </Modal>
      )}
      {person && (
        <Modal title="新人の登録" onClose={() => setPerson(null)}>
          <form className="space-y-4" onSubmit={(e) => {
            e.preventDefault();
            update((d) => ({ ...d, trainees: upsert(d.trainees, person) }));
            setPerson(null); setNotice("新人の情報を保存しました");
          }}>
            <Field label="名前" hint="「新人Aさん」などの呼び名でもかまいません"><input required pattern=".*\S.*" className={inputCls} value={person.name} onChange={(e) => setPerson({ ...person, name: e.target.value })} /></Field>
            <Field label="入社日"><input type="date" required className={inputCls} value={person.startDate} onChange={(e) => setPerson({ ...person, startDate: e.target.value })} /></Field>
            <div className="flex flex-wrap gap-2">
              <Button kind="main" type="submit">保存する</Button>
              {data.trainees.some((t) => t.id === person.id) && <ConfirmButton label="この新人を削除" confirm="進み具合の記録ごと削除する" onConfirm={() => {
                update((d) => ({ ...d, trainees: d.trainees.filter((t) => t.id !== person.id), progress: d.progress.filter((p) => p.traineeId !== person.id),
                  clients: d.clients.map((c) => (c.traineeId === person.id ? { ...c, traineeId: null } : c)),
                  // 声は残し、誰の言葉だったかも名前で残す
                  frictions: d.frictions.map((f) => (f.traineeId === person.id ? { ...f, traineeId: null, speaker: person.name } : f)) }));
                setWho(""); setPerson(null);
              }} />}
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}

/** 別の画面からのリンクで開き直したとき、選択や絞り込みを作り直す */
function Keyed() {
  return <Goals key={useSearchParams().toString()} />;
}

export default function Page() {
  return <Suspense><Keyed /></Suspense>;
}
