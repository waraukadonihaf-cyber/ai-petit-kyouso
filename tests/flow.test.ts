// 相談 → 判断 → 先生の承認 → 返信 → 承認ログ の通し試験。
// TEST_DATABASE_URL（名前に test を含むDB）があるときだけ動く。中身を消すので本番DBは指定しないこと。
import { beforeAll, describe, expect, it } from "vitest";

const url = process.env.TEST_DATABASE_URL;
const enabled = Boolean(url && /test/.test(url));

describe.skipIf(!enabled)("相談から承認までの流れ", () => {
  let prisma: typeof import("@/lib/db").prisma;
  let handleClientMessage: typeof import("@/lib/consult").handleClientMessage;
  let resolveHold: typeof import("@/lib/approval").resolveHold;
  let salonId = "";
  let supporterId = "";
  let clientId = "";

  beforeAll(async () => {
    process.env.DATABASE_URL = url;
    delete process.env.ANTHROPIC_API_KEY; // 仮のAIで試す
    ({ prisma } = await import("@/lib/db"));
    ({ handleClientMessage } = await import("@/lib/consult"));
    ({ resolveHold } = await import("@/lib/approval"));

    await prisma.$executeRawUnsafe(
      'TRUNCATE "ApprovalLog","HoldItem","Message","Notification","SupporterNote","LoginToken","Belief","User","Salon","SafetySetting" CASCADE',
    );
    const salon = await prisma.salon.create({ data: { name: "試験サロン", supporterName: "はるか先生" } });
    salonId = salon.id;
    await prisma.belief.create({
      data: { salonId, title: "まず自分の土台を整える", summary: "相手を変える前に、自分の立ち位置を決める。", body: "話し合いの前に気持ちを整える" },
    });
    supporterId = (await prisma.user.create({ data: { name: "はるか", role: "SUPPORTER", salonId } })).id;
    clientId = (await prisma.user.create({ data: { name: "B", role: "CLIENT", salonId } })).id;
  });

  it("フェーズ1では保留理由なしでも確認待ちになり、承認すると返信と承認ログが残る", async () => {
    const hold = await handleClientMessage(clientId, "気持ちを整えたいです。自分の立ち位置ってどう決めればいい？");
    expect(hold?.status).toBe("PENDING");
    expect(hold?.aiMode).toBe("mock");

    await resolveHold({ holdItemId: hold!.id, actorId: supporterId, salonId, choice: "SEND_AS_IS", openedAt: Date.now() - 5000 });
    const msgs = await prisma.message.findMany({ where: { clientId }, orderBy: { createdAt: "asc" } });
    expect(msgs.map((m) => m.sender)).toEqual(["CLIENT", "SUPPORTER"]);
    expect(msgs[1].aiAssisted).toBe(true);
    const log = await prisma.approvalLog.findUniqueOrThrow({ where: { holdItemId: hold!.id } });
    expect(log.choice).toBe("SEND_AS_IS");
    expect(log.durationSec).toBeGreaterThanOrEqual(4);
  });

  it("同じ相談を二重に承認できない", async () => {
    const hold = await handleClientMessage(clientId, "今日もモヤモヤします");
    await resolveHold({ holdItemId: hold!.id, actorId: supporterId, salonId, choice: "OWN", text: "自分で書いた返信" });
    await expect(
      resolveHold({ holdItemId: hold!.id, actorId: supporterId, salonId, choice: "SEND_AS_IS" }),
    ).rejects.toThrow("対応済み");
  });

  it("危険なキーワードは要注意になり、窓口を表示して運営に通知する", async () => {
    const hold = await handleClientMessage(clientId, "夫に殴られました");
    expect(hold?.reason).toBe("CAUTION");
    expect(hold?.danger).toBe(true);
    const last = await prisma.message.findMany({ where: { clientId }, orderBy: { createdAt: "desc" }, take: 1 });
    expect(last[0].sender).toBe("SYSTEM");
    expect(last[0].body).toContain("24時間");
    expect(await prisma.notification.count({ where: { holdItemId: hold!.id } })).toBe(1);
  });

  it("AIの下書きを待たずに、相談は先生に届き、危険なら窓口も出る", async () => {
    const { receiveMessage, draftReply } = await import("@/lib/consult");
    const hold = await receiveMessage(clientId, "もう消えたいです");
    expect(hold).toMatchObject({ status: "PENDING", reason: "CAUTION", danger: true, draft: "", aiMode: "drafting" });
    const last = await prisma.message.findFirstOrThrow({ where: { clientId }, orderBy: { createdAt: "desc" } });
    expect(last.sender).toBe("SYSTEM");
    const drafted = await draftReply(hold!.id);
    expect(drafted.draft).not.toBe("");
    expect(drafted.reason).toBe("CAUTION");
    // 知らせは一度だけ
    expect(await prisma.notification.count({ where: { holdItemId: hold!.id } })).toBe(1);
  });

  it("下書きより先に先生が返したら、あとから書きかえない", async () => {
    const { receiveMessage, draftReply } = await import("@/lib/consult");
    const hold = await receiveMessage(clientId, "少し疲れました");
    await resolveHold({ holdItemId: hold!.id, actorId: supporterId, salonId, choice: "OWN", text: "ゆっくり休んでくださいね" });
    expect(await draftReply(hold!.id)).toMatchObject({ status: "DONE", draft: "" });
  });

  it("「直して送る」は次の下書きのお手本として使われる（承認ログに残る）", async () => {
    const hold = await handleClientMessage(clientId, "話し合いを切り出したいです");
    expect(hold?.reason).toBe("REVIEW");
    await resolveHold({ holdItemId: hold!.id, actorId: supporterId, salonId, choice: "EDIT_SEND", text: "直した文", note: "かたかった" });
    const ex = await prisma.approvalLog.findMany({ where: { salonId, choice: "EDIT_SEND" } });
    expect(ex[0].sentText).toBe("直した文");
    expect(ex[0].note).toBe("かたかった");
  });

  it("声で返信すると、音声と文字起こしが届き、承認ログに残る", async () => {
    const hold = await handleClientMessage(clientId, "声が聞きたいです");
    const voice = { mimeType: "audio/webm", durationSec: 7, data: new Uint8Array([1, 2, 3]) };
    await resolveHold({ holdItemId: hold!.id, actorId: supporterId, salonId, choice: "OWN", text: "大丈夫ですよ", voice });
    const msg = await prisma.message.findFirstOrThrow({ where: { clientId, voice: { isNot: null } }, include: { voice: true } });
    expect(msg.body).toBe("大丈夫ですよ");
    expect(msg.aiAssisted).toBe(false);
    expect(msg.voice?.durationSec).toBe(7);
    expect(Array.from(msg.voice!.data)).toEqual([1, 2, 3]);
    const log = await prisma.approvalLog.findUniqueOrThrow({ where: { holdItemId: hold!.id } });
    expect(log.sentText).toBe("大丈夫ですよ");
  });

  it("全件確認をオフにし、自律レベル3なら自動で送る", async () => {
    await prisma.salon.update({ where: { id: salonId }, data: { phase1HoldAll: false } });
    await prisma.belief.updateMany({ where: { salonId }, data: { autonomy: 3 } });
    // 仮のAIでは自動送信しない（本物のAIのときだけ）
    const hold = await handleClientMessage(clientId, "気持ちを整えたいです。自分の立ち位置って？");
    expect(hold?.reason).toBe("NONE");
    expect(hold?.status).toBe("PENDING");
  });
});
