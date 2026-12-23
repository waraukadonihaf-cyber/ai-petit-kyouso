import { Icon } from "@/components/Icons";

/** 文章を書くときの手がかりに、分身用に登録してある内容を先生にだけ見せる */
export function BeliefMemo({ belief }: { belief: { title: string; summary: string; body: string } }) {
  return (
    <section className="rounded-xl bg-gray-100 p-4 text-sm leading-relaxed text-gray-700">
      <h2 className="flex items-center gap-1.5 text-xs font-bold">
        <Icon name="shield" className="h-4 w-4" />
        分身用のメモ（相談者には見えません）
      </h2>
      <p className="mt-2 whitespace-pre-wrap">{[belief.summary, belief.body].filter(Boolean).join("\n") || belief.title}</p>
    </section>
  );
}
