import { prisma } from "@/lib/db";
import { recoverOperator, setupFirstOperator } from "./actions";

export default async function SetupPage({ searchParams }: PageProps<"/setup">) {
  const { error } = await searchParams; // 先に読むことで、毎回リクエスト時に描画される
  const opsCount = await prisma.user.count({ where: { role: "OPS" } });
  const first = opsCount === 0;

  return (
    <div className="theme-staff flex flex-1 flex-col bg-canvas text-gray-900">
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 p-6">
      <h1 className="text-xl font-bold">{first ? "はじめの設定" : "運営の入り直し"}</h1>
      <p className="text-sm text-gray-600">
        {first
          ? "最初の運営アカウントを作ります。サーバーに設定した「SETUP_SECRET」の値を入れてください。"
          : "運営のパスワードを忘れたときに使います。サーバーに設定した「SETUP_SECRET」の値と、運営画面で使っている名前を入れてください。運営としてだけ入れ、パスワードを決め直せます。"}
      </p>
      {!process.env.SETUP_SECRET && (
        <p className="card text-sm text-red-700">サーバーに SETUP_SECRET が設定されていません。</p>
      )}
      {error && <p className="text-sm text-red-700">合言葉か名前が違います。</p>}
      <form action={first ? setupFirstOperator : recoverOperator} className="card space-y-4">
        <div>
          <label className="label" htmlFor="secret">合言葉（SETUP_SECRET）</label>
          <input id="secret" name="secret" type="password" required className="input" />
        </div>
        <div>
          <label className="label" htmlFor="name">{first ? "あなたの名前（運営）" : "運営の名前"}</label>
          <input id="name" name="name" required className="input" placeholder="例：松原" />
        </div>
        <button className="btn-primary w-full">{first ? "運営アカウントを作る" : "運営として入る"}</button>
      </form>
    </main>
    </div>
  );
}
