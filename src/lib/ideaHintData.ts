import { prisma } from "./db";
import { findDangerKeyword, getSafety } from "./safety";
import { daysAgo } from "./time";

export type TopicCount = { topic: string; count: number };
type Held = { topic: string; createdAt: Date };

/**
 * 相談の話題ごとの件数。多い順、同じ件数なら新しい順。
 * done は、もう書いた（教えた）話題。そのあとに同じ話題の相談が来ていれば、その分だけ数える。
 */
export function countTopics(holds: Held[], done: Held[]): TopicCount[] {
  const doneAt = new Map<string, number>();
  for (const d of done) doneAt.set(d.topic, Math.max(doneAt.get(d.topic) ?? 0, d.createdAt.getTime()));
  const found = new Map<string, { count: number; last: number }>();
  for (const h of holds) {
    const t = h.createdAt.getTime();
    if (!h.topic || t <= (doneAt.get(h.topic) ?? 0)) continue;
    const f = found.get(h.topic);
    found.set(h.topic, { count: (f?.count ?? 0) + 1, last: Math.max(f?.last ?? 0, t) });
  }
  return [...found].sort((a, b) => b[1].count - a[1].count || b[1].last - a[1].last).map(([topic, f]) => ({ topic, count: f.count }));
}

const topicRow = { topic: true, createdAt: true } as const;

/** この30日の相談で、まだ書いていない話題。危険な相談は、書く題材としてすすめない */
export async function topicsToWrite(salonId: string): Promise<TopicCount[]> {
  const [holds, ideas] = await Promise.all([
    prisma.holdItem.findMany({ where: { salonId, createdAt: { gte: daysAgo(30) }, danger: false, reason: { not: "CAUTION" } }, select: topicRow }),
    prisma.idea.findMany({ where: { salonId, topic: { not: "" } }, select: topicRow }),
  ]);
  return countTopics(holds, ideas);
}

// 「はーい」「ありがとうございます」のような、考え方を書く題材にならない言葉
const SMALL_TALK = /^(?:は[いーあ]+|う+ん+|ええ|了解|わか(?:った|りました)|おは(?:よう)?|こんにち[はわ]|こんばん[はわ]|おやすみ|あり(?:がとう)?|よろしく|お疲れ(?:さま|様)?|テスト|test)(?:ございます|ござい?ま?|です|でした|なさい|お願いします|お願い|ね|よ)*[ー〜！!。.…、\s]*$/i;

/** 考え方を書く題材としてすすめてよい話題か */
export const worthTeaching = (topic: string, dangerWords: string[]) => !SMALL_TALK.test(topic.trim()) && !findDangerKeyword(topic, dangerWords);

/** 分身がまだ答えられない話題（登録した考え方が当てはまらなかった相談）。あいさつと危険な相談は、すすめない */
export async function topicsToTeach(salonId: string): Promise<TopicCount[]> {
  const [holds, beliefs, safety] = await Promise.all([
    prisma.holdItem.findMany({ where: { salonId, createdAt: { gte: daysAgo(30) }, danger: false, reason: "NEW_BELIEF" }, select: topicRow }),
    prisma.belief.findMany({ where: { salonId, topic: { not: "" } }, select: topicRow }),
    getSafety(),
  ]);
  return countTopics(holds, beliefs).filter((t) => worthTeaching(t.topic, safety.keywords));
}

/** 考え方ごとに、この30日の返事で何回使ったか */
export async function beliefUsage(salonId: string): Promise<Map<string, number>> {
  const holds = await prisma.holdItem.findMany({ where: { salonId, createdAt: { gte: daysAgo(30) } }, select: { beliefsUsed: true } });
  const usage = new Map<string, number>();
  for (const h of holds) for (const t of h.beliefsUsed) usage.set(t, (usage.get(t) ?? 0) + 1);
  return usage;
}
