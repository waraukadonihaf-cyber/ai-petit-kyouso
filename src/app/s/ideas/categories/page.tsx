import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { CATEGORY_MAX, CATEGORY_NAME_MAX } from "@/lib/ideaStore";
import { BackHead } from "@/components/BackHead";
import { BottomBar } from "@/components/BottomBar";
import { Icon } from "@/components/Icons";
import { saveCategories } from "../actions";

const SAVED: Record<string, string> = {
  ok: "保存しました。",
  removed: "カテゴリーを消しました。中身は残っています。",
  same: "同じ名前のカテゴリーがあるので、その名前には変えていません。",
};

export default async function CategoriesPage({ searchParams }: PageProps<"/s/ideas/categories">) {
  const me = await requireSalonUser("SUPPORTER");
  const { saved, from } = await searchParams;
  const beliefs = from === "beliefs"; // 「分身が使う考え方」から開いた
  const all = await prisma.ideaCategory.findMany({
    where: { salonId: me.salonId },
    orderBy: [{ order: "asc" }, { id: "asc" }],
    include: { _count: { select: { ideas: true, beliefs: true } } },
  });
  const message = typeof saved === "string" ? SAVED[saved] : undefined;
  return (
    <div className="max-w-xl space-y-5">
      <BackHead href={beliefs ? "/s/beliefs/list" : "/s/ideas"} title={beliefs ? "分類を整える" : "カテゴリーを整える"} />
      <p className="text-sm leading-relaxed text-gray-700">「先生の考え方」と「分身が使う考え方」で、同じ分類を使います。相談者には、載せたものがある分類だけが、この名前と順番で見えます。</p>
      {message && (
        <p role="status" className="rounded-lg bg-brand-50 p-3 text-sm text-brand-900">
          {message}
        </p>
      )}
      <form action={saveCategories}>
        <input type="hidden" name="from" value={beliefs ? "beliefs" : ""} />
        {/* 入力欄でEnterを押したときは、並べかえではなく保存にする */}
        <button name="op" value="save" className="sr-only" tabIndex={-1} aria-hidden>
          保存する
        </button>
        <ul className="divide-y divide-gray-200 border-y border-gray-200">
          {all.map((c, i) => (
            <li key={`${c.id}${c.name}`} className="flex items-center gap-1.5 py-2.5">
              <input name={`name:${c.id}`} defaultValue={c.name} maxLength={CATEGORY_NAME_MAX} aria-label="カテゴリーの名前" className="input min-w-0 flex-1 font-bold" />
              <span className="w-9 shrink-0 text-right text-xs text-gray-600">{c._count.ideas + c._count.beliefs}件</span>
              {i > 0 ? (
                <button name="op" value={`up:${c.id}`} aria-label={`${c.name}を上へ`} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-gray-100">
                  <Icon name="up" />
                </button>
              ) : (
                <span className="w-11 shrink-0" />
              )}
              <button name="op" value={`remove:${c.id}`} aria-label={`${c.name}を消す`} className="h-11 shrink-0 px-2 text-sm font-bold text-red-700">
                消す
              </button>
            </li>
          ))}
        </ul>
        {all.length < CATEGORY_MAX && (
          <div className="mt-5">
            <label className="label" htmlFor="newName">
              新しいカテゴリー
            </label>
            <input id="newName" key={all.length} name="newName" maxLength={CATEGORY_NAME_MAX} placeholder="例：子育て" className="input" />
          </div>
        )}
        <p className="mt-4 text-xs text-gray-600">カテゴリーを消しても、中身は消えません。分身が使う考え方は「どの相談にも」に移ります。</p>
        <BottomBar>
          <button name="op" value="save" className="btn-primary h-13 w-full text-base">
            保存する
          </button>
        </BottomBar>
      </form>
    </div>
  );
}
