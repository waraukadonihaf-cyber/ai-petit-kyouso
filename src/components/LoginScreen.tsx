import Link from "next/link";
import type { Role } from "@prisma/client";
import { currentUser, homeFor } from "@/lib/auth";
import { logout } from "@/app/login/actions";
import { LoginForm } from "./LoginForm";

const TITLE: Record<Role, string> = { CLIENT: "ログイン", SUPPORTER: "先生のログイン", OPS: "運営のログイン" };

/** IDやパスワードを忘れたときの、役割ごとの案内 */
const FORGOT: Record<Role, React.ReactNode> = {
  CLIENT: "先生か運営に「ログインリンクを出し直してください」と伝えてください。届いたリンクを開くと、新しいパスワードを決められます。",
  SUPPORTER: "運営に「ログインリンクを出し直してください」と伝えてください。届いたリンクを開くと、新しいパスワードを決められます。",
  OPS: (
    <>
      <Link href="/setup" className="font-bold underline">運営の入り直し</Link> から、合言葉と名前で入って決め直せます。ほかの運営にログインリンクを出し直してもらうこともできます。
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
          <div className="card space-y-1 text-sm">
            <h2 className="font-bold">パスワードやIDを忘れたとき</h2>
            <p className="text-gray-600">{FORGOT[role]}</p>
          </div>
          <p className="text-sm text-gray-500">はじめての方は、届いた招待リンク・ログインリンクから登録してください。</p>
        </>
      )}
    </main>
    </div>
  );
}
