import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { serverTranscription } from "@/lib/transcribe";
import { BackHead } from "@/components/BackHead";
import { TeachFlow } from "../TeachFlow";

export default async function TeachPage({ searchParams }: PageProps<"/s/beliefs/teach">) {
  const me = await requireSalonUser("SUPPORTER");
  const sp = await searchParams;
  const topic = typeof sp.topic === "string" ? sp.topic.slice(0, 100) : "";
  const [salon, hold] = await Promise.all([
    prisma.salon.findUniqueOrThrow({ where: { id: me.salonId } }),
    topic
      ? prisma.holdItem.findFirst({
          where: { salonId: me.salonId, topic, reason: "NEW_BELIEF" },
          orderBy: { createdAt: "desc" },
          select: { message: { select: { body: true } }, client: { select: { name: true } } },
        })
      : null,
  ]);
  return (
    <div className="max-w-xl space-y-5">
      <BackHead href="/s/beliefs" title="分身に教える" />
      <div>
        {topic && <p className="break-words text-sm font-bold text-brand-700">{topic}</p>}
        <p className="phrase mt-1.5 text-2xl font-bold leading-snug">{topic ? "こう相談されたら、先生は何と伝えますか？" : "先生が、よく相談者に伝えることは何ですか？"}</p>
      </div>
      {hold && (
        <div className="rounded-xl bg-gray-100 p-4">
          <p className="text-xs font-bold text-gray-600">{hold.client.name}さんの相談から</p>
          <p className="mt-1.5 line-clamp-6 whitespace-pre-wrap break-words text-[15px] leading-relaxed">{hold.message.body}</p>
        </div>
      )}
      <TeachFlow topic={topic} phase1={salon.phase1HoldAll} serverTranscription={serverTranscription()} />
    </div>
  );
}
