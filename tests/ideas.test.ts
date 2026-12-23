import { describe, expect, it } from "vitest";
import { isNew, pickForToday, readMinutes, talkAbout, youtubeId } from "@/lib/ideas";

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
  });
});
