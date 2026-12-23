// 一日のまとめを、AIを差し替えて試す。flow.test.ts と同じく TEST_DATABASE_URL があるときだけ動く。
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const claudeDigest = vi.hoisted(() => vi.fn());
vi.mock("@/lib/ai/digest", () => ({ claudeDigest }));

const url = process.env.TEST_DATABASE_URL;
const enabled = Boolean(url && /test/.test(url));
const DAY = "2026-12-20";
const LONG = `迷うのは自然なことです。わからないままで大丈夫ですよ。${"今週は決めずに眠ることだけ考えてみませんか。".repeat(3)}`;

describe.skipIf(!enabled)("一日のまとめ", () => {
  let prisma: typeof import("@/lib/db").prisma;
  let lib: typeof import("@/lib/digest");
  let salonId = "";
  let clientId = "";

  beforeAll(async () => {
    process.env.DATABASE_URL = url;
    ({ prisma } = await import("@/lib/db"));
    lib = await import("@/lib/digest");
    salonId = (await prisma.salon.create({ data: { name: "まとめ試験", supporterName: "はるか先生" } })).id;
  });

  beforeEach(async () => {
    claudeDigest.mockReset();
    vi.stubEnv("ANTHROPIC_API_KEY", "test");
    clientId = (await prisma.user.create({ data: { name: "B", role: "CLIENT", salonId } })).id;
  });

  const send = (body: string, sender: "SUPPORTER" | "CLIENT" | "SYSTEM" = "SUPPORTER", time = "10:00") =>
    prisma.message.create({ data: { salonId, clientId, sender, body, createdAt: new Date(`${DAY}T${time}:00+09:00`) } });
  const digest = () => prisma.dailyDigest.findUnique({ where: { clientId_day: { clientId, day: DAY } } });

  it("AIが未設定なら、AIを呼ばず何も残さない", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    await send(LONG);
    await lib.refreshDigest(clientId, DAY);
    expect(claudeDigest).not.toHaveBeenCalled();
    expect(await digest()).toBeNull();
  });

  it("先生の言葉だけを渡し、同じ内容では二度作らず、増えたら作り直す", async () => {
    claudeDigest.mockResolvedValue({ quote: "わからないままで大丈夫ですよ。", points: ["今週は決めなくていい。"] });
    await send("夫のことで相談です", "CLIENT", "09:00");
    await send("専門窓口の案内", "SYSTEM", "09:01");
    await send(LONG);
    await lib.refreshDigest(clientId, DAY);
    await lib.refreshDigest(clientId, DAY);
    expect(claudeDigest).toHaveBeenCalledTimes(1);
    expect(claudeDigest).toHaveBeenCalledWith([LONG]);
    expect(lib.dayWords(await lib.wordMessages(clientId, { day: DAY }), await digest())).toEqual({
      quote: "わからないままで大丈夫ですよ。",
      points: ["今週は決めなくていい。"],
      fresh: true,
    });

    await send("おやすみなさい。", "SUPPORTER", "22:00");
    // 作り直す前は、古い要約を出さない
    expect(lib.dayWords(await lib.wordMessages(clientId, { day: DAY }), await digest())).toMatchObject({ points: [], fresh: false });
    await lib.refreshDigest(clientId, DAY);
    expect(claudeDigest).toHaveBeenLastCalledWith([LONG, "おやすみなさい。"]);
  });

  it("AIが言いかえた一文は、本文の一文に置きかえる。断られたら要約なし", async () => {
    await send(LONG);
    claudeDigest.mockResolvedValue({ quote: "わからなくても平気です。", points: [] });
    await lib.refreshDigest(clientId, DAY);
    expect(LONG).toContain((await digest())!.quote);
    await send("また明日。", "SUPPORTER", "23:00");
    claudeDigest.mockResolvedValue(null);
    await lib.refreshDigest(clientId, DAY);
    expect(await digest()).toMatchObject({ points: [] });
  });
});
