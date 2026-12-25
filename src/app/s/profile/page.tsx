import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { CATEGORIES } from "@/lib/platform";
import { SalonFace } from "@/components/SalonFace";
import { PhotoForm } from "./PhotoForm";
import { saveSalonProfile } from "./actions";

export default async function ProfilePage({ searchParams }: PageProps<"/s/profile">) {
  const me = await requireSalonUser("SUPPORTER");
  const sp = await searchParams;
  const salon = await prisma.salon.findUniqueOrThrow({ where: { id: me.salonId }, include: { photo: { select: { updatedAt: true } } } });

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">プロフィール</h1>
        <div className="mt-2 flex max-w-2xl items-center justify-between gap-4 rounded-xl bg-brand-50 py-2 pl-4 pr-2">
          <p className="phrase text-sm leading-relaxed">
            {salon.isPublic ? "いま、アプリのトップページから、だれでも見られます。" : "いまは、先生だけに見えています。アプリのトップページに載せると、だれでも見られます。"}
          </p>
          <Link href={`/t/${salon.id}`} className="btn-soft h-11 shrink-0" target="_blank">
            見え方を開く
          </Link>
        </div>
      </div>
      {sp.saved === "1" && <p className="rounded-lg bg-brand-50 p-3 text-sm text-brand-900">保存しました。</p>}
      <section className="card flex max-w-2xl items-center gap-4">
        <SalonFace salon={salon} className="h-24 w-24 rounded-2xl" textClass="text-4xl" />
        <div className="space-y-2">
          <p className="font-bold">先生の写真</p>
          <p className="text-xs text-gray-600">このプロフィールと、相談者のホーム・相談の画面に出ます。選ぶとすぐ保存されます。</p>
          <PhotoForm hasPhoto={Boolean(salon.photo)} />
        </div>
      </section>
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
        <button className="btn-primary">保存</button>
      </form>
    </div>
  );
}
