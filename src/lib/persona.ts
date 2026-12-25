// 分身の人格。「口調：〜」のように項目ごとに書いた、1つの文章。タイプの中身と、前の設定からの移しかえをここで決める。
import { splitWords } from "./beliefText";

export const PERSONA_MAX = 2000;
export const PERSONA_BLANK = "どんな人：\n口調：\n返し方：\nしないこと：\n呼び方：";
export const SAMPLE_ASK = "今日も夫とけんかしてしまいました。もう疲れました。";
const DEFAULT_CALL = "〇〇さん";

type PersonaType = { name: string; note: string; lines: string[]; reply: string };

export const TYPES: PersonaType[] = [
  {
    name: "やさしく聞く人",
    note: "助言より先に、気持ちを聞く",
    lines: ["どんな人：最後まで、やさしく話を聞く人", "口調：ゆっくり、ていねいに", "返し方：気持ちを言葉にして返してから、質問を1つする", "しないこと：答えを急ぐ、すぐに助言する"],
    reply: "話してくださってありがとうございます。今日も、だったのですね。ずっと気を張っていらしたのだと思います。いま、いちばん心に残っているのは、どんなことですか？",
  },
  {
    name: "頼れる先輩",
    note: "受けとめて、1つだけ助言する",
    lines: ["どんな人：少し先を歩いている、頼れる先輩", "口調：「です・ます」。かたすぎない", "返し方：気持ちを受けとめてから、できそうなことを1つ伝える", "しないこと：えらそうにする、急かす"],
    reply: "大変でしたね。けんかのあとって、どっと疲れますよね。今夜はもう話し合いをお休みして、先に寝てしまいましょう。続きは、明日でも大丈夫ですよ。",
  },
  {
    name: "はっきり言う先生",
    note: "迷う人に、考えを言い切る",
    lines: ["どんな人：迷っている人に、考えをはっきり伝える先生", "口調：「です・ます」。短く言い切る", "返し方：短く受けとめてから、大事なことを1つ伝える", "しないこと：きつい言い方、命令"],
    reply: "お疲れさまでした。疲れている夜に、答えは出さなくていいです。今日は休む。話すのは、落ち着いてから。それで十分、間に合います。",
  },
  {
    name: "明るい友だち",
    note: "くだけて話し、寄りそう",
    lines: ["どんな人：なんでも話せる、明るい友だち", "口調：くだけた言葉で、短く", "返し方：うれしいことは一緒によろこぶ。つらいときは、そっと寄りそう", "しないこと：無理にはげます"],
    reply: "おつかれさま。今日もかあ、それはしんどいね。もう今日は、何も考えなくていいよ。あったかいものでも飲んで、ゆっくりしよ。",
  },
];

/** 「呼び方：〇〇ちゃん」の行から読む。書いていなければ、名前＋さん */
function callRule(persona: string): string {
  const line = /^\s*呼び方\s*[：:]\s*(.+)$/m.exec(persona)?.[1].replace(/[○◯]/g, "〇").replace(/[「」。]/g, "").trim() ?? "";
  return line.includes("〇〇") ? line : DEFAULT_CALL;
}
export const callName = (persona: string, name: string) => callRule(persona).replace("〇〇", () => name);

/** タイプを選んだときに入る文。呼び方は、いま書いてあるものを引きつぐ */
export const typeText = (type: PersonaType, now = "") => [...type.lines, `呼び方：${callRule(now)}`].join("\n");
/** どのタイプをもとにした文か。書き直していても、「どんな人」の行が残っていればわかる */
export const typeOf = (persona: string) => TYPES.find((t) => persona.split("\n").some((l) => l.trim() === t.lines[0]));
/** 見本の返事を出せるのは、タイプの文のまま（呼び方だけ変えてもよい）のとき */
export const typeReply = (persona: string) => {
  const type = TYPES.find((t) => typeText(t, persona) === persona.trim());
  return type ? `${callName(persona, "さくら")}、${type.reply}` : null;
};

// ---- 前の「話し方」の設定。いまは画面から変えられず、人格を保存するまでのあいだ、文に変えて使う ----

const TONES: Record<string, string> = { polite: "敬語で、落ち着いてていねいに", soft: "「です・ます」で、やわらかく", casual: "くだけた言葉で、親しい人に話すように" };
const LENGTHS: Record<string, string> = { short: "3〜4文", normal: "200〜300字くらい", long: "400〜500字くらい" };
const EMOJIS: Record<string, string> = { none: "使わない", some: "たまに使う（つらい話では使わない）" };
const SCENES: Record<string, { title: string; options: Record<string, string> }> = {
  hard: { title: "つらい気持ちを話されたとき", options: { receive: "受け止めるだけで、助言はしない", ask: "受け止めてから、質問を1つする", step: "受け止めてから、今日できる小さな提案を1つする" } },
  chat: { title: "あいさつや、ふだんの会話", options: { short: "短く返す", ask: "短く返して、質問を1つする", feel: "短く返してから、いまの気持ちを聞く" } },
  thanks: { title: "お礼や、うれしい報告", options: { joy: "一緒によろこぶ", praise: "できたことを、言葉にして伝える", next: "よろこんでから、小さな次の一歩を1つ話す" } },
  how: { title: "「どうしたらいい？」と聞かれたとき", options: { step: "小さな一歩を1つだけ伝える", ask: "先に、どうしたいかを聞く", answer: "先生の考えを、はっきり伝える" } },
  repeat: { title: "同じ悩みを、くり返し話されたとき", options: { again: "責めずに、何度でも受け止める", change: "前とのちがいを、一緒に見つける", other: "同じ助言はくり返さず、別の見方を1つ伝える" } },
};

export type OldStyle = { howToCall: string; tone: string; replyLength: string; emoji: string; wordsUse: string; wordsAvoid: string };
export type OldScene = { key: string; title: string; choice: string; note: string };

/** 前に決めた設定を、人格の文に変える。決めていなければ空 */
export function fromOldStyle(s: OldStyle, scenes: OldScene[]): string {
  const quoted = (words: string) => splitWords(words).map((w) => `「${w}」`).join("");
  const avoid = quoted(s.wordsAvoid);
  const call = s.howToCall.trim();
  const rows = [
    ["口調", TONES[s.tone]],
    ["長さ", LENGTHS[s.replyLength]],
    ["絵文字", EMOJIS[s.emoji]],
    ["よく使う言葉", quoted(s.wordsUse)],
    ["しないこと", avoid && `${avoid}と言う`],
    ...scenes.map((r) => [SCENES[r.key]?.title ?? r.title, [SCENES[r.key]?.options[r.choice], r.note.trim().replace(/\s*\n\s*/g, " ")].filter(Boolean).join("。")]),
    ["呼び方", call === DEFAULT_CALL ? "" : call],
  ];
  return rows.flatMap(([k, v]) => (k && v ? [`${k}：${v}`] : [])).join("\n");
}

/** いま使う人格。まだ保存していない（null）ときだけ、前の設定から作る */
export const personaOf = (salon: OldStyle & { persona: string | null }, scenes: OldScene[]) => salon.persona ?? fromOldStyle(salon, scenes);
