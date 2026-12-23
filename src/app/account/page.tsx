import Link from "next/link";
import { redirect } from "next/navigation";
import { baseUrl, currentUser, homeFor, loginPathFor } from "@/lib/auth";
import { AccountForm } from "./AccountForm";
import { logout } from "@/app/login/actions";

export default async function AccountPage({ searchParams }: PageProps<"/account">) {
  const { first, reset } = await searchParams;
  const me = await currentUser();
  if (!me) redirect("/login");
  const url = `${baseUrl()}${loginPathFor(me.role)}`;

  return (
    <div className={`flex flex-1 flex-col bg-canvas text-gray-900 ${me.role === "CLIENT" ? "" : "theme-staff"}`}>
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 p-6">
      <div>
        <h1 className="text-xl font-bold">{first ? "ログインIDとパスワードを決めてください" : reset ? "新しいパスワードを決めてください" : "ログインIDとパスワード"}</h1>
        <p className="mt-2 text-sm text-gray-600">
          {reset
            ? `${me.name} さんのパスワードを決め直します。前のパスワードは、保存すると使えなくなります。ログインIDは、いまのままでも、変えても大丈夫です。`
            : `${me.name} さんは、次からこの画面で決めたIDとパスワードで入れます。`}
        </p>
        <p className="mt-1 text-sm">
          ログインする場所：<span className="font-mono">{url}</span>
        </p>
      </div>
      <AccountForm loginId={me.loginId ?? ""} />
      <div className="flex items-center justify-between text-sm">
        <Link href={homeFor(me.role)} className="text-brand-700 underline">
          {first && !me.passwordHash ? "あとで決める" : "もどる"}
        </Link>
        <form action={logout}>
          <button className="text-gray-500 underline">ログアウト</button>
        </form>
      </div>
    </main>
    </div>
  );
}
