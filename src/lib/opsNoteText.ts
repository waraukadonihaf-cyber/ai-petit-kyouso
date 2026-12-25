// 運営のひとことの、画面とサーバーの両方で使う部分（DBを読まない）
export const NOTE_MAX = 300;

/** 数字から作る、ひとことの文。運営は、確かめて送るだけでよい。減ったことには触れない */
export function noteIdea(s: { people: number; before: number }) {
  const ask = "困っていることがあれば、ここに返事をください。";
  if (s.people === 0) return `いつもありがとうございます。${ask}`;
  const more = s.before > 0 && s.people > s.before ? `前の7日より${s.people - s.before}人多いです。` : "";
  return `この7日で、${s.people}人に返事を届けてくださいました。${more}ありがとうございます。${ask}`;
}
