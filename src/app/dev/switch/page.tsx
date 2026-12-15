import { notFound } from "next/navigation";
import type { Role } from "@prisma/client";
import { prisma } from "@/lib/db";
import { currentUser } from "@/lib/auth";
import { devSwitchEnabled, isUnlocked } from "@/lib/devSwitch";
import { switchTo, unlockSwitcher } from "./actions";

const ROLES: { role: Role; label: string }[] = [
  { role: "OPS", label: "運営" },
  { role: "SUPPORTER", label: "先生" },
  { role: "CLIENT", label: "相談者" },
];

export default async function DevSwitchPage({ searchParams }: PageProps<"/dev/switch">) {
  const { error } = await searchParams;
  if (!devSwitchEnabled()) notFound();

  if (!(await isUnlocked())) {
    return (
      <main className="mx-auto w-full max-w-md space-y-4 p-6">
        <h1 className="text-xl font-bold">アカウントを切り替える（テスト環境）</h1>
        <p className="text-sm text-stone-600">最初の1回だけ、テスト環境の合言葉（SETUP_SECRET）を入れてください。</p>
        {error && <p className="text-sm text-red-700">合言葉が違います。</p>}
        <form action={unlockSwitcher} className="card space-y-3">
          <input name="secret" type="password" required className="input" />
          <button className="btn-primary w-full">使えるようにする</button>
        </form>
      </main>
    );
  }

  const [me, users] = await Promise.all([
    currentUser(),
    prisma.user.findMany({ include: { salon: true }, orderBy: [{ role: "asc" }, { createdAt: "asc" }] }),
  ]);

  return (
    <main className="mx-auto w-full max-w-2xl space-y-4 p-6">
      <div>
        <h1 className="text-xl font-bold">アカウントを切り替える（テスト環境）</h1>
        <p className="text-sm text-stone-600">押すと、その人としてすぐ入れます。本番にはこの画面はありません。</p>
      </div>
      {ROLES.map(({ role, label }) => {
        const list = users.filter((u) => u.role === role);
        return (
          <section key={role} className="card space-y-2">
            <h2 className="font-bold">{label}</h2>
            {list.length === 0 && <p className="text-sm text-stone-500">まだいません。</p>}
            <div className="flex flex-wrap gap-2">
              {list.map((u) => (
                <form key={u.id} action={switchTo}>
                  <input type="hidden" name="userId" value={u.id} />
                  <button className={me?.id === u.id ? "btn-primary" : "btn-secondary"}>
                    {u.name}
                    {u.salon && <span className="ml-1 text-xs opacity-70">（{u.salon.name}）</span>}
                  </button>
                </form>
              ))}
            </div>
          </section>
        );
      })}
    </main>
  );
}
