import { describe, expect, it } from "vitest";
import { diagnosisAnswers } from "@/lib/diagnosis";

describe("悩み診断の答え", () => {
  it("質問の順に並べ、答えていないものは出さない", () => {
    expect(diagnosisAnswers({ どうなりたいか: "まだわからない", いちばんの悩み: "その他", いつごろから: "" })).toEqual([
      { label: "いちばんの悩み", answer: "その他" },
      { label: "どうなりたいか", answer: "まだわからない" },
    ]);
    expect(diagnosisAnswers(null)).toEqual([]);
  });
});
