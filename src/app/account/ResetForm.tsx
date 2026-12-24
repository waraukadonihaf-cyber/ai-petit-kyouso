"use client";

import { useActionState, useState } from "react";
import { EntryEnd } from "@/components/EntryScreen";
import { ErrorLine, PasswordField } from "@/components/LoginFields";
import { resetPassword } from "./actions";

export function ResetForm({ loginId, end }: { loginId: string; end: React.ReactNode }) {
  const [state, action, pending] = useActionState(resetPassword, {});
  const [password, setPassword] = useState("");
  return (
    <form action={action} className="flex flex-1 flex-col gap-6">
      {/* ブラウザがパスワードを覚えるとき、だれのものかわかるようにする */}
      <input type="text" name="username" autoComplete="username" value={loginId} readOnly hidden />
      <p className="rounded-xl bg-brand-50 px-4 py-3 text-[15px]">
        ログインID　<b>{loginId}</b>
      </p>
      <PasswordField label="新しいパスワード" value={password} onChange={setPassword} fresh />
      <ErrorLine>{state.error}</ErrorLine>
      <EntryEnd>
        <button className="btn-primary h-13 w-full text-base" disabled={pending}>
          {pending ? "変えています…" : "このパスワードにする"}
        </button>
        {end}
      </EntryEnd>
    </form>
  );
}
