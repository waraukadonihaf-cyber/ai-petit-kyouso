// 分身が使う考え方の保存と、AIに渡す中身の試験。TEST_DATABASE_URL（名前に test を含むDB）があるときだけ動く
import { beforeAll, describe, expect, it, vi } from "vitest";
import type { DraftContext } from "@/lib/ai/types";

const url = process.env.TEST_DATABASE_URL;
const enabled = Boolean(url && /test/.test(url));
const seen: DraftContext[] = [];
vi.mock("@/lib/ai", async (load) => {
  const real = await load<typeof import("@/lib/ai")>();
  return { ...real, generateDraft: (ctx: DraftContext) => (seen.push(ctx), real.generateDraft(ctx)) };
});

describe.skipIf(!enabled)("分身が使う考え方", () => {
  let prisma: typeof import("@/lib/db").prisma;
  let store: typeof import("@/lib/beliefStore");
  let salonId = "";
  let otherId = "";
  let categoryId = "";
  const find = (title: string) => prisma.belief.findFirstOrThrow({ where: { salonId, title } });

  beforeAll(async () => {
    process.env.DATABASE_URL = url;
    delete process.env.ANTHROPIC_API_KEY;
    ({ prisma } = await import("@/lib/db"));
    store = await import("@/lib/beliefStore");
    await prisma.$executeRawUnsafe('TRUNCATE "Salon","User" CASCADE');
    salonId = (await prisma.salon.create({ data: { name: "試験", supporterName: "先生" } })).id;
    otherId = (await prisma.salon.create({ data: { name: "別", supporterName: "別の先生" } })).id;
    categoryId = (await prisma.ideaCategory.create({ data: { salonId, name: "夫婦" } })).id;
  });

  it("書いて、直せる。ほかのサロンの分類や考え方には触れない", async () => {
    const foreign = await prisma.ideaCategory.create({ data: { salonId: otherId, name: "別" } });
    await store.storeBelief(salonId, { title: "A", text: "一言。\n詳しく。", categoryId, autonomy: 3 });
    const a = await find("A");
    expect(a).toMatchObject({ summary: "一言。", body: "詳しく。", categoryId, autonomy: 2 });
    await store.storeBelief(salonId, { title: "B", text: "", categoryId: foreign.id });
    expect((await find("B")).categoryId).toBeNull();
    expect(await store.storeBelief(otherId, { id: a.id, title: "のっとり", text: "" })).toBe(false);
    expect((await find("A")).title).toBe("A");
  });

  it("中身を直すと古い例は消えるが、先生のお手本は残る", async () => {
    const a = await find("A");
    const example = { ask: "相談", reply: "返事" };
    await store.storeBelief(salonId, { id: a.id, title: "A", text: "一言。", categoryId, example: { ...example, model: false } });
    expect((await find("A")).exampleReply).toBe("返事");
    await store.storeBelief(salonId, { id: a.id, title: "A", text: "変えた。", categoryId });
    expect((await find("A")).exampleReply).toBe("");
    await store.storeBelief(salonId, { id: a.id, title: "A", text: "変えた。", categoryId, example: { ...example, model: true } });
    await store.storeBelief(salonId, { id: a.id, title: "A", text: "また変えた。", categoryId });
    await store.dropOldExamples(salonId);
    expect(await find("A")).toMatchObject({ exampleReply: "返事", exampleModel: true });
  });

  it("人格は、保存するまで前の設定から作り、保存したら書いたとおりに使う", async () => {
    const { draftBase } = await import("@/lib/draftBase");
    await prisma.replyScene.create({ data: { salonId, key: "thanks", choice: "joy" } });
    expect((await draftBase(salonId)).persona).toBe("お礼や、うれしい報告：一緒によろこぶ");
    await store.storePersona(salonId, "口調：短く\r\n呼び方：〇〇ちゃん\n");
    expect((await draftBase(salonId)).persona).toBe("口調：短く\n呼び方：〇〇ちゃん");
    expect((await draftBase(otherId)).persona).toBe("");
  });

  it("AIには、決めたことと、この相談者への直しだけを渡す。名前を変えても使った回数が続く", async () => {
    const { handleClientMessage } = await import("@/lib/consult");
    const { sendReply } = await import("@/lib/approval");
    const actor = await prisma.user.create({ data: { name: "先生", role: "SUPPORTER", salonId } });
    const [x, y] = await Promise.all(["X", "Y"].map((name) => prisma.user.create({ data: { name, role: "CLIENT", salonId } })));
    const hold = await handleClientMessage(x.id, "Xだけの秘密の相談です");
    await sendReply({ clientId: x.id, holdIds: [hold!.id], actorId: actor.id, salonId, from: "draft", text: "Xへの返事" });
    await handleClientMessage(y.id, "こんにちは");
    expect(seen.at(-1)!.examples).toEqual([]);
    expect(JSON.stringify(seen.at(-1))).not.toContain("Xだけの秘密");
    await handleClientMessage(x.id, "またお願いします");
    const ctx = seen.at(-1)!;
    expect(ctx.examples.map((e) => e.corrected)).toEqual(["Xへの返事"]);
    expect(ctx.persona).toContain("口調：短く");
    expect(ctx.record).toContain("## 話した日");
    expect((await prisma.holdItem.findFirstOrThrow({ where: { clientId: x.id }, orderBy: { createdAt: "desc" } })).draft).toMatch(/^Xちゃん、/);
    expect(ctx.beliefs.find((b) => b.title === "A")).toMatchObject({ category: "夫婦", model: { ask: "相談", reply: "返事" } });

    await prisma.holdItem.update({ where: { id: hold!.id }, data: { beliefsUsed: ["A"] } });
    await store.storeBelief(salonId, { id: (await find("A")).id, title: "新しい名前", text: "", categoryId });
    expect((await prisma.holdItem.findUniqueOrThrow({ where: { id: hold!.id } })).beliefsUsed).toEqual(["新しい名前"]);
  });

  it("先生のメモは、必ず先生が確認する設定のときだけAIに渡す。ほかの相談者の記録は渡さない", async () => {
    const { handleClientMessage } = await import("@/lib/consult");
    const { sendReply } = await import("@/lib/approval");
    const actor = await prisma.user.create({ data: { name: "先生", role: "SUPPORTER", salonId } });
    const [p, q] = await Promise.all(["P", "Q"].map((name) => prisma.user.create({ data: { name, role: "CLIENT", salonId, diagnosis: { いつごろから: `${name}の答え` } } })));
    await prisma.supporterNote.create({ data: { clientId: p.id, authorId: actor.id, body: "Pのメモ" } });
    await prisma.supporterNote.create({ data: { clientId: q.id, authorId: actor.id, body: "Qのメモ" } });
    const first = await handleClientMessage(p.id, "はじめての相談です");
    expect(seen.at(-1)!.record).toMatch(/今回がはじめての相談[^]*Pの答え[^]*Pのメモ/);
    expect(JSON.stringify(seen.at(-1))).not.toMatch(/Qの/);

    // 自分で書いた返事も、次のお手本になる
    await sendReply({ holdIds: [first!.id], clientId: p.id, actorId: actor.id, salonId, from: "own", text: "自分の言葉の返事" });
    await prisma.salon.update({ where: { id: salonId }, data: { phase1HoldAll: false } });
    await handleClientMessage(p.id, "またお願いします");
    expect(seen.at(-1)!.examples.map((e) => e.corrected)).toEqual(["自分の言葉の返事"]);
    expect(seen.at(-1)!.record).not.toContain("メモ");

    // 補助の画面で頼む下書きは、いつも先生が確かめるので、メモも渡す
    const { helpDraft } = await import("@/lib/consult");
    await helpDraft(salonId, p.id, { wish: "", current: "" });
    expect(seen.at(-1)!.record).toContain("Pのメモ");
    await prisma.salon.update({ where: { id: salonId }, data: { phase1HoldAll: true } });
  });

  it("分類を消しても、考え方は「どの相談にも」に残る", async () => {
    await prisma.ideaCategory.delete({ where: { id: categoryId } });
    expect((await find("新しい名前")).categoryId).toBeNull();
  });

  it("倉庫の資料から教えると印と分類が付き、ほかのサロンの資料は読めない", async () => {
    const { findBeliefsInIdea, teachableIdeas } = await import("@/lib/teachIdea");
    const category = await prisma.ideaCategory.create({ data: { salonId, name: "仕事" } });
    const text = await prisma.idea.create({ data: { salonId, kind: "TEXT", title: "休む日に", body: "休むのも仕事。\n無理をしない。", categoryId: category.id } });
    const video = await prisma.idea.create({ data: { salonId, kind: "VIDEO", title: "動画", videoId: "abcdefghijk" } });
    await prisma.idea.create({ data: { salonId, kind: "TEXT", title: "書きかけ" } });
    expect((await teachableIdeas(salonId)).map((i) => i.title).sort()).toEqual(["休む日に", "動画"].sort());

    expect(await findBeliefsInIdea(salonId, text.id)).toMatchObject({ byAi: false, found: [{ title: "休む日に", summary: "休むのも仕事。" }] });
    expect((await findBeliefsInIdea(salonId, video.id)).error).toContain("動画の中身は読めない");
    expect((await findBeliefsInIdea(otherId, text.id)).error).toBeTruthy();

    await store.teachPicked(salonId, [{ title: "休むのも仕事", summary: "", body: "" }], text.id);
    await store.teachPicked(otherId, [{ title: "よその資料", summary: "", body: "" }], text.id);
    expect(await find("休むのも仕事")).toMatchObject({ sourceIdeaId: text.id, categoryId: category.id });
    expect((await prisma.belief.findFirstOrThrow({ where: { salonId: otherId, title: "よその資料" } })).sourceIdeaId).toBeNull();
    expect((await teachableIdeas(salonId)).map((i) => [i.title, i.taught])).toEqual([["動画", false], ["休む日に", true]]);
    await prisma.idea.delete({ where: { id: text.id } });
    expect((await find("休むのも仕事")).sourceIdeaId).toBeNull();
  });
});
