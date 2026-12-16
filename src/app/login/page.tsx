import Link from "next/link";
import { currentUser, homeFor } from "@/lib/auth";
import { logout } from "./actions";

export default async function LoginPage() {
  const user = await currentUser();
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 p-6">
      <h1 className="text-xl font-bold">AIプチ教祖（仮）</h1>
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
        <div className="card space-y-2 text-sm leading-relaxed">
          <p>この場所は招待制です。</p>
          <p>先生または運営から届いた<strong>ログインリンク</strong>を開いてください。</p>
          <p className="text-stone-500">リンクの期限が切れたときは、送ってくれた人にもう一度発行してもらってください。</p>
          <p className="text-stone-500">
            運営の方でリンクをなくしたときは <Link href="/setup" className="underline">運営の入り直し</Link> へ。
          </p>
        </div>
      )}
    </main>
  );
}
