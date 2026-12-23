"use client";

import { createContext, ReactNode, useCallback, useContext, useEffect, useRef, useState } from "react";
import { createSampleData } from "./sample";
import { storage } from "./storage";
import { AppData } from "./types";

interface Store {
  data: AppData;
  update: (fn: (d: AppData) => AppData) => void;
  notice: string;
  setNotice: (s: string) => void;
}

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData | null>(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const latest = useRef<AppData | null>(null);

  const put = useCallback((d: AppData) => {
    latest.current = d;
    setData(d);
  }, []);

  useEffect(() => {
    let alive = true;
    const load = () =>
      storage.load().then(
        (d) => alive && put(d ?? createSampleData()),
        () => {
          if (!alive) return;
          setError("保存されていたデータを読み込めなかったため、サンプルを表示しています。元のデータはブラウザ内に退避してあります。");
          put(createSampleData());
        },
      );
    load();
    const stop = storage.subscribe(load);
    return () => {
      alive = false;
      stop();
    };
  }, [put]);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(""), 4000);
    return () => clearTimeout(t);
  }, [notice]);

  const update = useCallback((fn: (d: AppData) => AppData) => {
    if (!latest.current) return;
    const next = fn(latest.current);
    put(next);
    storage.save(next).then(
      () => setError(""),
      () => setError("保存できませんでした。ブラウザの空き容量や設定を確認し、「データ管理」から書き出して控えを残してください。"),
    );
  }, [put]);

  if (!data) return <p className="p-10 text-sub">読み込んでいます…</p>;
  return (
    <Ctx.Provider value={{ data, update, notice, setNotice }}>
      {error && <p role="alert" className="mb-5 rounded-lg border border-bad/40 bg-bad/5 px-4 py-3 text-bad">{error}</p>}
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center px-4">
        {notice && <p className="rounded-lg bg-ink px-5 py-3 text-white shadow-lg">{notice}</p>}
      </div>
    </Ctx.Provider>
  );
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error("StoreProviderの中で使ってください");
  return s;
}
