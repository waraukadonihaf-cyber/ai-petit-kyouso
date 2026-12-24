"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { LOGIN_ID_PROBLEM, normalizeLoginId, passwordProblem } from "@/lib/loginId";
import type { RegisterState, RegisterStep } from "@/lib/register";
import { EntryEnd, EntryTitle } from "./EntryScreen";
import { ErrorLine, LoginIdField, PasswordField, TextField } from "./LoginFields";

/**
 * はじめての登録。1画面に1つずつ決めて、最後にまとめて送る。
 * invite を付けると、相談者の招待（名前と同意から始まる）になる。
 */
export function RegisterSteps({
  action,
  invite,
  end,
}: {
  action: (prev: RegisterState, fd: FormData) => Promise<RegisterState>;
  invite?: { token: string; salonName: string };
  end?: React.ReactNode;
}) {
  const steps: RegisterStep[] = invite ? ["name", "id", "password"] : ["id", "password"];
  const [at, setAt] = useState(0);
  const [name, setName] = useState("");
  const [agree, setAgree] = useState(false);
  const [loginId, setLoginId] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string>();
  const form = useRef<HTMLFormElement>(null);
  const [, submit, pending] = useActionState(async (prev: RegisterState, fd: FormData) => {
    const result = await action(prev, fd);
    if (result?.at) setAt(steps.indexOf(result.at));
    setError(result?.error);
    return result ?? {};
  }, {});

  const step = steps[at];
  const last = at === steps.length - 1;

  // 次の項目に進んだら、すぐ打てるようにする
  const moved = useRef(false);
  useEffect(() => {
    if (moved.current) form.current?.querySelector<HTMLElement>(`[data-step="${step}"] input`)?.focus();
    moved.current = true;
  }, [step]);

  function problem(): string | null {
    if (step === "name") return !name.trim() ? "呼ばれたい名前を入れてください。" : !agree ? "同意にチェックを入れてください。" : null;
    if (step === "id") return normalizeLoginId(loginId) ? null : LOGIN_ID_PROBLEM;
    return passwordProblem(password);
  }

  function onSubmit(e: React.FormEvent) {
    const p = problem();
    setError(p ?? undefined);
    if (p || !last) e.preventDefault();
    if (!p && !last) setAt(at + 1);
  }

  const change = (set: (v: string) => void) => (v: string) => {
    set(v);
    setError(undefined);
  };

  return (
    <form ref={form} action={submit} onSubmit={onSubmit} noValidate className="flex flex-1 flex-col gap-6">
      {invite && <input type="hidden" name="token" value={invite.token} />}
      <div>
        <div aria-hidden className="flex gap-1.5">
          {steps.map((s, i) => (
            <span key={s} className={`h-1.5 flex-1 rounded-full ${i <= at ? "bg-fill" : "bg-gray-200"}`} />
          ))}
        </div>
        <p className="mt-3 text-sm font-bold text-gray-600">
          {steps.length}つのうち {at + 1}つめ
        </p>
      </div>

      {invite && (
        <Step name="name" on={step}>
          <EntryTitle note={`${invite.salonName}へようこそ。ニックネームでも大丈夫です。`}>なんと呼ばれたいですか？</EntryTitle>
          <TextField id="name" label="呼ばれたい名前" value={name} onChange={change(setName)} maxLength={30} />
          <label className="flex gap-3 rounded-2xl bg-white p-4 text-[15px] leading-relaxed">
            <input type="checkbox" name="agree" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-1 h-5 w-5 shrink-0 accent-fill" />
            <span>相談の内容は、先生と運営が返信と安全のために読みます。身の危険があるときは、専門の窓口を案内することに同意します。</span>
          </label>
        </Step>
      )}
      <Step name="id" on={step}>
        <EntryTitle note="ログインするときに使う、自分の名札のようなものです。">ログインIDを決めてください</EntryTitle>
        <LoginIdField value={loginId} onChange={change(setLoginId)} rule />
      </Step>
      <Step name="password" on={step}>
        <EntryTitle note="ほかの人に知られないものにしてください。">パスワードを決めてください</EntryTitle>
        <PasswordField value={password} onChange={change(setPassword)} fresh />
      </Step>
      <ErrorLine>{error}</ErrorLine>

      <EntryEnd>
        <button className="btn-primary h-13 w-full text-base" disabled={pending}>
          {pending ? "登録しています…" : last ? "登録する" : "つぎへ"}
        </button>
        {at > 0 ? (
          <button
            type="button"
            disabled={pending}
            className="p-2 text-sm font-bold text-brand-700"
            onClick={() => {
              setError(undefined);
              setAt(at - 1);
            }}
          >
            ひとつ前にもどる
          </button>
        ) : (
          end
        )}
      </EntryEnd>
    </form>
  );
}

/** いまの項目だけを見せる。ほかの項目も、送るときのために残しておく */
function Step({ name, on, children }: { name: RegisterStep; on: RegisterStep; children: React.ReactNode }) {
  return (
    <div data-step={name} className={name === on ? "space-y-6" : "hidden"}>
      {children}
    </div>
  );
}
