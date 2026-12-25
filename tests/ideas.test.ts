import { describe, expect, it } from "vitest";
import { ideaProblem, isNew, isPdf, kindNote, numbered, ideaMatches, pickForToday, readMinutes, readPending, sameContent, talkAbout, youtubeId } from "@/lib/ideas";
import { countTopics } from "@/lib/ideaHintData";
import { WAYS, seasonTopics } from "@/lib/ideaHints";

describe("相談者に見せる考え方", () => {
  it("YouTubeのリンクから動画IDを取り出す", () => {
    const id = "abcDEF_12-3";
    for (const link of [
      `https://youtu.be/${id}?si=xyz`,
      `https://www.youtube.com/watch?v=${id}&t=10s`,
      `https://m.youtube.com/watch?app=desktop&v=${id}`,
      `https://youtube.com/shorts/${id}`,
      `https://www.youtube.com/live/${id}`,
      ` youtu.be/${id} `,
    ]) {
      expect(youtubeId(link), link).toBe(id);
    }
  });

  it("YouTubeの動画でないものは受け付けない", () => {
    for (const link of [
      "",
      "こんにちは",
      "https://vimeo.com/123456",
      "https://youtube.com.evil.example/watch?v=abcDEF_12-3",
      "https://www.youtube.com/@channel",
      "https://youtu.be/short",
      "javascript:alert(1)",
    ]) {
      expect(youtubeId(link), link).toBeNull();
    }
  });

  it("読むのにかかる分", () => {
    expect(readMinutes("短い")).toBe(1);
    expect(readMinutes("あ".repeat(1000))).toBe(2);
  });

  it("新しいものがあればそれを、なければ日替わりで1つ選ぶ", () => {
    const now = Date.parse("2026-12-23T00:00:00Z");
    const at = (day: string) => ({ day, publishedAt: new Date(`${day}T00:00:00Z`) });
    expect(isNew(at("2026-12-20").publishedAt, now)).toBe(true);
    expect(isNew(at("2026-12-16").publishedAt, now)).toBe(false);
    expect(pickForToday([], "2026-12-23", now)).toBeNull();
    expect(pickForToday([at("2026-12-20"), at("2026-12-01")], "2026-12-23", now)?.day).toBe("2026-12-20");
    const old = [at("2026-12-02"), at("2026-12-01")];
    expect(pickForToday(old, "2026-12-23", now)).not.toBe(pickForToday(old, "2026-12-24", now));
  });

  it("相談の書き出し", () => {
    expect(talkAbout({ kind: "VIDEO", title: "土台" })).toBe("「土台」を見て思ったこと：\n");
    expect(talkAbout({ kind: "TEXT", title: "土台" })).toBe("「土台」を読んで思ったこと：\n");
    expect(talkAbout({ kind: "FILE", title: "土台" })).toBe("「土台」を見て思ったこと：\n");
  });

  it("足りないものがあるうちは、見せられない", () => {
    const c = { title: "題", videoId: "", body: "", fileIds: [] as string[] };
    expect(ideaProblem("TEXT", c)).toContain("文章");
    expect(ideaProblem("VIDEO", c)).toContain("YouTube");
    expect(ideaProblem("FILE", c)).toContain("PDF");
    expect(ideaProblem("FILE", { ...c, fileIds: ["a"], title: "" })).toContain("タイトル");
    expect(ideaProblem("TEXT", { ...c, body: "文" })).toBeNull();
  });

  it("種類の説明", () => {
    const pdf = { id: "a", name: "a.pdf", mimeType: "application/pdf", pages: 2, hasCover: true };
    expect(kindNote({ kind: "TEXT", body: "あ".repeat(1000), files: [] })).toBe("文章・2分で読める");
    expect(kindNote({ kind: "FILE", body: "", files: [pdf] })).toBe("資料・PDF 2ページ");
    expect(kindNote({ kind: "FILE", body: "", files: [pdf, pdf] })).toBe("資料・2点");
    expect(kindNote({ kind: "FILE", body: "", files: [{ ...pdf, mimeType: "image/jpeg" }] })).toBe("資料・写真");
  });

  it("先生が決めた順に並べて、1から番号を付ける", () => {
    const rows = [
      { id: "c", order: 9 },
      { id: "b", order: 2 },
      { id: "a", order: 2 },
    ];
    expect(numbered(rows).map((r) => [r.id, r.no])).toEqual([["a", 1], ["b", 2], ["c", 3]]);
  });

  it("言葉でさがせる", () => {
    const idea = { title: "義実家とのつきあい方", point: "", body: "帰る時間を決める", thumbWords: "", files: [{ id: "f", name: "講座PDF.pdf", mimeType: "", pages: 1, hasCover: false }] };
    expect(["", "義実家", "義実家　時間", "ｐｄｆ"].map((q) => ideaMatches(idea, q))).toEqual([true, true, true, true]);
    expect(ideaMatches(idea, "義実家 仕事")).toBe(false);
  });

  it("直しかけの内容を読む。形がこわれていても止まらない", () => {
    expect(readPending(null)).toBeNull();
    const empty = { title: "", videoId: "", point: "", body: "", categoryId: null, fileIds: [], thumbStyle: "", thumbWords: "", thumbFileId: "" };
    expect(readPending({ title: 1, fileIds: "x" })).toEqual(empty);
    expect(sameContent(empty, { ...empty, fileIds: ["a"] })).toBe(false);
    expect(sameContent(empty, { ...empty, thumbStyle: "big" })).toBe(false);
  });

  it("PDFかどうかを中身で見分ける", () => {
    expect(isPdf(new TextEncoder().encode("%PDF-1.7"))).toBe(true);
    expect(isPdf(new TextEncoder().encode("<html>"))).toBe(false);
  });

  it("話題は多い順。書いたあとに来た相談だけを数える", () => {
    const h = (topic: string, n: number) => ({ topic, createdAt: new Date(n) });
    const holds = [h("帰省", 1), h("帰省", 5), h("仕事", 2), h("仕事", 3), h("お金", 4), h("", 9)];
    expect(countTopics(holds, [])).toEqual([
      { topic: "帰省", count: 2 },
      { topic: "仕事", count: 2 },
      { topic: "お金", count: 1 },
    ]);
    expect(countTopics(holds, [h("帰省", 3), h("お金", 4)])).toEqual([
      { topic: "仕事", count: 2 },
      { topic: "帰省", count: 1 },
    ]);
  });

  it("書くヒントは、12か月分と3つの質問がそろっている", () => {
    for (let m = 1; m <= 12; m++) expect(seasonTopics(m), `${m}月`).toHaveLength(2);
    for (const w of WAYS) expect([w.questions.length, w.starters.length]).toEqual([3, 3]);
  });
});
