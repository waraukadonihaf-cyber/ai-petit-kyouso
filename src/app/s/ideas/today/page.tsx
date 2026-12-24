import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { DEFAULT_WORD, DEFAULT_WORK } from "@/lib/platform";
import { BackHead } from "@/components/BackHead";
import { BottomBar } from "@/components/BottomBar";
import { saveToday } from "../actions";

export default async function TodayPage() {
  const me = await requireSalonUser("SUPPORTER");
  const salon = await prisma.salon.findUniqueOrThrow({ where: { id: me.salonId } });
  return (
    <div className="max-w-xl space-y-5">
      <BackHead href="/s/ideas" title="今日のひとこと" />
      <form action={saveToday} className="space-y-5">
        <div>
          <label className="label" htmlFor="dailyWord">
            今日のことば（相談者のホームの、いちばん上に大きく出ます）
          </label>
          <textarea id="dailyWord" name="dailyWord" rows={3} maxLength={300} defaultValue={salon.dailyWord} placeholder={DEFAULT_WORD} className="input text-lg! font-bold leading-relaxed" />
        </div>
        <div>
          <label className="label" htmlFor="dailyWork">
            今日のワーク（3分で書けることを、一つ）
          </label>
          <textarea id="dailyWork" name="dailyWork" rows={4} maxLength={500} defaultValue={salon.dailyWork} placeholder={DEFAULT_WORK} className="input leading-relaxed" />
        </div>
        <p className="text-xs leading-relaxed text-gray-600">次に変えるまで、同じものが出ます。空にすると、うすい文字の例文が出ます。</p>
        <BottomBar>
          <button className="btn-primary h-13 w-full text-base">保存する</button>
        </BottomBar>
      </form>
    </div>
  );
}
