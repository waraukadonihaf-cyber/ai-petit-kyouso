// 先生の考え方の保存・公開を、DBを使って試す。flow.test.ts と同じく TEST_DATABASE_URL があるときだけ動く。
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { IdeaInput } from "@/lib/ideaStore";

const url = process.env.TEST_DATABASE_URL;
const enabled = Boolean(url && /test/.test(url));

describe.skipIf(!enabled)("先生の考え方を載せる", () => {
  let prisma: typeof import("@/lib/db").prisma;
  let store: typeof import("@/lib/ideaStore");
  let data: typeof import("@/lib/ideaData");
  let hints: typeof import("@/lib/ideaHintData");
  let salonId = "";
  let otherId = "";

  beforeAll(async () => {
    process.env.DATABASE_URL = url;
    ({ prisma } = await import("@/lib/db"));
    store = await import("@/lib/ideaStore");
    data = await import("@/lib/ideaData");
    hints = await import("@/lib/ideaHintData");
  });

  beforeEach(async () => {
    const make = () => prisma.salon.create({ data: { name: "考え方試験", supporterName: "はるか先生" } });
    salonId = (await make()).id;
    otherId = (await make()).id;
  });

  const text = (p: Partial<IdeaInput> = {}): IdeaInput => ({ kind: "TEXT", title: "はじめの題", body: "はじめの文", ...p });
  async function publish(p: Partial<IdeaInput> = {}) {
    const made = await store.publishIdeaContent(salonId, text(p));
    if (made.error !== undefined) throw new Error(made.error);
    return made.id;
  }
  const seen = async () => (await data.publishedIdeas(salonId)).map((i) => i.title);

  it("下書きは相談者に見えず、足りないと見せられない", async () => {
    const draft = await store.saveIdeaContent(salonId, text({ title: "" }));
    expect(await seen()).toEqual([]);
    expect(await store.publishIdeaContent(salonId, text({ id: draft.id, title: "" }))).toHaveProperty("error");
    expect(await seen()).toEqual([]);
    await store.publishIdeaContent(salonId, text({ id: draft.id }));
    expect(await seen()).toEqual(["はじめの題"]);
  });

  it("投稿ずみを直しても、見せるまでは前の内容のまま", async () => {
    const id = await publish();
    const before = (await prisma.idea.findUniqueOrThrow({ where: { id } })).publishedAt;
    await store.saveIdeaContent(salonId, text({ id, title: "直した題" }));
    expect(await seen()).toEqual(["はじめの題"]);
    await store.discardPending(salonId, id);
    expect((await prisma.idea.findUniqueOrThrow({ where: { id } })).pending).toBeNull();
    await store.saveIdeaContent(salonId, text({ id, title: "直した題" }));
    await store.publishIdeaContent(salonId, text({ id, title: "直した題" }));
    expect(await seen()).toEqual(["直した題"]);
    const after = await prisma.idea.findUniqueOrThrow({ where: { id } });
    expect([after.pending, after.publishedAt]).toEqual([null, before]);
  });

  it("元の内容に戻したら、直しかけは残らない", async () => {
    const id = await publish();
    await store.saveIdeaContent(salonId, text({ id, title: "直した題" }));
    await store.saveIdeaContent(salonId, text({ id }));
    expect((await prisma.idea.findUniqueOrThrow({ where: { id } })).pending).toBeNull();
  });

  it("見せるのをやめると、直しかけが下書きになる", async () => {
    const id = await publish();
    await store.saveIdeaContent(salonId, text({ id, title: "直した題" }));
    await store.unpublishIdea(salonId, id);
    expect(await seen()).toEqual([]);
    expect(await prisma.idea.findUniqueOrThrow({ where: { id } })).toMatchObject({ title: "直した題", publishedAt: null, pending: null });
  });

  it("はじめて見せたものは最後に入り、順番を変えられる", async () => {
    const [a, b, c] = [await publish({ title: "A" }), await publish({ title: "B" }), await publish({ title: "C" })];
    expect(await seen()).toEqual(["A", "B", "C"]);
    await store.saveIdeaOrder(otherId, [c, b, a]);
    expect(await seen()).toEqual(["A", "B", "C"]);
    // 知らないIDは無視し、送られてこなかったものはうしろに残す
    await store.saveIdeaOrder(salonId, [c, "x", c, a]);
    expect(await seen()).toEqual(["C", "A", "B"]);
    await store.publishIdeaContent(salonId, text({ id: c, title: "C2" }));
    expect(await seen()).toEqual(["C2", "A", "B"]);
    await store.unpublishIdea(salonId, c);
    await store.publishIdeaContent(salonId, text({ id: c, title: "C" }));
    expect((await data.publishedIdeas(salonId)).map((i) => [i.title, i.no])).toEqual([["A", 1], ["B", 2], ["C", 3]]);
  });

  it("サムネイルには、その投稿に付けた画像だけを使える。使わなくなった画像は消す", async () => {
    const id = await publish();
    const old = new Date(Date.now() - 60 * 60 * 1000);
    const file = (ideaId: string, mimeType = "image/jpeg") =>
      prisma.ideaFile.create({ data: { salonId, ideaId, name: "a", mimeType, size: 1, data: new Uint8Array([1]), createdAt: old } });
    const other = await publish({ title: "べつ" });
    const theirs = await file(other);
    const mine = await file(id);
    const pdf = await file(id, "application/pdf");
    const thumb = async (thumbFileId: string) => {
      await store.publishIdeaContent(salonId, text({ id, thumbStyle: "image", thumbFileId }));
      return (await prisma.idea.findUniqueOrThrow({ where: { id } })).thumbFileId;
    };
    expect(await thumb(theirs.id)).toBe("");
    expect(await prisma.ideaFile.count({ where: { ideaId: id } })).toBe(0);
    const again = await file(id);
    expect(await thumb(again.id)).toBe(again.id);
    expect(await prisma.ideaFile.findMany({ where: { ideaId: id }, select: { id: true } })).toEqual([{ id: again.id }]);
    expect([mine.id, pdf.id]).not.toContain(again.id);
  });

  it("返事に添えられるのは、見せているものだけ。見せるのをやめたらカードも消える", async () => {
    const id = await publish();
    const draft = await store.saveIdeaContent(salonId, text());
    expect(await data.attachId(salonId, id)).toBe(id);
    expect(await data.attachId(salonId, draft.id)).toBeNull();
    expect(await data.attachId(otherId, id)).toBeNull();
    expect((await data.withCards(salonId, [{ ideaId: id }, { ideaId: null }])).map((m) => m.card?.no)).toEqual([1, undefined]);
    await store.unpublishIdea(salonId, id);
    expect((await data.withCards(salonId, [{ ideaId: id }]))[0].card).toBeNull();
  });

  it("ほかのサロンの投稿・カテゴリー・ファイルには触れない", async () => {
    const id = await publish();
    expect(await store.saveIdeaContent(otherId, text({ id, title: "乗っ取り" }))).toHaveProperty("error");
    expect(await store.publishIdeaContent(otherId, text({ id, title: "乗っ取り" }))).toHaveProperty("error");
    await store.unpublishIdea(otherId, id);
    expect(await seen()).toEqual(["はじめの題"]);

    const cat = await store.addCategory(otherId, "よその");
    const theirs = await prisma.idea.create({ data: { salonId: otherId, kind: "FILE", title: "よその資料" } });
    const file = await prisma.ideaFile.create({ data: { salonId: otherId, ideaId: theirs.id, name: "a.pdf", mimeType: "application/pdf", size: 1, data: new Uint8Array([1]) } });
    const mine = await store.saveIdeaContent(salonId, { kind: "FILE", title: "資料", categoryId: cat!.id });
    await store.saveIdeaContent(salonId, { id: mine.id, kind: "FILE", title: "資料", categoryId: cat!.id, fileIds: [file.id] });
    expect(await prisma.idea.findUniqueOrThrow({ where: { id: mine.id } })).toMatchObject({ categoryId: null, fileIds: [] });
  });

  it("見た人は1人1回だけ数え、下書きやよそのサロンの分は数えない", async () => {
    const id = await publish();
    const me = await prisma.user.create({ data: { name: "A", role: "CLIENT", salonId } });
    await store.recordView({ id: me.id, salonId }, id, true);
    await store.recordView({ id: me.id, salonId }, id);
    const views = await prisma.ideaView.findMany({ where: { ideaId: id } });
    expect(views).toHaveLength(1);
    expect(views[0].talkedAt).not.toBeNull();
    await store.recordView({ id: me.id, salonId: otherId }, id);
    await store.unpublishIdea(salonId, id);
    await prisma.ideaView.deleteMany({ where: { ideaId: id } });
    await store.recordView({ id: me.id, salonId }, id);
    expect(await prisma.ideaView.count({ where: { ideaId: id } })).toBe(0);
  });

  it("カテゴリーは同じ名前を増やさず、上へ動かせる。消しても投稿は残る", async () => {
    const a = await store.addCategory(salonId, "夫婦");
    const b = await store.addCategory(salonId, " 仕事 ");
    expect((await store.addCategory(salonId, "仕事"))?.id).toBe(b!.id);
    expect(await store.addCategory(salonId, " ")).toBeNull();
    await store.moveCategoryUp(salonId, b!.id);
    const order = await prisma.ideaCategory.findMany({ where: { salonId }, orderBy: { order: "asc" } });
    expect(order.map((c) => c.id)).toEqual([b!.id, a!.id]);
    await publish({ categoryId: a!.id });
    await prisma.ideaCategory.delete({ where: { id: a!.id } });
    expect(await seen()).toEqual(["はじめの題"]);
  });

  it("教えた話題は「まだ答えられない相談」から消える", async () => {
    const client = await prisma.user.create({ data: { name: "B", role: "CLIENT", salonId } });
    const message = await prisma.message.create({ data: { salonId, clientId: client.id, sender: "CLIENT", body: "帰省がつらい" } });
    await prisma.holdItem.create({ data: { salonId, clientId: client.id, messageId: message.id, reason: "NEW_BELIEF", aiReason: "NEW_BELIEF", level: 2, draft: "", aiMode: "mock", topic: "帰省" } });
    expect(await hints.topicsToTeach(salonId)).toEqual([{ topic: "帰省", count: 1 }]);
    await prisma.belief.create({ data: { salonId, title: "帰る時間を決める", summary: "", body: "", topic: "帰省" } });
    expect(await hints.topicsToTeach(salonId)).toEqual([]);
  });
});
