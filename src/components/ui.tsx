"use client";

import { ButtonHTMLAttributes, ReactNode, useEffect, useRef, useState } from "react";
import { FrictionStatus, GoalStatus, Severity } from "@/lib/types";

export const inputCls = "w-full rounded-lg border border-line bg-white px-3 py-2";
export const cardCls = "rounded-xl border border-line bg-white p-5";

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { kind?: "main" | "plain" | "danger" };
export function Button({ kind = "plain", className = "", type = "button", ...p }: BtnProps) {
  const k = {
    main: "bg-main text-white border-main hover:opacity-90",
    plain: "bg-white border-line hover:bg-main-soft",
    danger: "bg-white border-bad/40 text-bad hover:bg-bad/5",
  }[kind];
  return <button type={type} className={`whitespace-nowrap rounded-lg border px-4 py-2 font-bold disabled:opacity-40 ${k} ${className}`} {...p} />;
}

/** 押し間違いを防ぐため、2回押して実行するボタン */
export function ConfirmButton({ label, confirm, onConfirm }: { label: string; confirm: string; onConfirm: () => void }) {
  const [asking, setAsking] = useState(false);
  if (!asking) return <Button kind="danger" onClick={() => setAsking(true)}>{label}</Button>;
  return (
    <span className="inline-flex flex-wrap gap-2">
      <Button kind="danger" className="!bg-bad !text-white" onClick={() => { setAsking(false); onConfirm(); }}>{confirm}</Button>
      <Button onClick={() => setAsking(false)}>やめる</Button>
    </span>
  );
}

export function PageHead({ title, lead, children }: { title: string; lead: string; children?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold">{title}</h1>
        <p className="text-sub">{lead}</p>
      </div>
      {children}
    </div>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="font-bold">{label}</span>
      {hint && <span className="ml-2 text-sm text-sub">{hint}</span>}
      <span className="mt-1 block">{children}</span>
    </label>
  );
}

export function Select<T extends string>({ value, onChange, options, label }: {
  value: T; onChange: (v: T) => void; options: readonly (T | { value: T; label: string })[]; label?: string;
}) {
  return (
    <select aria-label={label} className={inputCls} value={value} onChange={(e) => onChange(e.target.value as T)}>
      {options.map((o) => {
        const x = typeof o === "string" ? { value: o, label: o } : o;
        return <option key={x.value} value={x.value}>{x.label}</option>;
      })}
    </select>
  );
}

/** 入力中の内容を失わないよう、Escや枠外クリックでは閉じない */
export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    d?.showModal();
    return () => d?.close();
  }, []);
  return (
    <dialog ref={ref} aria-label={title} onCancel={(e) => e.preventDefault()}
      className="m-auto max-h-[92dvh] w-[min(46rem,94vw)] overflow-y-auto rounded-xl bg-white p-6 text-ink">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-xl font-bold">{title}</h2>
        <Button onClick={onClose}>閉じる</Button>
      </div>
      {children}
    </dialog>
  );
}

const TONE: Record<GoalStatus | FrictionStatus | Severity, string> = {
  未着手: "bg-page text-sub", 進行中: "bg-[#e4effc] text-[#1757ac]", 要フォロー: "bg-[#fff0dc] text-warn", 達成: "bg-[#e2f4e4] text-ok",
  未対応: "bg-[#fff0dc] text-warn", 指導反映済み: "bg-[#e2f4e4] text-ok", 手順書更新済み: "bg-[#e2f4e4] text-ok",
  低: "bg-page text-sub", 中: "bg-[#fff0dc] text-warn", 高: "bg-bad/10 text-bad",
};
export function Tag({ value, prefix = "" }: { value: keyof typeof TONE; prefix?: string }) {
  return <span className={`inline-block whitespace-nowrap rounded-md px-2 py-0.5 text-sm font-bold ${TONE[value]}`}>{prefix}{value}</span>;
}

export function Quote({ text }: { text: string }) {
  return <blockquote className="whitespace-pre-wrap break-words rounded-lg bg-voice px-4 py-3 text-lg">{text}</blockquote>;
}

export function Meter({ value, label }: { value: number; label: string }) {
  return (
    <div role="img" aria-label={`${label} ${value}%`} className="h-2.5 overflow-hidden rounded-full bg-line">
      <div className="h-full rounded-full bg-chart" style={{ width: `${value}%` }} />
    </div>
  );
}

export function Bars({ rows, empty }: { rows: { key: string; label: string; count: number; open: number }[]; empty: string }) {
  if (!rows.length) return <p className="text-sub">{empty}</p>;
  const max = Math.max(...rows.map((r) => r.count));
  return (
    <ol className="space-y-3">
      {rows.map((r) => (
        <li key={r.key} title={`${r.label}：${r.count}件（未対応${r.open}件）`}>
          <div className="flex justify-between gap-3">
            <span>{r.label}</span>
            <span className="whitespace-nowrap tabular-nums">{r.count}件<span className="ml-2 text-sm text-sub">未対応{r.open}</span></span>
          </div>
          <div className="mt-1 h-2.5 rounded-r bg-chart" style={{ width: `${(r.count / max) * 100}%` }} />
        </li>
      ))}
    </ol>
  );
}
