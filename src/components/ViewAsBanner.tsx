import { viewAsState } from "@/lib/auth";
import { stopViewAs } from "@/app/admin/viewAs";

const roleLabel = { OPS: "運営", SUPPORTER: "先生", CLIENT: "相談者" } as const;

/** 運営が誰かの画面を見ている間、すべての画面の上に出す帯 */
export async function ViewAsBanner() {
  const view = await viewAsState();
  if (!view) return null;
  return (
    <div className="sticky top-0 z-50 flex flex-wrap items-center justify-center gap-3 bg-violet-700 px-3 py-2 text-sm text-white">
      <span>
        運営（{view.ops.name}）として、<strong>{view.target.name}さん（{roleLabel[view.target.role]}）</strong>
        の画面を表示中・<strong>見るだけ</strong>（送信や保存はできません）
      </span>
      <form action={stopViewAs}>
        <button className="rounded-md bg-white px-3 py-1 text-xs font-bold text-violet-800">運営の画面にもどる</button>
      </form>
    </div>
  );
}
