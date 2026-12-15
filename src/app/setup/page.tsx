import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { setupFirstOperator } from "./actions";

export default async function SetupPage({ searchParams }: PageProps<"/setup">) {
  const { error } = await searchParams; // 先に読むことで、毎回リクエスト時に描画される
  const opsCount = await prisma.user.count({ where: { role: "OPS" } });
  if (opsCount > 0) redirect("/login");

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 p-6">
      <h1 className="text-xl font-bold">はじめの設定</h1>
      <p className="text-sm text-stone-600">
        最初の運営アカウントを作ります。サーバーに設定した「SETUP_SECRET」の値を入れてください。この画面は、運営が1人できると使えなくなります。
      </p>
      {!process.env.SETUP_SECRET && (
        <p className="card text-sm text-red-700">サーバーに SETUP_SECRET が設定されていません。</p>
      )}
      {error && <p className="text-sm text-red-700">合言葉が違います。</p>}
      <form action={setupFirstOperator} className="card space-y-4">
        <div>
          <label className="label" htmlFor="secret">合言葉（SETUP_SECRET）</label>
          <input id="secret" name="secret" type="password" required className="input" />
        </div>
        <div>
          <label className="label" htmlFor="name">あなたの名前（運営）</label>
          <input id="name" name="name" required className="input" placeholder="例：松原" />
        </div>
        <button className="btn-primary w-full">運営アカウントを作る</button>
      </form>
    </main>
  );
}
