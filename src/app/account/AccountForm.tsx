"use client";

import { useActionState } from "react";
import { saveLogin } from "./actions";

export function AccountForm({ loginId }: { loginId: string }) {
  const [state, action, pending] = useActionState(saveLogin, {});
  return (
    <form action={action} className="card space-y-4">
      <div>
        <label className="label" htmlFor="loginId">ログインID（半角英数字 3〜30文字）</label>
        <input id="loginId" name="loginId" defaultValue={loginId} required autoComplete="username" className="input" placeholder="例：matsubara" />
      </div>
      <div>
        <label className="label" htmlFor="password">パスワード（8文字以上）</label>
        <input id="password" name="password" type="password" required minLength={8} autoComplete="new-password" className="input" />
      </div>
      <div>
        <label className="label" htmlFor="password2">パスワード（確認のためもう一度）</label>
        <input id="password2" name="password2" type="password" required minLength={8} autoComplete="new-password" className="input" />
      </div>
      {state.error && <p className="text-sm text-red-700">{state.error}</p>}
      {state.done && <p className="rounded-lg border border-brand-200 bg-brand-50 p-3 text-sm">{state.done}</p>}
      <button className="btn-primary w-full" disabled={pending}>
        {pending ? "保存中…" : "保存する"}
      </button>
    </form>
  );
}
