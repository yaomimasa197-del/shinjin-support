"use client";

import { useState } from "react";
import { Button, cardCls, ConfirmButton, Field, inputCls, Modal, PageHead, Select } from "@/components/ui";
import { clientTotal, workload } from "@/lib/analysis";
import { useStore } from "@/lib/store";
import { Client } from "@/lib/types";
import { newId, today } from "@/lib/util";

const COUNTS = [
  ["orders", "受注"],
  ["purchases", "発注"],
  ["inquiries", "見積・納期回答など"],
] as const;

export default function Clients() {
  const { data, update, setNotice } = useStore();
  const [editing, setEditing] = useState<Client | null>(null);
  const [standard, setStandard] = useState<string | null>(null);
  const now = today();
  const people = [...data.trainees.map((t) => ({ value: t.id, label: t.name })), { value: "", label: "担当なし" }];
  const loads = data.trainees.map((t) => ({ t, w: workload(data, t, now) }));
  const max = Math.max(data.standardLoad, ...loads.map((x) => x.w.total));
  const groups = [...data.trainees.map((t) => ({ id: t.id as string | null, name: t.name })), { id: null, name: "担当なし" }]
    .map((g) => ({ ...g, clients: data.clients.filter((c) => c.traineeId === g.id) }))
    .filter((g) => g.clients.length);

  // 入力途中の空欄や0は保存せず、欄を離れたら最後に保存した値へ戻す
  const changeStandard = (v: string) => {
    setStandard(v);
    const n = Math.round(Number(v));
    if (n > 0) update((d) => ({ ...d, standardLoad: n }));
  };

  return (
    <>
      <PageHead art="clients" title="担当客先と仕事量" lead="客先ごとの月間件数から、一人ひとりの仕事量を比べます。件数はおおよそでかまいません。">
        <Button kind="main" onClick={() => setEditing({ id: newId(), name: "", traineeId: data.trainees[0]?.id ?? null, orders: 0, purchases: 0, inquiries: 0 })}>客先を追加</Button>
      </PageHead>

      <section className={`${cardCls} mb-6`}>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <h2 className="text-lg font-bold">仕事量の比較（1か月の件数）</h2>
          <label className="flex items-center gap-2">1人分の目安：月
            <input type="number" min={1} className={`${inputCls} !w-24`} value={standard ?? data.standardLoad} onChange={(e) => changeStandard(e.target.value)} onBlur={() => setStandard(null)} />件
          </label>
        </div>
        {!loads.length && <p className="text-sub">新人がまだ登録されていません。</p>}
        <ul className="space-y-4">
          {loads.map(({ t, w }) => (
            <li key={t.id} title={`${t.name}：月${w.total}件（目安の${w.load}%）`}>
              <div className="flex flex-wrap justify-between gap-x-3">
                <b>{t.name}</b>
                <span>{w.clients.length ? <><b>{w.label}</b>・月{w.total}件（目安の{w.load}%）</> : "客先が未登録"}</span>
              </div>
              <div className="relative mt-1 h-3 rounded-sm bg-page">
                <div className="h-full rounded-r bg-chart" style={{ width: `${(w.total / max) * 100}%` }} />
                <span aria-hidden className="absolute -inset-y-1 w-0.5 bg-ink" style={{ left: `calc(${(data.standardLoad / max) * 100}% - 2px)` }} />
              </div>
            </li>
          ))}
        </ul>
        {loads.length > 0 && <p className="mt-3 text-sm text-sub">黒い縦線が、1人分の目安（月{data.standardLoad}件）です。</p>}
      </section>

      {!groups.length && <p className="text-sub">客先がまだ登録されていません。「客先を追加」から登録してください。</p>}
      {groups.map((g) => (
        <section key={g.id ?? "none"} className={`${cardCls} mb-5`}>
          <h2 className="mb-2 text-lg font-bold">{g.name}</h2>
          <div className="relative overflow-x-auto">
            <table className="w-full min-w-[38rem] text-left">
              <thead className="text-sm text-sub">
                <tr><th className="py-1 font-normal">客先</th>{COUNTS.map(([k, l]) => <th key={k} className="px-2 text-right font-normal">{l}</th>)}<th className="px-2 text-right font-normal">合計</th><th><span className="sr-only">操作</span></th></tr>
              </thead>
              <tbody>
                {g.clients.map((c) => (
                  <tr key={c.id} className="border-t border-line">
                    <th className="py-2">{c.name}</th>
                    {COUNTS.map(([k]) => <td key={k} className="px-2 text-right tabular-nums">{c[k]}</td>)}
                    <td className="px-2 text-right font-bold tabular-nums">{clientTotal(c)}</td>
                    <td className="py-2 text-right"><Button onClick={() => setEditing(c)}>編集</Button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}

      {editing && (
        <Modal title="担当客先の登録" onClose={() => setEditing(null)}>
          <form className="space-y-4" onSubmit={(e) => {
            e.preventDefault();
            update((d) => ({ ...d, clients: d.clients.some((c) => c.id === editing.id) ? d.clients.map((c) => (c.id === editing.id ? editing : c)) : [...d.clients, editing] }));
            setEditing(null);
            setNotice("担当客先を保存しました");
          }}>
            <Field label="客先の名前"><input required pattern=".*\S.*" className={inputCls} value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} /></Field>
            <Field label="担当する新人"><Select value={editing.traineeId ?? ""} options={people} onChange={(v) => setEditing({ ...editing, traineeId: v || null })} /></Field>
            {COUNTS.map(([k, l]) => (
              <Field key={k} label={`${l}の件数`} hint="1か月あたり">
                <input type="number" required min={0} className={inputCls} value={Number.isNaN(editing[k]) ? "" : editing[k]} onChange={(e) => setEditing({ ...editing, [k]: e.target.value === "" ? NaN : Math.round(Number(e.target.value)) })} />
              </Field>
            ))}
            <div className="flex flex-wrap gap-2">
              <Button kind="main" type="submit">保存する</Button>
              {data.clients.some((c) => c.id === editing.id) && <ConfirmButton label="この客先を削除" confirm="本当に削除する" onConfirm={() => { update((d) => ({ ...d, clients: d.clients.filter((c) => c.id !== editing.id) })); setEditing(null); }} />}
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
