import Link from "next/link";
import { requireSalonUser } from "@/lib/auth";
import { teachableIdeas } from "@/lib/teachIdea";
import { BackHead } from "@/components/BackHead";
import { IdeaThumb } from "@/components/IdeaThumb";
import { StoreTeach } from "./StoreTeach";

export default async function StoreTeachPage() {
  const me = await requireSalonUser("SUPPORTER");
  const ideas = await teachableIdeas(me.salonId);
  return (
    <div className="max-w-xl space-y-5">
      <BackHead href="/s/beliefs/list" title="倉庫の資料から教える" />
      {ideas.length === 0 ? (
        <div className="space-y-4">
          <p className="phrase text-sm leading-relaxed text-gray-700">「先生の考え方」に資料や文章を入れると、ここから分身に教えられます。</p>
          <Link href="/s/ideas" className="btn-primary h-13 w-full text-base">
            「先生の考え方」を開く
          </Link>
        </div>
      ) : (
        <StoreTeach ideas={ideas.map((i) => ({ id: i.id, title: i.title, taught: i.taught, draft: !i.publishedAt, mini: <IdeaThumb idea={i} className="w-20" /> }))} />
      )}
    </div>
  );
}
