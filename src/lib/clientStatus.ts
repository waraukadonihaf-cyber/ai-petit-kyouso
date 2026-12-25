import type { HoldItem, Message, User } from "@prisma/client";

const DAY = 24 * 60 * 60 * 1000;

export type ClientStatus = "要注意" | "直接話したい" | "返信待ち" | "離れそう" | "新しく入った" | "いつも通り";

/** やりとりから相談者の状態を決める（試作：簡単なルール） */
export function clientStatus(
  client: User,
  pending: Pick<HoldItem, "reason">[],
  /** 本人の相談か、先生からの言葉の、新しいほう。声をかけたばかりの人を「離れそう」にしない */
  lastTalk: Pick<Message, "createdAt"> | null,
  now = Date.now(),
): ClientStatus {
  if (pending.some((p) => p.reason === "CAUTION")) return "要注意";
  if (pending.some((p) => p.reason === "DIRECT")) return "直接話したい";
  if (pending.length > 0) return "返信待ち";
  const last = lastTalk?.createdAt.getTime() ?? client.createdAt.getTime();
  if (now - last > 10 * DAY) return "離れそう";
  if (now - client.createdAt.getTime() < 14 * DAY) return "新しく入った";
  return "いつも通り";
}
