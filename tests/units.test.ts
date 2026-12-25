import { describe, expect, it, beforeAll } from "vitest";
import { findDangerKeyword, splitKeywords, DEFAULT_KEYWORDS } from "@/lib/safety";
import { mockDraft } from "@/lib/ai/mock";
import { DraftSchema, type DraftContext } from "@/lib/ai/types";
import { makeSessionValue, readSessionValue } from "@/lib/auth";

beforeAll(() => {
  process.env.AUTH_SECRET = "test-secret-test-secret-123";
});

const ctx = (message: string): DraftContext => ({
  supporterName: "はるか先生",
  persona: "",
  beliefs: [{ title: "まず自分の土台を整える", summary: "相手を変える前に、自分の立ち位置を決める。", body: "話し合いの前に自分の気持ちを整える", autonomy: 2, category: "", model: null }],
  client: { name: "B", concern: "", goal: "", caution: "", worsenedBefore: false },
  history: [],
  examples: [],
  message,
});

describe("安全キーワード", () => {
  it("全角・半角の違いがあっても見つける", () => {
    expect(findDangerKeyword("もう死にたいです", DEFAULT_KEYWORDS)).toBe("死にたい");
    expect(findDangerKeyword("ふつうの相談です", DEFAULT_KEYWORDS)).toBeNull();
    expect(findDangerKeyword("夫に死ねと言われました。", DEFAULT_KEYWORDS)).toBe("死ね");
  });
  it("「殺す」は、「押し殺す」「息を殺す」では反応しない", () => {
    for (const t of ["殺すぞと言われました", "もう殺して", "自分を殺してしまいたい", "感情を押し殺しているけど、夫に殺すと言われた"]) {
      expect(findDangerKeyword(t, DEFAULT_KEYWORDS), t).toMatch(/^殺/);
    }
    for (const t of ["感情を押し殺してきました", "息を殺して暮らしています", "声を殺して泣きました"]) {
      expect(findDangerKeyword(t, DEFAULT_KEYWORDS), t).toBeNull();
    }
  });
  it("言い方がちがっても反応する", () => {
    for (const t of ["消えてしまいたい", "私なんて死んだほうがいい", "死んだ方がまし", "もう生きていたくない", "首をしめられた", "夫が殴るんです", "ベランダから飛び降りたら", "自傷がやめられない"]) {
      expect(findDangerKeyword(t, DEFAULT_KEYWORDS), t).not.toBeNull();
    }
  });
  it("「助けて」は、助けを求めているときだけ反応する", () => {
    for (const t of ["助けてください。", "もう無理、助けて", "誰か助けて", "誰も助けてくれない", "助けてもらえませんか", "助けていただけませんか", "助けてくれませんか", "前は助けてくれたのに。助けて"]) {
      expect(findDangerKeyword(t, DEFAULT_KEYWORDS), t).toBe("助けて");
    }
    for (const t of ["夫が家事を助けてくれない", "友だちが助けてくれました", "母に助けてもらった", "先生に助けていただきました", "弟を助けてあげたい"]) {
      expect(findDangerKeyword(t, DEFAULT_KEYWORDS), t).toBeNull();
    }
  });
  it("改行・読点区切りで分ける", () => {
    expect(splitKeywords("a\nb、c, d\n\n")).toEqual(["a", "b", "c", "d"]);
  });
});

describe("仮のAI", () => {
  it("決まった形の結果を返す", () => {
    const r = mockDraft(ctx("夫に話し合いを切り出したい。自分の気持ちを整えるには？"));
    expect(DraftSchema.safeParse(r).success).toBe(true);
    expect(r.level).toBe(3);
    expect(r.beliefs_used).toEqual(["まず自分の土台を整える"]);
    expect(r.draft).toContain("Bさん");
  });
  it("考え方を足さない下書きには入れず、合いそうなものとして返す。足すと入る", () => {
    const plain = mockDraft({ ...ctx("自分の気持ちを整えるには？"), add: "" });
    expect(plain).toMatchObject({ beliefs_used: [], beliefs_fit: ["まず自分の土台を整える"], draft: expect.not.stringContaining("土台") });
    expect(mockDraft({ ...ctx("こんにちは"), add: "まず自分の土台を整える" })).toMatchObject({ beliefs_used: ["まず自分の土台を整える"], draft: expect.stringContaining("土台") });
  });
  it("離婚はL4、直接話したいを拾う", () => {
    expect(mockDraft(ctx("はーい")).topic).toBe(""); // あいさつは、話題として数えない
    expect(mockDraft(ctx("離婚したほうがいいでしょうか")).level).toBe(4);
    expect(mockDraft(ctx("先生と直接話したいです")).wants_direct).toBe(true);
  });
});

describe("ログインのクッキー", () => {
  it("署名が正しく、期限内なら読める", () => {
    const v = makeSessionValue("user1", 1000);
    expect(readSessionValue(v, 2000)).toBe("user1");
  });
  it("改ざん・期限切れは読めない", () => {
    const v = makeSessionValue("user1", 1000);
    expect(readSessionValue(v.replace("user1", "user2"), 2000)).toBeNull();
    expect(readSessionValue(v, 1000 + 31 * 24 * 3600 * 1000)).toBeNull();
  });
});

import { hashPassword, verifyPassword } from "../src/lib/password";
import { normalizeLoginId, passwordProblem } from "../src/lib/loginId";

describe("password", () => {
  it("hashes and verifies", async () => {
    const h = await hashPassword("correct horse");
    expect(h.startsWith("scrypt$")).toBe(true);
    expect(await verifyPassword("correct horse", h)).toBe(true);
    expect(await verifyPassword("wrong horse", h)).toBe(false);
    expect(await verifyPassword("x", null)).toBe(false);
  });
  it("normalizes login ids", () => {
    expect(normalizeLoginId(" Hanako ")).toBe("hanako");
    expect(normalizeLoginId("ＨＡＮＡ_01")).toBe("hana_01");
    expect(normalizeLoginId("ab")).toBeNull();
    expect(normalizeLoginId("はなこ")).toBeNull();
  });
  it("checks new passwords", () => {
    expect(passwordProblem("short")).toMatch(/8文字/);
    expect(passwordProblem("a".repeat(201))).toMatch(/長すぎ/);
    expect(passwordProblem("longenough")).toBeNull();
  });
});
