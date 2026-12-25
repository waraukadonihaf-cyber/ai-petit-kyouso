/** 全角・半角、大文字・小文字、ひらがな・カタカナ、空白のちがいをそろえる */
const plain = (s: string) =>
  s
    .normalize("NFKC")
    .toLowerCase()
    .replace(/\s/g, "")
    .replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));

/** 名前で探す。「さん」を付けて打っても見つかる。何も打っていなければ全員 */
export function findByName<T extends { name: string }>(people: T[], word: string): T[] {
  const q = plain(word);
  return q ? people.filter((p) => `${plain(p.name)}さん`.includes(q)) : people;
}
