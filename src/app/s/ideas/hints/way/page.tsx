import Link from "next/link";
import { requireSalonUser } from "@/lib/auth";
import { WAYS } from "@/lib/ideaHints";
import { BackHead } from "@/components/BackHead";
import { Icon } from "@/components/Icons";

/** ヒントを選んだあと、書き方を選ぶ */
export default async function WayPage({ searchParams }: PageProps<"/s/ideas/hints/way">) {
  await requireSalonUser("SUPPORTER");
  const sp = await searchParams;
  const topic = typeof sp.topic === "string" ? sp.topic.slice(0, 100) : "";
  const belief = typeof sp.belief === "string" ? sp.belief : "";
  const href = (way: string) => `/s/ideas/new?${new URLSearchParams(Object.entries({ topic, belief, way }).filter(([, v]) => v))}`;
  return (
    <div className="max-w-xl space-y-5">
      <BackHead href="/s/ideas/hints" title="書き方をえらぶ" />
      <div>
        {topic && <p className="break-words text-sm font-bold text-brand-700">{topic}</p>}
        <p className="phrase mt-1 text-2xl font-bold leading-snug">どんなふうに伝えますか？</p>
      </div>
      <ul className="space-y-3">
        {WAYS.map((w) => (
          <li key={w.key}>
            <Link href={href(w.key)} className="flex items-center gap-3 rounded-xl border border-gray-200 p-4 hover:border-fill hover:bg-brand-50">
              <span className="min-w-0 flex-1">
                <span className="block font-bold">{w.title}</span>
                <span className="phrase mt-1 block text-sm leading-relaxed text-gray-700">{w.example}</span>
              </span>
              <Icon name="next" className="h-4 w-4 text-gray-400" />
            </Link>
          </li>
        ))}
      </ul>
      <Link href={href("")} className="flex min-h-11 items-center justify-center text-sm font-bold text-brand-700">
        えらばずに、自由に書く
      </Link>
    </div>
  );
}
