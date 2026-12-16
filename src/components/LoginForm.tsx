"use client";

import { useActionState } from "react";
import type { Role } from "@prisma/client";
import { loginWithPassword } from "@/app/login/actions";

export function LoginForm({ role }: { role: Role }) {
  const [state, action, pending] = useActionState(loginWithPassword, {});
  return (
    <form action={action} className="card space-y-4">
      <input type="hidden" name="role" value={role} />
      <div>
        <label className="label" htmlFor="loginId">ログインID</label>
        <input id="loginId" name="loginId" defaultValue={state.loginId} key={state.loginId} required autoComplete="username" className="input" />
      </div>
      <div>
        <label className="label" htmlFor="password">パスワード</label>
        <input id="password" name="password" type="password" required autoComplete="current-password" className="input" />
      </div>
      {state.error && <p className="text-sm text-red-700">{state.error}</p>}
      <button className="btn-primary w-full" disabled={pending}>
        {pending ? "確認中…" : "ログイン"}
      </button>
    </form>
  );
}
