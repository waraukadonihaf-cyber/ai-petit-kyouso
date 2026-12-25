// 運営のひとことの、画面とサーバーの両方で使う部分（DBを読まない）
export const NOTE_MAX = 300;

/** 数字から作る、ひとことの案。書き出しの手間を減らす。ほめる材料がなければ null */
export function noteIdea(s: { people: number; before: number }): string | null {
  if (s.people === 0) return null;
  const more = s.before > 0 && s.people > s.before ? `前の7日より${s.people - s.before}人多いです。` : "";
  return `この7日で、${s.people}人に返事を届けてくださいました。${more}ありがとうございます。困っていることがあれば、ここに返事をください。`;
}
