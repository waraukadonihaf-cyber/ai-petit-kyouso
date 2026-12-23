import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { fmtDate } from "@/lib/labels";
import { MOODS, fmtEventDate } from "@/lib/platform";

type Item = { at: Date; kind: "consult" | "reply" | "work" | "event"; title: string; body: string; extra?: string };

export default async function RecordsPage() {
  const me = await requireSalonUser("CLIENT");
  const [salon, messages, works, entries] = await Promise.all([
    prisma.salon.findUniqueOrThrow({ where: { id: me.salonId } }),
    prisma.message.findMany({ where: { clientId: me.id, sender: { in: ["CLIENT", "SUPPORTER", "AI"] } }, orderBy: { createdAt: "desc" }, take: 100 }),
    prisma.workEntry.findMany({ where: { clientId: me.id }, orderBy: { createdAt: "desc" }, take: 100 }),
    prisma.eventEntry.findMany({ where: { clientId: me.id, event: { cancelledAt: null } }, include: { event: true }, orderBy: { createdAt: "desc" }, take: 50 }),
  ]);

  const items: Item[] = [
    ...messages.map<Item>((m) => ({
      at: m.createdAt,
      kind: m.sender === "CLIENT" ? "consult" : "reply",
      title: m.sender === "CLIENT" ? "相談したこと" : `${salon.supporterName}からの返信`,
      body: m.body,
    })),
    ...works.map<Item>((w) => ({
      at: w.createdAt,
      kind: "work",
      title: `ワーク：${w.prompt}`,
      body: w.body,
      extra: [w.mood ? `気持ち：${MOODS.find((m) => m.value === w.mood)?.label}` : "", w.reply ? `${salon.supporterName}から：${w.reply}` : ""]
        .filter(Boolean)
        .join("\n"),
    })),
    ...entries.map<Item>((e) => ({
      at: e.event.startsAt,
      kind: "event",
      title: e.event.startsAt > new Date() ? "これから会う予定" : "会った日",
      body: `${fmtEventDate(e.event.startsAt)}　${e.event.title}`,
    })),
  ].sort((a, b) => b.at.getTime() - a.at.getTime());

  const color: Record<Item["kind"], string> = {
    consult: "bg-gray-400",
    reply: "bg-brand-500",
    work: "bg-[#ffc46b]",
    event: "bg-[#8fb2ff]",
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="headline text-3xl">記録帳</h1>
        <p className="mt-1 text-sm text-gray-600">相談、ワークの答え、{salon.supporterName}と会った日が残ります。あなたと{salon.supporterName}だけが見られます。</p>
      </div>
      {items.length === 0 ? (
        <p className="card text-sm text-gray-500">まだ記録はありません。ホームの「今日のワーク」から始めてみましょう。</p>
      ) : (
        <ul className="space-y-3">
          {items.map((it, i) => (
            <li key={i} className={`card space-y-1 px-6 py-5`}>
              <p className="flex items-center gap-2 text-xs text-gray-600">
                <span aria-hidden className={`h-2.5 w-2.5 rounded-full ${color[it.kind]}`} />
                {fmtDate(it.at)}・{it.title}
              </p>
              <p className="whitespace-pre-wrap text-sm leading-relaxed">{it.body}</p>
              {it.extra && <p className="whitespace-pre-wrap rounded-lg bg-gray-50 p-2 text-xs text-gray-700">{it.extra}</p>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
