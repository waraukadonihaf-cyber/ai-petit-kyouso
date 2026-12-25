import { describe, expect, it } from "vitest";
import { autoStyle, numberIn, thumbLines, thumbLook, type ThumbSource } from "@/lib/thumb";

const base: ThumbSource = { kind: "TEXT", title: "許せないままで、いてもいい", videoId: "", files: [], thumbStyle: "", thumbWords: "", thumbFileId: "" };

describe("サムネイル", () => {
  it("タイトルを、ことばの切れ目で短い行に分ける", () => {
    expect(thumbLines("", "許せないままで、いてもいい")).toEqual(["許せないままで", "いてもいい"]);
    expect(thumbLines("", "気持ちを整理する3つの質問")).toEqual(["気持ちを整理する", "3つの質問"]);
    expect(thumbLines("", "")).toEqual([]);
  });
  it("長いタイトルも、3行までに収める", () => {
    const lines = thumbLines("", "あ".repeat(100));
    expect(lines).toHaveLength(3);
    expect(lines[2].endsWith("…")).toBe(true);
  });
  it("先生が改行したら、そのとおりに分ける", () => {
    expect(thumbLines("我慢\n≠ 思いやり\n\n", "題")).toEqual(["我慢", "≠ 思いやり"]);
  });
  it("選んでいなければ中身から決める", () => {
    expect(thumbLook({ ...base, kind: "VIDEO", videoId: "abc" })).toEqual({ type: "video", videoId: "abc" });
    expect(thumbLook({ ...base, kind: "FILE" })).toEqual({ type: "file" });
    expect(thumbLook(base)).toMatchObject({ type: "words", style: autoStyle(base.title) });
    expect(thumbLook({ ...base, kind: "VIDEO", videoId: "abc", thumbStyle: "big" })).toMatchObject({ type: "words", style: "big" });
  });
  it("画像がないのに画像のデザインなら、自動に戻す", () => {
    expect(thumbLook({ ...base, thumbStyle: "image" }).type).toBe("words");
    expect(thumbLook({ ...base, thumbStyle: "image", thumbFileId: "f" })).toEqual({ type: "picture", fileId: "f", pdf: false });
  });
});

describe("返事の文から番号を読む", () => {
  it.each([
    ["No.11に書きました", 11],
    ["no 3 を見てね", 3],
    ["ナンバー7です", 7],
    ["１１番を読んでみて", 11],
    ["No．５", 5],
    ["3番目の子が", null],
    ["12月は忙しい", null],
    ["2026番", null],
  ])("%s", (text, no) => expect(numberIn(text)).toBe(no));
});
