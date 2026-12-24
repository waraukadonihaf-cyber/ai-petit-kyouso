"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { CopyButton } from "@/components/CopyButton";
import { EntryBox, EntryRow, LoginUrl } from "@/components/EntryScreen";
import { Icon } from "@/components/Icons";
import { ErrorLine, LoginIdField, PasswordField } from "@/components/LoginFields";
import { SidePanel } from "@/components/SidePanel";
import { changeLoginId, changePassword, type ChangeState } from "./actions";

/** いまのIDを見せて、変えたいものだけ「変える」を押す */
export function MyLoginRows({ loginId, hasPassword, url }: { loginId: string | null; hasPassword: boolean; url: string }) {
  const [open, setOpen] = useState<"id" | "password" | null>(null);
  const [done, setDone] = useState("");
  const registered = !!loginId && hasPassword;

  const start = (what: "id" | "password") => {
    setDone("");
    setOpen(what);
  };
  const finish = (message: string) => {
    setOpen(null);
    setDone(message);
  };
  const side = (what: "id" | "password", label: string) =>
    registered ? (
      <button type="button" aria-label={`${label}を変える`} className="btn-secondary px-4 py-2" onClick={() => start(what)}>
        変える
      </button>
    ) : null;

  return (
    <div className="space-y-4">
      <div role="status">
        {done && (
          <p className="flex items-center gap-2 rounded-xl bg-emerald-50 px-4 py-3 text-[15px] font-bold text-emerald-800">
            <Icon name="check" />
            {done}
          </p>
        )}
      </div>
      {!registered && (
        <div className="space-y-3 rounded-xl bg-amber-50 p-4 text-[15px]">
          <p>まだIDとパスワードを決めていません。決めておくと、次からログイン画面で入れます。</p>
          <Link href="/account?first=1" className="btn-primary">
            IDとパスワードを決める
          </Link>
        </div>
      )}
      <EntryBox>
        <EntryRow icon={<Icon name="people" className="h-5 w-5 text-brand-700" />} title="ログインID" value={loginId ?? "まだ決めていません"} side={side("id", "ログインID")} />
        <EntryRow icon={<Icon name="shield" className="h-5 w-5 text-brand-700" />} title="パスワード" value={hasPassword ? "••••••••" : "まだ決めていません"} side={side("password", "パスワード")} />
        <EntryRow icon={<Icon name="link" className="h-5 w-5 text-brand-700" />} title="ログインするページ" value={<LoginUrl url={url} />} side={<CopyButton text={url} />} />
      </EntryBox>

      {open === "id" && (
        <SidePanel label="ログインIDを変える" onClose={() => setOpen(null)}>
          <ChangeForm what="id" action={changeLoginId} current={loginId ?? ""} onDone={finish} />
        </SidePanel>
      )}
      {open === "password" && (
        <SidePanel label="パスワードを変える" onClose={() => setOpen(null)}>
          <ChangeForm what="password" action={changePassword} current={loginId ?? ""} onDone={finish} />
        </SidePanel>
      )}
    </div>
  );
}

const TEXT = {
  id: { title: "ログインIDを変える", button: "このIDにする", note: "パスワードは、いまのままです。" },
  password: { title: "パスワードを変える", button: "このパスワードにする", note: "ログインIDは、いまのままです。" },
};

function ChangeForm({
  what,
  action,
  current,
  onDone,
}: {
  what: "id" | "password";
  action: (prev: ChangeState, fd: FormData) => Promise<ChangeState>;
  current: string;
  onDone: (message: string) => void;
}) {
  const [value, setValue] = useState(what === "id" ? current : "");
  const [state, submit, pending] = useActionState(async (prev: ChangeState, fd: FormData) => {
    const result = await action(prev, fd);
    if (result.done) onDone(result.done);
    return result;
  }, {});
  const t = TEXT[what];
  return (
    <form action={submit} className="space-y-5">
      <h2 className="pr-10 text-xl font-bold">{t.title}</h2>
      {what === "id" ? (
        <LoginIdField label="新しいログインID" value={value} onChange={setValue} rule />
      ) : (
        <>
          <input type="text" name="username" autoComplete="username" value={current} readOnly hidden />
          <PasswordField label="新しいパスワード" value={value} onChange={setValue} fresh />
        </>
      )}
      <ErrorLine>{state.error}</ErrorLine>
      <button className="btn-primary h-13 w-full text-base" disabled={pending}>
        {pending ? "変えています…" : t.button}
      </button>
      <p className="text-sm text-gray-600">{t.note}</p>
    </form>
  );
}
