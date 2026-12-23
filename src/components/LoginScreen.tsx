import Link from "next/link";
import type { Role } from "@prisma/client";
import { currentUser, homeFor } from "@/lib/auth";
import { logout } from "@/app/login/actions";
import { LoginForm } from "./LoginForm";

const TITLE: Record<Role, string> = { CLIENT: "ログイン", SUPPORTER: "先生のログイン", OPS: "運営のログイン" };

const FORGOT: Record<Role, React.ReactNode> = {
  CLIENT: "パスワードを忘れたときは、先生に「ログインリンク」を出し直してもらってください。",
  SUPPORTER: "パスワードを忘れたときは、運営に「ログインリンク」を出し直してもらってください。",
  OPS: (
    <>
      パスワードを忘れたときは <Link href="/setup" className="underline">運営の入り直し</Link> へ。
    </>
  ),
};

/** 役割ごとの決まったログイン画面（/login・/login/sensei・/login/unei） */
export async function LoginScreen({ role }: { role: Role }) {
  const user = await currentUser();
  return (
    <div className={`flex flex-1 flex-col bg-canvas text-gray-900 ${role === "CLIENT" ? "" : "theme-staff"}`}>
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 p-6">
      {role === "CLIENT" && <div aria-hidden className="bg-orb h-28 w-28" />}
      <div>
        <p className="text-sm text-gray-500">AIプチ教祖（仮）</p>
        <h1 className={role === "CLIENT" ? "headline text-3xl" : "text-2xl font-bold"}>{TITLE[role]}</h1>
      </div>
      {user ? (
        <div className="card space-y-3">
          <p className="text-sm">{user.name} さんとしてログインしています。</p>
          <div className="flex gap-2">
            <Link href={homeFor(user.role)} className="btn-primary">
              画面をひらく
            </Link>
            <form action={logout}>
              <button className="btn-secondary">ログアウト</button>
            </form>
          </div>
        </div>
      ) : (
        <>
          <LoginForm role={role} />
          <div className="space-y-1 text-sm text-gray-500">
            <p>はじめての方は、届いた招待リンク・ログインリンクから登録してください。</p>
            <p>{FORGOT[role]}</p>
          </div>
        </>
      )}
    </main>
    </div>
  );
}
