"use client";

import { useState } from "react";
import { Button, cardCls, ConfirmButton, PageHead } from "@/components/ui";
import { addStarterContent, createSampleData } from "@/lib/sample";
import { parseAppData } from "@/lib/storage";
import { useStore } from "@/lib/store";
import { AppData } from "@/lib/types";
import { today } from "@/lib/util";

export default function Settings() {
  const { data, update, setNotice } = useStore();
  const [incoming, setIncoming] = useState<AppData | null>(null);
  const [error, setError] = useState("");

  const download = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `新人育成ノート_${today()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setNotice("JSONファイルを書き出しました");
  };
  const pick = async (file?: File) => {
    setError(""); setIncoming(null);
    if (!file) return;
    try { setIncoming(parseAppData(await file.text())); }
    catch (e) { setError(`${e instanceof Error ? e.message : "読み込めませんでした。"} 今のデータは変わっていません。`); }
  };

  return (
    <>
      <PageHead art="settings" title="データ管理" lead="記録はこのブラウザの中だけに保存されます。ほかの端末や人とは自動で共有されません。" />
      <div className="max-w-2xl space-y-5">
        <section className={cardCls}>
          <h2 className="text-lg font-bold">控えを残す</h2>
          <p className="mb-3 text-sub">閲覧データを消すと記録も消えます。週に1度の書き出しをおすすめします。新人の名前や発言が含まれるため、保管場所に注意してください。</p>
          <Button kind="main" onClick={download}>JSONで書き出し</Button>
        </section>
        <section className={cardCls}>
          <h2 className="text-lg font-bold">控えから戻す</h2>
          <label className="mt-2 block font-bold">JSONから読み込み
            <input type="file" accept=".json,application/json" className="mt-2 block w-full font-normal file:mr-3 file:rounded-lg file:border file:border-line file:bg-white file:px-4 file:py-2 file:font-bold"
              onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} />
          </label>
          {error && <p role="alert" className="mt-3 text-bad">{error}</p>}
          {incoming && (
            <div className="mt-3 rounded-lg bg-main-soft p-4">
              <p>新人{incoming.trainees.length}人、手順書{incoming.guides.length}件、目標{incoming.goals.length}件、声{incoming.frictions.length}件が入っています。今のデータはすべて置き換わります。</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <Button kind="main" onClick={() => { update(() => incoming); setIncoming(null); setNotice("データを読み込みました"); }}>置き換えて読み込む</Button>
                <Button onClick={() => setIncoming(null)}>やめる</Button>
              </div>
            </div>
          )}
        </section>
        <section className={cardCls}>
          <h2 className="text-lg font-bold">営業事務の手順書と目標を足す</h2>
          <p className="mb-3 text-sub">見積書の作成、納期の回答、価格改定、売上の計上などのひな形を追加します。今の新人・声・進み具合は消えません。</p>
          <Button onClick={() => { update(addStarterContent); setNotice("足りない手順書と目標を追加しました"); }}>営業事務のひな形を追加する</Button>
        </section>
        <section className={cardCls}>
          <h2 className="text-lg font-bold">最初の状態に戻す</h2>
          <p className="mb-3 text-sub">今の記録をすべて消し、架空のサンプルに置き換えます。</p>
          <ConfirmButton label="サンプルデータに戻す" confirm="今の記録を消して戻す" onConfirm={() => { update(createSampleData); setNotice("サンプルデータに戻しました"); }} />
        </section>
      </div>
    </>
  );
}
