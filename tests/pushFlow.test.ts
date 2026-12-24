// 朝のまとめと、使われなくなった端末の片づけ。TEST_DATABASE_URL（名前に test を含むDB）があるときだけ動く。
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const url = process.env.TEST_DATABASE_URL;
const enabled = Boolean(url && /test/.test(url));
const sent = vi.hoisted(() => ({ list: [] as { endpoint: string; body: string }[], gone: false }));
vi.mock("web-push", async (load) => {
  const real = await load<typeof import("web-push")>();
  return {
    ...real,
    sendNotification: async (sub: { endpoint: string }, body: string) => {
      if (sent.gone) throw new real.WebPushError("gone", 410, {}, "", sub.endpoint);
      sent.list.push({ endpoint: sub.endpoint, body });
    },
  };
});

describe.skipIf(!enabled)("朝のまとめの通知", () => {
  let prisma: typeof import("@/lib/db").prisma;
  let sendMorningDigests: typeof import("@/lib/push").sendMorningDigests;
  let userId = "";
  const at = (s: string) => new Date(`2026-12-${s}:00+09:00`);

  beforeAll(async () => {
    process.env.DATABASE_URL = url;
    ({ prisma } = await import("@/lib/db"));
    ({ sendMorningDigests } = await import("@/lib/push"));
  });

  beforeEach(async () => {
    sent.list = [];
    sent.gone = false;
    await prisma.$executeRawUnsafe('TRUNCATE "PushDevice","NotifySetting","PushKey","HoldItem","Message","LoginToken","User","Salon" CASCADE');
    const salon = await prisma.salon.create({ data: { name: "試験サロン", supporterName: "はるか先生" } });
    const client = await prisma.user.create({ data: { name: "B", role: "CLIENT", salonId: salon.id } });
    userId = (await prisma.user.create({ data: { name: "はるか", role: "SUPPORTER", salonId: salon.id } })).id;
    await prisma.notifySetting.create({ data: { userId, digestAt: at("23T08:00") } });
    await prisma.pushDevice.create({ data: { userId, endpoint: "https://web.push.apple.com/a", p256dh: "p", auth: "a" } });
    // 前の朝より前／ふつう／昼の「直接話したい」（すぐ送った分）／夜の「直接話したい」（鳴らさなかった分）
    for (const [reason, t] of [["REVIEW", "23T07:00"], ["REVIEW", "23T15:00"], ["DIRECT", "23T16:00"], ["DIRECT", "23T23:00"]] as const) {
      const m = await prisma.message.create({ data: { salonId: salon.id, clientId: client.id, sender: "CLIENT", body: "ひみつの相談" } });
      await prisma.holdItem.create({
        data: { salonId: salon.id, clientId: client.id, messageId: m.id, reason, aiReason: reason, level: 1, draft: "", aiMode: "mock", createdAt: at(t) },
      });
    }
  });

  it("8時に1回だけ、まだ知らせていない分を送る", async () => {
    await sendMorningDigests(at("24T07:59"));
    expect(sent.list).toHaveLength(0);
    await Promise.all([sendMorningDigests(at("24T08:00")), sendMorningDigests(at("24T08:00"))]);
    await sendMorningDigests(at("24T08:01"));
    expect(sent.list).toHaveLength(1);
    expect(JSON.parse(sent.list[0].body).body).toBe("相談が2件届いています");
    expect(sent.list[0].body).not.toContain("ひみつ");
  });

  it("使われなくなった端末は消す", async () => {
    sent.gone = true;
    await sendMorningDigests(at("24T08:00"));
    expect(await prisma.pushDevice.count({ where: { userId } })).toBe(0);
  });
});
