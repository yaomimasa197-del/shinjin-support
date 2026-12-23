"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Button, cardCls, ConfirmButton, Field, inputCls, Modal, PageHead, Select } from "@/components/ui";
import { useStore } from "@/lib/store";
import { Guide, PERIODS, SKILLS } from "@/lib/types";
import { jpDate, newId, today } from "@/lib/util";

const blank = (): Guide => ({ id: newId(), title: "", skill: "社内システム操作", period: "入社1週目", tools: "", steps: [""], tips: "", faqs: [], updatedAt: today() });

function Editor({ initial, onClose, onSave }: { initial: Guide; onClose: () => void; onSave: (g: Guide) => void }) {
  const [g, setG] = useState(initial);
  const set = (p: Partial<Guide>) => setG({ ...g, ...p });
  const move = (i: number, by: number) => {
    const s = [...g.steps];
    [s[i], s[i + by]] = [s[i + by], s[i]];
    set({ steps: s });
  };
  return (
    <Modal title="手順書を書く" onClose={onClose}>
      <form className="space-y-5" onSubmit={(e) => {
        e.preventDefault();
        onSave({ ...g, title: g.title.trim(), steps: g.steps.filter((s) => s.trim()), faqs: g.faqs.filter((f) => f.q.trim() || f.a.trim()), updatedAt: today() });
      }}>
        <Field label="業務名"><input required pattern=".*\S.*" className={inputCls} value={g.title} onChange={(e) => set({ title: e.target.value })} /></Field>
        <Field label="伸ばしたい力"><Select value={g.skill} options={SKILLS} onChange={(skill) => set({ skill })} /></Field>
        <Field label="教える時期"><Select value={g.period} options={PERIODS} onChange={(period) => set({ period })} /></Field>
        <Field label="使う道具・システム"><input className={inputCls} value={g.tools} onChange={(e) => set({ tools: e.target.value })} /></Field>
        <fieldset>
          <legend className="font-bold">手順</legend>
          {g.steps.map((s, i) => (
            <div key={i} className="mt-2 flex flex-wrap items-center gap-2">
              <span className="w-6 font-bold">{i + 1}</span>
              <textarea aria-label={`手順${i + 1}`} rows={2} className={`${inputCls} min-w-48 flex-1`} value={s} onChange={(e) => set({ steps: g.steps.map((x, j) => (j === i ? e.target.value : x)) })} />
              <Button className="!px-2" aria-label={`手順${i + 1}を上へ`} disabled={i === 0} onClick={() => move(i, -1)}>↑</Button>
              <Button className="!px-2" aria-label={`手順${i + 1}を下へ`} disabled={i === g.steps.length - 1} onClick={() => move(i, 1)}>↓</Button>
              <Button className="!px-2" aria-label={`手順${i + 1}を消す`} onClick={() => set({ steps: g.steps.filter((_, j) => j !== i) })}>消す</Button>
            </div>
          ))}
          <Button className="mt-2" onClick={() => set({ steps: [...g.steps, ""] })}>手順を足す</Button>
        </fieldset>
        <Field label="指導のポイント" hint="教え方のコツ"><textarea rows={4} className={inputCls} value={g.tips} onChange={(e) => set({ tips: e.target.value })} /></Field>
        <fieldset>
          <legend className="font-bold">よくある質問</legend>
          {g.faqs.map((f, i) => {
            const edit = (p: Partial<typeof f>) => set({ faqs: g.faqs.map((x, j) => (j === i ? { ...x, ...p } : x)) });
            return (
              <div key={i} className="mt-2 space-y-2 rounded-lg bg-page p-3">
                <textarea aria-label={`質問${i + 1}`} placeholder="質問" rows={2} className={inputCls} value={f.q} onChange={(e) => edit({ q: e.target.value })} />
                <textarea aria-label={`答え${i + 1}`} placeholder="答え" rows={2} className={inputCls} value={f.a} onChange={(e) => edit({ a: e.target.value })} />
                <Button onClick={() => set({ faqs: g.faqs.filter((_, j) => j !== i) })}>この質問を消す</Button>
              </div>
            );
          })}
          <Button className="mt-2" onClick={() => set({ faqs: [...g.faqs, { q: "", a: "" }] })}>質問を足す</Button>
        </fieldset>
        <Button kind="main" type="submit">手順書を保存する</Button>
      </form>
    </Modal>
  );
}

function Guides() {
  const { data, update, setNotice } = useStore();
  const params = useSearchParams();
  const [picked, setPicked] = useState(params.get("id") ?? "");
  const [editing, setEditing] = useState<Guide | null>(null);
  const g = data.guides.find((x) => x.id === picked) ?? data.guides[0];

  const save = (n: Guide, msg: string) => {
    update((d) => ({ ...d, guides: d.guides.some((x) => x.id === n.id) ? d.guides.map((x) => (x.id === n.id ? n : x)) : [...d.guides, n] }));
    setPicked(n.id);
    setEditing(null);
    setNotice(msg);
  };
  const remove = (id: string) => {
    const cut = <T extends { guideId: string | null }>(x: T) => (x.guideId === id ? { ...x, guideId: null } : x);
    update((d) => ({ ...d, guides: d.guides.filter((x) => x.id !== id), goals: d.goals.map(cut), frictions: d.frictions.map(cut) }));
    setNotice("手順書を削除しました");
  };

  return (
    <>
      <PageHead art="guides" title="指導手順書" lead="業務ごとの手順と、教え方のコツをまとめます。">
        <Button kind="main" onClick={() => setEditing(blank())}>新しい手順書を作る</Button>
      </PageHead>
      {editing && <Editor key={editing.id} initial={editing} onClose={() => setEditing(null)} onSave={(n) => save(n, "手順書を保存しました")} />}
      {!g ? <p className="text-sub">手順書がまだありません。</p> : (
        <div className="grid items-start gap-6 md:grid-cols-[15rem_1fr]">
          <ul className="space-y-2">
            {PERIODS.flatMap((p) => data.guides.filter((x) => x.period === p)).map((x) => (
              <li key={x.id}>
                <button type="button" aria-pressed={x.id === g.id} onClick={() => setPicked(x.id)}
                  className={`w-full rounded-lg border px-4 py-2 text-left ${x.id === g.id ? "border-main bg-main-soft" : "border-line bg-white hover:border-main"}`}>
                  <span className="block text-sm text-sub">{x.period}・{x.skill}</span><b>{x.title}</b>
                </button>
              </li>
            ))}
          </ul>
          <article className={`${cardCls} min-w-0 space-y-6`}>
            <div>
              <h2 className="text-xl font-bold">{g.title}</h2>
              <p className="text-sub">{g.skill}・{g.period}・使うもの：{g.tools || "未記入"}・更新 {jpDate(g.updatedAt)}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button kind="main" onClick={() => setEditing(g)}>編集する</Button>
                <Button onClick={() => save({ ...g, id: newId(), title: `${g.title}（コピー）`, updatedAt: today() }, "手順書を複製しました")}>複製する</Button>
                <ConfirmButton key={g.id} label="削除する" confirm="本当に削除する" onConfirm={() => remove(g.id)} />
              </div>
            </div>
            <section><h3 className="mb-2 font-bold">手順</h3>
              <ol className="list-decimal space-y-2 pl-6">{g.steps.map((s, i) => <li key={i} className="whitespace-pre-wrap">{s}</li>)}</ol>
            </section>
            <section className="rounded-2xl bg-main-soft p-4"><h3 className="mb-1 font-bold">指導のポイント</h3><p className="whitespace-pre-wrap">{g.tips || "未記入"}</p></section>
            <section><h3 className="mb-2 font-bold">よくある質問</h3>
              {!g.faqs.length && <p className="text-sub">まだありません。</p>}
              <dl className="space-y-3">{g.faqs.map((f, i) => <div key={i}><dt className="whitespace-pre-wrap font-bold">{f.q}</dt><dd className="whitespace-pre-wrap">{f.a}</dd></div>)}</dl>
            </section>
          </article>
        </div>
      )}
    </>
  );
}

/** 別の画面からのリンクで開き直したとき、選択や絞り込みを作り直す */
function Keyed() {
  return <Guides key={useSearchParams().toString()} />;
}

export default function Page() {
  return <Suspense><Keyed /></Suspense>;
}
