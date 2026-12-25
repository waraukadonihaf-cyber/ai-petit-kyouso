// 話の要約を、AIを差し替えて試す。flow.test.ts と同じく TEST_DATABASE_URL があるときだけ動く。
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const claudeTalkSummary = vi.hoisted(() => vi.fn());
vi.mock("@/lib/ai/talkSummary", () => ({ claudeTalkSummary }));

const url = process.env.TEST_DATABASE_URL;
const enabled = Boolean(url && /test/.test(url));

describe.skipIf(!enabled)("これまでの話の要約", () => {
  let prisma: typeof import("@/lib/db").prisma;
  let lib: typeof import("@/lib/talks");
  let salonId = "";
  let clientId = "";

  beforeAll(async () => {
    process.env.DATABASE_URL = url;
    ({ prisma } = await import("@/lib/db"));
    lib = await import("@/lib/talks");
    salonId = (await prisma.salon.create({ data: { name: "要約試験", supporterName: "はるか先生" } })).id;
  });

  beforeEach(async () => {
    claudeTalkSummary.mockReset();
    claudeTalkSummary.mockResolvedValue({ title: "夜に眠れない", summary: "紙に一行だけ書いてみることになった。" });
    vi.stubEnv("ANTHROPIC_API_KEY", "test");
    clientId = (await prisma.user.create({ data: { name: "B", role: "CLIENT", salonId } })).id;
  });

  const say = (sender: "CLIENT" | "SUPPORTER", body: string, iso: string) =>
    prisma.message.create({ data: { salonId, clientId, sender, body, createdAt: new Date(`${iso}:00+09:00`) } });
  const open = async () => {
    await lib.summarizeTalks(clientId, await lib.clientTalks(clientId), await lib.talkSummaries(clientId));
    const saved = new Map((await lib.talkSummaries(clientId)).map((s) => [s.day, s]));
    return (await lib.clientTalks(clientId)).map((t) => lib.talkHeading(t, saved.get(t.day)));
  };

  it("AIが未設定なら、AIを呼ばず、書いた最初の一文を出す", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    await say("CLIENT", "夜に眠れません。つらいです。", "2026-06-01T21:00");
    await say("SUPPORTER", "大丈夫ですよ。", "2026-06-02T09:00");
    expect(await open()).toEqual([{ title: "夜に眠れません。", summary: "" }]);
    expect(claudeTalkSummary).not.toHaveBeenCalled();
  });

  it("同じ話は一度だけ要約し、あとから返事が届いたら作り直す", async () => {
    await say("CLIENT", "夜に眠れません。", "2026-06-01T21:00");
    await say("SUPPORTER", "紙に書いてみませんか。", "2026-06-02T09:00");
    expect(await open()).toEqual([{ title: "夜に眠れない", summary: "紙に一行だけ書いてみることになった。" }]);
    await open();
    expect(claudeTalkSummary).toHaveBeenCalledTimes(1);
    await say("SUPPORTER", "続きです。", "2026-06-03T09:00");
    await open();
    expect(claudeTalkSummary).toHaveBeenCalledTimes(2);
  });

  it("AIに断られた話は、書いた最初の一文を出し、頼み直さない", async () => {
    claudeTalkSummary.mockResolvedValue(null);
    await say("CLIENT", "夜に眠れません。", "2026-06-01T21:00");
    await say("SUPPORTER", "大丈夫ですよ。", "2026-06-02T09:00");
    expect(await open()).toEqual([{ title: "夜に眠れません。", summary: "" }]);
    await open();
    expect(claudeTalkSummary).toHaveBeenCalledTimes(1);
  });
});
