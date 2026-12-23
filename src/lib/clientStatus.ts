import type { HoldItem, Message, User } from "@prisma/client";

const DAY = 24 * 60 * 60 * 1000;

export type ClientStatus = "要注意" | "直接話したい" | "返信待ち" | "離れそう" | "新しく入った" | "いつも通り";

export const statusColor: Record<ClientStatus, string> = {
  要注意: "bg-red-100 text-red-800",
  直接話したい: "bg-violet-100 text-violet-800",
  返信待ち: "bg-sky-100 text-sky-800",
  離れそう: "bg-amber-100 text-amber-800",
  新しく入った: "bg-brand-100 text-brand-800",
  いつも通り: "bg-gray-100 text-gray-700",
};

/** やりとりから相談者の状態を決める（試作：簡単なルール） */
export function clientStatus(
  client: User,
  pending: Pick<HoldItem, "reason">[],
  lastClientMessage: Pick<Message, "createdAt"> | null,
  now = Date.now(),
): ClientStatus {
  if (pending.some((p) => p.reason === "CAUTION")) return "要注意";
  if (pending.some((p) => p.reason === "DIRECT")) return "直接話したい";
  if (pending.length > 0) return "返信待ち";
  const last = lastClientMessage?.createdAt.getTime() ?? client.createdAt.getTime();
  if (now - last > 10 * DAY) return "離れそう";
  if (now - client.createdAt.getTime() < 14 * DAY) return "新しく入った";
  return "いつも通り";
}
