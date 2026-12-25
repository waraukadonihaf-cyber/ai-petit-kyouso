import { expect, it } from "vitest";
import { findByName } from "@/lib/findByName";

it("名前で探す。かなの種類・空白・「さん」のちがいは気にしない", () => {
  const people = ["ゆみ", "サトミ", "山田 花子", "Aki"].map((name) => ({ name }));
  const names = (q: string) => findByName(people, q).map((p) => p.name);
  expect(names("ユミ")).toEqual(["ゆみ"]);
  expect(names("さと")).toEqual(["サトミ"]);
  expect(names("山田花")).toEqual(["山田 花子"]);
  expect(names("ゆみさん")).toEqual(["ゆみ"]);
  expect(names("ＡＫＩ")).toEqual(["Aki"]);
  expect(names("　")).toHaveLength(4);
  expect(names("いない")).toEqual([]);
});
