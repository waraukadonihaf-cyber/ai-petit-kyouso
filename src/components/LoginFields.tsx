"use client";

import { useState } from "react";
import { PASSWORD_MIN, normalizeLoginId } from "@/lib/loginId";
import { Icon } from "./Icons";

const BOX = "h-13 w-full rounded-xl border border-gray-300 bg-white px-4 text-lg focus:border-brand-600 focus:outline-none focus:ring-3 focus:ring-brand-100";

type Common = { value: string; onChange: (v: string) => void; label?: string };

/** 決まりを満たしたら、しるしが緑になる一行 */
function Rule({ id, ok, children }: { id: string; ok: boolean; children: React.ReactNode }) {
  return (
    <p id={id} className={`mt-2 flex items-center gap-1.5 text-sm ${ok ? "font-bold text-emerald-700" : "text-gray-600"}`}>
      {ok && <Icon name="check" className="h-4 w-4" />}
      {children}
    </p>
  );
}

export function TextField({ id, label, value, onChange, maxLength }: Common & { id: string; maxLength?: number }) {
  return (
    <div>
      <label className="mb-1.5 block text-sm font-bold" htmlFor={id}>{label}</label>
      <input id={id} name={id} value={value} onChange={(e) => onChange(e.target.value)} maxLength={maxLength} className={BOX} />
    </div>
  );
}

/** rule を付けると、使える文字の決まりも出す（新しく決めるとき） */
export function LoginIdField({ value, onChange, label = "ログインID", rule = false }: Common & { rule?: boolean }) {
  return (
    <div>
      <label className="mb-1.5 block text-sm font-bold" htmlFor="loginId">{label}</label>
      <input
        id="loginId"
        name="loginId"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoComplete="username"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        aria-describedby={rule ? "loginId-rule" : undefined}
        className={BOX}
      />
      {rule && <Rule id="loginId-rule" ok={!!normalizeLoginId(value)}>3文字以上の、半角の英語と数字</Rule>}
    </div>
  );
}

/** パスワード。「見る」「かくす」で切り替える。fresh は新しく決めるときで、はじめから見えていて、長さの決まりも出す */
export function PasswordField({ id = "password", value, onChange, label = "パスワード", fresh = false }: Common & { id?: string; fresh?: boolean }) {
  const [shown, setShown] = useState(fresh);
  return (
    <div>
      <label className="mb-1.5 block text-sm font-bold" htmlFor={id}>{label}</label>
      <div className="relative">
        <input
          id={id}
          name={id}
          type={shown ? "text" : "password"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete={fresh ? "new-password" : "current-password"}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          aria-describedby={fresh ? `${id}-rule` : undefined}
          className={`${BOX} pr-20`}
        />
        <button type="button" aria-label={shown ? `${label}をかくす` : `${label}を見る`} onClick={() => setShown(!shown)} className="absolute inset-y-0 right-0 px-4 text-sm font-bold text-brand-700">
          {shown ? "かくす" : "見る"}
        </button>
      </div>
      {fresh && <Rule id={`${id}-rule`} ok={value.length >= PASSWORD_MIN}>{PASSWORD_MIN}文字以上</Rule>}
    </div>
  );
}

export function ErrorLine({ children }: { children?: React.ReactNode }) {
  return <div role="alert">{children && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">{children}</p>}</div>;
}
