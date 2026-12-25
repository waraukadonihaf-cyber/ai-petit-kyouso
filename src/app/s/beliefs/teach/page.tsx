import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { salonCategories } from "@/lib/beliefStore";
import { serverTranscription } from "@/lib/transcribe";
import { BackHead } from "@/components/BackHead";
import { TeachFlow } from "../TeachFlow";

export default async function TeachPage({ searchParams }: PageProps<"/s/beliefs/teach">) {
  const me = await requireSalonUser("SUPPORTER");
  const sp = await searchParams;
  const topic = typeof sp.topic === "string" ? sp.topic.slice(0, 100) : "";
  const logId = typeof sp.log === "string" ? sp.log : "";
  const [salon, categories, hold, log] = await Promise.all([
    prisma.salon.findUniqueOrThrow({ where: { id: me.salonId } }),
    salonCategories(me.salonId),
    topic
      ? prisma.holdItem.findFirst({
          where: { salonId: me.salonId, topic, reason: "NEW_BELIEF" },
          orderBy: { createdAt: "desc" },
          select: { message: { select: { body: true } }, client: { select: { name: true } } },
        })
      : null,
    logId ? prisma.approvalLog.findFirst({ where: { id: logId, salonId: me.salonId, choice: "EDIT_SEND" }, select: { sentText: true } }) : null,
  ]);
  return (
    <div className="max-w-xl space-y-5">
      <BackHead href="/s/beliefs/list" title="話して書く" />
      <div>
        {topic && <p className="break-words text-sm font-bold text-brand-700">{topic}</p>}
        <p className="phrase mt-1.5 text-2xl font-bold leading-snug">{log ? "直した返事で、先生が大事にしたことは何ですか？" : topic ? "こう相談されたら、先生は何と伝えますか？" : "先生が、よく相談者に伝えることは何ですか？"}</p>
      </div>
      {hold && (
        <div className="rounded-xl bg-gray-100 p-4">
          <p className="text-xs font-bold text-gray-600">{hold.client.name}さんの相談から</p>
          <p className="mt-1.5 line-clamp-6 whitespace-pre-wrap break-words text-[15px] leading-relaxed">{hold.message.body}</p>
        </div>
      )}
      {log && (
        <div className="rounded-xl bg-gray-100 p-4">
          <p className="text-xs font-bold text-gray-600">先生が送った返事</p>
          <p className="mt-1.5 whitespace-pre-wrap break-words text-[15px] leading-relaxed">{log.sentText}</p>
          <p className="phrase mt-2 text-xs leading-relaxed text-gray-600">ほかの相談にも使うので、相談者の名前や、その人と分かる事情は入れないでください。</p>
        </div>
      )}
      <TeachFlow topic={topic} phase1={salon.phase1HoldAll} categories={categories} serverTranscription={serverTranscription()} />
    </div>
  );
}
