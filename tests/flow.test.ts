// 相談 → 判断 → 先生の承認 → 返信 → 承認ログ の通し試験。
// TEST_DATABASE_URL（名前に test を含むDB）があるときだけ動く。中身を消すので本番DBは指定しないこと。
import { beforeAll, describe, expect, it } from "vitest";

const url = process.env.TEST_DATABASE_URL;
const enabled = Boolean(url && /test/.test(url));

describe.skipIf(!enabled)("相談から承認までの流れ", () => {
  let prisma: typeof import("@/lib/db").prisma;
  let handleClientMessage: typeof import("@/lib/consult").handleClientMessage;
  let sendReply: typeof import("@/lib/approval").sendReply;
  let helpDraft: typeof import("@/lib/consult").helpDraft;
  let salonId = "";
  let supporterId = "";
  let clientId = "";

  beforeAll(async () => {
    process.env.DATABASE_URL = url;
    delete process.env.ANTHROPIC_API_KEY; // 仮のAIで試す
    ({ prisma } = await import("@/lib/db"));
    ({ handleClientMessage, helpDraft } = await import("@/lib/consult"));
    ({ sendReply } = await import("@/lib/approval"));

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

  const reply = (holdIds: string[], rest: Pick<import("@/lib/approval").ReplyInput, "from" | "text"> & Partial<import("@/lib/approval").ReplyInput>) =>
    sendReply({ salonId, actorId: supporterId, clientId, holdIds, ...rest });

  it("フェーズ1では保留理由なしでも確認待ちになり、承認すると返信と承認ログが残る", async () => {
    const hold = await handleClientMessage(clientId, "気持ちを整えたいです。自分の立ち位置ってどう決めればいい？");
    expect(hold?.status).toBe("PENDING");
    expect(hold?.aiMode).toBe("mock");

    await reply([hold!.id], { from: "draft", text: hold!.draft, openedAt: Date.now() - 5000 });
    const msgs = await prisma.message.findMany({ where: { clientId }, orderBy: { createdAt: "asc" } });
    expect(msgs.map((m) => m.sender)).toEqual(["CLIENT", "SUPPORTER"]);
    expect(msgs[1].aiAssisted).toBe(true);
    const log = await prisma.approvalLog.findUniqueOrThrow({ where: { holdItemId: hold!.id } });
    expect(log.choice).toBe("SEND_AS_IS");
    expect(log.durationSec).toBeGreaterThanOrEqual(4);
  });

  it("同じ相談を二重に承認できない", async () => {
    const hold = await handleClientMessage(clientId, "今日もモヤモヤします");
    await reply([hold!.id], { from: "own", text: "自分で書いた返信" });
    await expect(
      reply([hold!.id], { from: "draft", text: hold!.draft }),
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
    await reply([hold!.id], { from: "own", text: "ゆっくり休んでくださいね" });
    expect(await draftReply(hold!.id)).toMatchObject({ status: "DONE", draft: "" });
  });

  it("「直して送る」は次の下書きのお手本として使われる（承認ログに残る）", async () => {
    const hold = await handleClientMessage(clientId, "話し合いを切り出したいです");
    expect(hold?.reason).toBe("REVIEW");
    await reply([hold!.id], { from: "draft", text: "直した文", note: "かたかった" });
    const ex = await prisma.approvalLog.findMany({ where: { salonId, choice: "EDIT_SEND" } });
    expect(ex[0].sentText).toBe("直した文");
    expect(ex[0].note).toBe("かたかった");
  });

  it("声で返信すると、音声と文字起こしが届き、承認ログに残る", async () => {
    const hold = await handleClientMessage(clientId, "声が聞きたいです");
    const voice = { mimeType: "audio/webm", durationSec: 7, data: new Uint8Array([1, 2, 3]) };
    await reply([hold!.id], { from: "own", text: "大丈夫ですよ", voice });
    const msg = await prisma.message.findFirstOrThrow({ where: { clientId, voice: { isNot: null } }, include: { voice: true } });
    expect(msg.body).toBe("大丈夫ですよ");
    expect(msg.aiAssisted).toBe(false);
    expect(msg.voice?.durationSec).toBe(7);
    expect(Array.from(msg.voice!.data)).toEqual([1, 2, 3]);
    const log = await prisma.approvalLog.findUniqueOrThrow({ where: { holdItemId: hold!.id } });
    expect(log.sentText).toBe("大丈夫ですよ");
  });

  it("続けて届いた相談は1回の返事でまとめて閉じ、成績には1件だけ数える", async () => {
    const holds = [];
    for (const m of ["夫とけんかしました", "私が悪いのかな", "気持ちがつらいです"]) holds.push((await handleClientMessage(clientId, m))!);
    const late = (await handleClientMessage(clientId, "画面を開いたあとに届いた相談"))!;
    await reply(holds.map((h) => h.id), { from: "draft", text: holds[2].draft });
    expect(await prisma.message.count({ where: { clientId, sender: "SUPPORTER", body: holds[2].draft, createdAt: { gt: late.createdAt } } })).toBe(1);
    const logs = await prisma.approvalLog.findMany({ where: { holdItemId: { in: holds.map((h) => h.id) } } });
    expect(logs).toHaveLength(3);
    expect(logs.filter((l) => l.originalDraft !== "").map((l) => [l.holdItemId, l.choice])).toEqual([[holds[2].id, "SEND_AS_IS"]]);
    // 先生がまだ見ていない相談は、閉じない
    expect((await prisma.holdItem.findUniqueOrThrow({ where: { id: late.id } })).status).toBe("PENDING");
    await reply([late.id], { from: "own", text: "読みました" });
  });

  it("返したあとも分身に下書きを頼めて、追加の1通として送れる", async () => {
    const before = await prisma.message.count({ where: { clientId } });
    const { saved } = await helpDraft(salonId, clientId, { add: "まず自分の土台を整える", current: "" });
    expect(saved).toMatchObject({ beliefsUsed: ["まず自分の土台を整える"], draft: expect.stringContaining("まず自分の土台を整える") });
    // 足さなければ、考え方は入らない。登録に無い名前も入れない
    for (const add of ["", "登録に無い考え方"]) expect((await helpDraft(salonId, clientId, { add, current: "" })).saved).toMatchObject({ beliefsUsed: [], draft: expect.not.stringContaining("考え方") });
    const short = (await helpDraft(salonId, clientId, { add: "", change: "short", current: "一文目。二文目。三文目。" })).saved;
    expect(short.draft).toBe("一文目。二文目。");
    // 頼んだだけでは、相談者に届かない
    expect(await prisma.message.count({ where: { clientId } })).toBe(before);
    const logs = await prisma.approvalLog.count();
    await reply([], { from: "draft", replyDraftId: short.id, text: "直した追加の1通" });
    const used = await prisma.replyDraft.findUniqueOrThrow({ where: { id: short.id }, include: { message: true } });
    expect(used.message).toMatchObject({ sender: "SUPPORTER", body: "直した追加の1通" });
    expect(await prisma.approvalLog.count()).toBe(logs);
  });

  it("補助で作り直した下書きから返すと、その下書きと比べて記録する", async () => {
    const hold = (await handleClientMessage(clientId, "今日も少し疲れています"))!;
    const { saved } = await helpDraft(salonId, clientId, { add: "", change: "other", current: hold.draft });
    await reply([hold.id], { from: "draft", replyDraftId: saved.id, text: saved.draft });
    expect(await prisma.approvalLog.findUniqueOrThrow({ where: { holdItemId: hold.id } })).toMatchObject({ choice: "SEND_AS_IS", originalDraft: saved.draft });
  });

  it("別のサロンの先生は、送ることも下書きを頼むこともできない", async () => {
    const other = await prisma.salon.create({ data: { name: "別", supporterName: "別の先生" } });
    await expect(sendReply({ salonId: other.id, actorId: supporterId, clientId, holdIds: [], from: "own", text: "x" })).rejects.toThrow("見つかりません");
    await expect(helpDraft(other.id, clientId, { add: "", current: "" })).rejects.toThrow();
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
