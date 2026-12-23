"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Medal } from "@/components/art";
import { Bars, Button, cardCls, ConfirmButton, Field, inputCls, Modal, PageHead, Quote, Select, Tag } from "@/components/ui";
import { countByGuide, countBySkill, countByTheme, countWords, guideName, makeDraft, voiceName } from "@/lib/analysis";
import { POINT_NAMES, themesOf } from "@/lib/points";
import { useStore } from "@/lib/store";
import { Advice, Friction, FRICTION_STATUSES, FrictionStatus, SEVERITIES } from "@/lib/types";
import { jpDate, newId, today } from "@/lib/util";

/** 対応の状況を変える。解決した日もそろえる */
const withStatus = (f: Friction, status: FrictionStatus): Friction =>
  ({ ...f, status, solvedAt: status === "解決した" ? f.solvedAt ?? today() : undefined });

function DraftModal({ f, onClose }: { f: Friction; onClose: () => void }) {
  const { data, update, setNotice } = useStore();
  const [d, setD] = useState(() => makeDraft(f));
  const [guideId, setGuideId] = useState(f.guideId ?? "");
  const finish = (msg: string) => { setNotice(msg); onClose(); };
  const mark = (status: FrictionStatus) => (x: Friction) =>
    x.id === f.id ? { ...x, status: x.status === "解決した" ? x.status : status, memo: [x.memo, d.memo].filter((s) => s.trim()).join("\n") } : x;
  const nothing = !d.step.trim() && !d.tip.trim() && !d.answer.trim();
  return (
    <Modal title="声をもとにした下書き" onClose={onClose}>
      <div className="space-y-4">
        <Quote text={f.quote} />
        <p className="text-sub">見つかった傾向：{d.themes.map((t) => t.short).join("、")}。（　　　）を埋めてから反映してください。不要な欄は空にできます。</p>
        <Field label="反映先の手順書"><Select value={guideId} onChange={setGuideId} options={[{ value: "", label: "選んでください" }, ...data.guides.map((g) => ({ value: g.id, label: g.title }))]} /></Field>
        <Field label="手順に追記する文"><textarea rows={3} className={inputCls} value={d.step} onChange={(e) => setD({ ...d, step: e.target.value })} /></Field>
        <Field label="指導のポイントに追記する文"><textarea rows={3} className={inputCls} value={d.tip} onChange={(e) => setD({ ...d, tip: e.target.value })} /></Field>
        <Field label="よくある質問の答え" hint="質問には原文がそのまま入ります"><textarea rows={2} className={inputCls} value={d.answer} onChange={(e) => setD({ ...d, answer: e.target.value })} /></Field>
        <Field label="指導メモ" hint="この声の記録に残ります"><textarea rows={4} className={inputCls} value={d.memo} onChange={(e) => setD({ ...d, memo: e.target.value })} /></Field>
        <div className="flex flex-wrap gap-2">
          <Button kind="main" disabled={!guideId || nothing} onClick={() => {
            update((s) => ({
              ...s, frictions: s.frictions.map(mark("手順書更新済み")),
              guides: s.guides.map((g) => g.id !== guideId ? g : {
                ...g, updatedAt: today(),
                steps: d.step.trim() ? [...g.steps, d.step] : g.steps,
                tips: [g.tips, d.tip].filter((x) => x.trim()).join("\n"),
                faqs: d.answer.trim() ? [...g.faqs, { q: f.quote, a: d.answer }] : g.faqs,
              }),
            }));
            finish("手順書に追記しました");
          }}>手順書に追記する</Button>
          <Button disabled={!d.memo.trim()} onClick={() => { update((s) => ({ ...s, frictions: s.frictions.map(mark("指導反映済み")) })); finish("指導メモを保存しました"); }}>指導メモだけ保存する</Button>
        </div>
      </div>
    </Modal>
  );
}

function AdviceModal({ f, initial, onClose }: { f: Friction; initial?: Advice; onClose: () => void }) {
  const { update, setNotice } = useStore();
  const [text, setText] = useState(initial?.text ?? "");
  const canResolve = !initial && f.status === "未対応";
  const [resolve, setResolve] = useState(true);
  return (
    <Modal title={initial ? "アドバイスを直す" : "アドバイスを書く"} onClose={onClose}>
      <form className="space-y-4" onSubmit={(e) => {
        e.preventDefault();
        if (!text.trim()) return;
        const next: Advice = initial ? { ...initial, text } : { id: newId(), date: today(), text };
        update((d) => ({
          ...d, frictions: d.frictions.map((x) => x.id !== f.id ? x : {
            ...x, status: canResolve && resolve ? "指導反映済み" : x.status,
            advices: initial ? x.advices.map((a) => (a.id === initial.id ? next : a)) : [...x.advices, next],
          }),
        }));
        setNotice("アドバイスを保存しました");
        onClose();
      }}>
        <Quote text={f.quote} />
        <Field label="アドバイス" hint="次にどうすればよいかを、本人に話すつもりで書きます">
          <textarea required rows={5} className={inputCls} value={text} onChange={(e) => setText(e.target.value)} />
        </Field>
        {canResolve && (
          <label className="flex items-center gap-2">
            <input type="checkbox" className="size-5 accent-main" checked={resolve} onChange={(e) => setResolve(e.target.checked)} />
            この困りごとを「指導反映済み」にする
          </label>
        )}
        <div className="flex flex-wrap gap-2">
          <Button kind="main" type="submit">アドバイスを保存する</Button>
          {!text && <Button onClick={() => setText(makeDraft(f).answer)}>文例を入れる</Button>}
        </div>
      </form>
    </Modal>
  );
}

function Frictions() {
  const { data, update, setNotice } = useStore();
  const params = useSearchParams();
  const opened = params.get("open");
  const [who, setWho] = useState(params.get("who") ?? "");
  const [theme, setTheme] = useState(params.get("theme") ?? "");
  const [guide, setGuide] = useState(params.get("guide") ?? "");
  const [status, setStatus] = useState<FrictionStatus | "">(FRICTION_STATUSES.find((s) => s === params.get("status")) ?? "");
  const [word, setWord] = useState("");
  const [adding, setAdding] = useState<Friction | null>(null);
  const [draft, setDraft] = useState<Friction | null>(null);
  const [advising, setAdvising] = useState<{ f: Friction; a?: Advice } | null>(null);
  const patch = (id: string, p: Partial<Friction>) => update((d) => ({ ...d, frictions: d.frictions.map((f) => (f.id === id ? { ...f, ...p } : f)) }));

  const setStatusOf = (id: string, s: FrictionStatus) => update((d) => ({ ...d, frictions: d.frictions.map((f) => (f.id === id ? withStatus(f, s) : f)) }));

  const list = data.frictions
    .filter((f) => (!who || (f.traineeId ?? "none") === who) && (!guide || (f.guideId ?? "none") === guide) && (!status || f.status === status) && (!word || f.quote.includes(word)) && (!theme || themesOf(f).some((t) => t.id === theme)))
    .sort((a, b) => Number(b.id === opened) - Number(a.id === opened) || b.date.localeCompare(a.date));
  const people = [...data.trainees.map((t) => ({ value: t.id, label: t.name })), { value: "none", label: "匿名" }];
  const guideOpts = data.guides.map((g) => ({ value: g.id, label: g.title }));

  return (
    <>
      <PageHead art="voices" title="つまずきの声" lead="誰が何でつまずいたかを、本人の言葉のまま残します。">
        <Button kind="main" onClick={() => setAdding({ id: newId(), traineeId: who === "none" ? null : who || "?", guideId: null, date: today(), quote: "", severity: "中", status: "未対応", memo: "", advices: [] })}>声を記録する</Button>
      </PageHead>

      <div className="mb-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <Field label="新人"><Select value={who} onChange={setWho} options={[{ value: "", label: "全員" }, ...people]} /></Field>
        <Field label="業務"><Select value={guide} onChange={setGuide} options={[{ value: "", label: "すべて" }, ...guideOpts, { value: "none", label: "業務の指定なし" }]} /></Field>
        <Field label="つまずき"><Select value={theme} onChange={setTheme} options={[{ value: "", label: "すべて" }, ...countByTheme(data.frictions).map((c) => ({ value: c.key, label: `${c.label}（${c.count}）` }))]} /></Field>
        <Field label="対応"><Select value={status} onChange={setStatus} options={[{ value: "", label: "すべて" }, ...FRICTION_STATUSES]} /></Field>
        <Field label="言葉で探す"><input type="search" className={inputCls} value={word} onChange={(e) => setWord(e.target.value)} /></Field>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[3fr_2fr]">
        <section className="min-w-0 space-y-4">
          <h2 className="text-lg font-bold">原文の一覧（{list.length}件）</h2>
          {!list.length && <p className="text-sub">この条件に合う声はありません。</p>}
          {list.map((f) => (
            <article key={f.id} className={`${cardCls} ${f.id === opened ? "!border-main ring-2 ring-main" : ""}`}>
              <Quote text={f.quote} />
              <p className="mt-3 text-sub"><b className="text-lg text-ink">{voiceName(data, f)}</b>・{jpDate(f.date)}・{guideName(data, f.guideId)} <Tag value={f.severity} prefix="深刻度 " /> <Tag value={f.status} /></p>
              <ul aria-label="つまずき" className="mt-2 flex flex-wrap gap-1.5">{themesOf(f).map((x) => <li key={x.id} className="rounded-full bg-main-soft px-2.5 py-0.5 text-sm font-bold text-main">{x.short}</li>)}</ul>
              {f.status === "解決した" && (
                <p className="mt-3 flex items-center gap-2 font-bold"><Medal className="size-10" />できるようになりました{f.solvedAt && <span className="text-sm font-medium text-sub">{jpDate(f.solvedAt)}</span>}</p>
              )}
              {f.advices.length > 0 && (
                <section aria-label="アドバイス" className="mt-3 rounded-2xl bg-main-soft px-4 py-3">
                  <h3 className="font-bold">アドバイス</h3>
                  <ul className="divide-y divide-main/15">
                    {f.advices.map((a) => (
                      <li key={a.id} className="py-2">
                        <p className="whitespace-pre-wrap break-words">{a.text}</p>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-sm">
                          <span className="mr-auto text-sub">{jpDate(a.date)}</span>
                          <Button className="!px-3 !py-1" onClick={() => setAdvising({ f, a })}>直す</Button>
                          <ConfirmButton label="消す" confirm="本当に消す" onConfirm={() => patch(f.id, { advices: f.advices.filter((x) => x.id !== a.id) })} />
                        </div>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
              {f.memo && <p className="mt-2 whitespace-pre-wrap">指導者メモ：{f.memo}</p>}
              <div className="mt-3 flex flex-wrap items-start gap-2">
                {f.status === "解決した"
                  ? <Button onClick={() => setStatusOf(f.id, f.advices.length ? "指導反映済み" : "未対応")}>解決を取り消す</Button>
                  : <>
                    <Button kind={f.status === "未対応" ? "main" : "plain"} onClick={() => setAdvising({ f })}>アドバイスを書く</Button>
                    <Button kind={f.status === "未対応" ? "plain" : "main"} onClick={() => { setStatusOf(f.id, "解決した"); setNotice(`${voiceName(data, f)}の「${themesOf(f)[0].short}」が解決しました！`); }}>解決した！</Button>
                  </>}
                <details className="min-w-0 flex-1">
                  <summary className="px-2 py-2 font-bold text-main">そのほか</summary>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <label className="w-full text-sm">つまずきを自分の言葉で（空欄なら自動）
                      <input list="points" className={inputCls} placeholder={themesOf(f)[0].short} value={f.point ?? ""} onChange={(e) => patch(f.id, { point: e.target.value || undefined })} />
                    </label>
                    <Button onClick={() => setDraft(f)}>追記案と指導メモを作る</Button>
                    <span className="w-44"><Select label="対応の状況" value={f.status} options={FRICTION_STATUSES} onChange={(s) => setStatusOf(f.id, s)} /></span>
                    <span className="w-44"><Select label="誰の声か" value={f.traineeId ?? "none"} options={people.map((o) => (o.value === "none" && f.speaker ? { ...o, label: f.speaker } : o))} onChange={(v) => patch(f.id, v === "none" ? { traineeId: null } : { traineeId: v, speaker: undefined })} /></span>
                    <ConfirmButton label="削除" confirm="本当に削除する" onConfirm={() => update((d) => ({ ...d, frictions: d.frictions.filter((x) => x.id !== f.id) }))} />
                  </div>
                </details>
              </div>
            </article>
          ))}
        </section>
        <aside className="space-y-6">
          <section className={cardCls}><h2 className="mb-3 text-lg font-bold">細かいつまずき</h2><Bars rows={countByTheme(list)} empty="まだ傾向は見つかっていません。" />
            <p className="mt-3 text-sm text-sub">言葉から自動で分けた目安です。違うときは「そのほか」で直せます。</p></section>
          <section className={cardCls}><h2 className="mb-3 text-lg font-bold">力ごとの件数</h2><Bars rows={countBySkill(data, list)} empty="声がありません。" /></section>
          <section className={cardCls}><h2 className="mb-3 text-lg font-bold">業務ごとの件数</h2><Bars rows={countByGuide(data, list)} empty="声がありません。" /></section>
          <section className={cardCls}><h2 className="mb-3 text-lg font-bold">くり返し出てくる言葉</h2>
            <div className="flex flex-wrap gap-2">{countWords(list).slice(0, 12).map((w) => <Button key={w.key} onClick={() => setWord(w.key)}>{w.label} {w.count}件</Button>)}</div>
            {!countWords(list).length && <p className="text-sub">2件以上に出てくる言葉はまだありません。</p>}</section>
        </aside>
      </div>

      <datalist id="points">{POINT_NAMES.map((x) => <option key={x} value={x} />)}</datalist>
      {draft && <DraftModal key={draft.id} f={draft} onClose={() => setDraft(null)} />}
      {advising && <AdviceModal f={advising.f} initial={advising.a} onClose={() => setAdvising(null)} />}
      {adding && (
        <Modal title="声を記録する" onClose={() => setAdding(null)}>
          <form className="space-y-4" onSubmit={(e) => {
            e.preventDefault();
            if (!adding.quote.trim()) return;
            update((d) => ({ ...d, frictions: [...d.frictions, adding] })); setAdding(null); setNotice("声を原文のまま記録しました");
          }}>
            <Field label="新人の言葉（原文）" hint="登録後は書き換えられません"><textarea required rows={5} className={`${inputCls} !bg-voice text-lg`} value={adding.quote} onChange={(e) => setAdding({ ...adding, quote: e.target.value })} /></Field>
            <Field label="誰の声か" hint="言いにくい内容は「匿名」を選べます"><Select value={adding.traineeId ?? "none"} options={[...(adding.traineeId === "?" ? [{ value: "?", label: "選んでください" }] : []), ...people]} onChange={(v) => setAdding({ ...adding, traineeId: v === "none" ? null : v })} /></Field>
            <Field label="何につまずいた？" hint="短く。空欄なら自動で分けます"><input list="points" className={inputCls} placeholder="例：似た商品コードの選び間違い" value={adding.point ?? ""} onChange={(e) => setAdding({ ...adding, point: e.target.value || undefined })} /></Field>
            <Field label="関連する業務"><Select value={adding.guideId ?? ""} options={[{ value: "", label: "指定なし" }, ...guideOpts]} onChange={(v) => setAdding({ ...adding, guideId: v || null })} /></Field>
            <Field label="発生日"><input type="date" required className={inputCls} value={adding.date} onChange={(e) => setAdding({ ...adding, date: e.target.value })} /></Field>
            <Field label="深刻度"><Select value={adding.severity} options={SEVERITIES} onChange={(s) => setAdding({ ...adding, severity: s })} /></Field>
            <Field label="対応の状況"><Select value={adding.status} options={FRICTION_STATUSES} onChange={(s) => setAdding(withStatus(adding, s))} /></Field>
            <Button kind="main" type="submit" disabled={adding.traineeId === "?"}>この声を記録する</Button>
          </form>
        </Modal>
      )}
    </>
  );
}

/** 別の画面からのリンクで開き直したとき、選択や絞り込みを作り直す */
function Keyed() {
  return <Frictions key={useSearchParams().toString()} />;
}

export default function Page() {
  return <Suspense><Keyed /></Suspense>;
}
