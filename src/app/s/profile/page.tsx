import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { CATEGORIES } from "@/lib/platform";
import { saveSalonProfile } from "./actions";

export default async function ProfilePage({ searchParams }: PageProps<"/s/profile">) {
  const me = await requireSalonUser("SUPPORTER");
  const sp = await searchParams;
  const salon = await prisma.salon.findUniqueOrThrow({ where: { id: me.salonId } });

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">紹介ページ</h1>
        <p className="text-sm text-stone-600">トップページの「悩みから探す」に載せる内容です。載せるかどうかは下のチェックで決められます。</p>
      </div>
      {sp.saved === "1" && <p className="rounded-lg bg-teal-50 p-3 text-sm text-teal-900">保存しました。</p>}
      <form action={saveSalonProfile} className="card max-w-2xl space-y-3">
        <div>
          <label className="label">悩みのカテゴリー</label>
          <select name="category" defaultValue={salon.category} className="input">
            <option value="">（選ばない）</option>
            {CATEGORIES.map((c) => (
              <option key={c.name} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">人柄が伝わる一文（肩書きではなく、何をしてくれる人か）</label>
          <input name="catchphrase" defaultValue={salon.catchphrase} maxLength={80} className="input" placeholder="例：「私が悪いのかも」から抜け出す伴走。" />
        </div>
        <div>
          <label className="label">紹介文</label>
          <textarea name="intro" rows={6} defaultValue={salon.intro} className="input" placeholder="どんな道を歩いてきたか、どんな人の力になりたいか" />
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="isPublic" defaultChecked={salon.isPublic} />
          トップページに載せる
        </label>
        <div className="flex items-center gap-3">
          <button className="btn-primary">保存</button>
          <Link href={`/t/${salon.id}`} className="text-sm text-teal-700 underline" target="_blank">
            紹介ページを見る
          </Link>
        </div>
      </form>
    </div>
  );
}
