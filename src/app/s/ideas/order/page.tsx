import { requireSalonUser } from "@/lib/auth";
import { attachableIdeas } from "@/lib/ideaData";
import { BackHead } from "@/components/BackHead";
import { OrderList } from "./OrderList";

export default async function IdeaOrder() {
  const me = await requireSalonUser("SUPPORTER");
  const ideas = await attachableIdeas(me.salonId);
  return (
    <div className="max-w-xl space-y-5">
      <BackHead href="/s/ideas" title="読む順番" />
      {ideas.length === 0 ? (
        <p className="text-sm text-gray-600">相談者に見せているものが、まだありません。</p>
      ) : (
        <OrderList ideas={ideas} />
      )}
    </div>
  );
}
