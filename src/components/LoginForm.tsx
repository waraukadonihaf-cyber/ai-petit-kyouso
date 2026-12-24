"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import type { Role } from "@prisma/client";
import { loginWithPassword } from "@/app/login/actions";
import { ErrorLine, LoginIdField, PasswordField } from "./LoginFields";

export function LoginForm({ role }: { role: Role }) {
  const [state, action, pending] = useActionState(loginWithPassword, {});
  const [loginId, setLoginId] = useState("");
  const [password, setPassword] = useState("");
  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="role" value={role} />
      <LoginIdField value={loginId} onChange={setLoginId} />
      <PasswordField value={password} onChange={setPassword} />
      <ErrorLine>
        {state.error && (
          <>
            {state.error}
            {state.entrance && (
              <Link href={state.entrance.href} className="mt-1 block font-bold underline">
                {state.entrance.label}
              </Link>
            )}
          </>
        )}
      </ErrorLine>
      <button className="btn-primary h-13 w-full text-base" disabled={pending}>
        {pending ? "確認中…" : "ログインする"}
      </button>
    </form>
  );
}
