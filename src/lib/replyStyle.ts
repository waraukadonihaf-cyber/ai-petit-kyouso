// 話し方と、場面ごとの返し方。えらべる中身・AIへの伝え方・見本の文を、ここだけで決める。

type Option = { value: string; label: string; rule: string };

/** 値が空なら「指定しない」 */
export const NO_CHOICE = "指定しない";

export const TONES: Option[] = [
  { value: "polite", label: "ていねい", rule: "敬語で、落ち着いてていねいに話す" },
  { value: "soft", label: "やわらかい", rule: "「です・ます」で、やわらかく親しみをこめて話す" },
  { value: "casual", label: "くだけた", rule: "「です・ます」を使わず、親しい人に話すようにくだけて話す。失礼な言い方や命令はしない" },
];
export const LENGTHS: Option[] = [
  { value: "short", label: "短め", rule: "3〜4文で短く" },
  { value: "normal", label: "ふつう", rule: "200〜300字程度" },
  { value: "long", label: "しっかり", rule: "400〜500字程度" },
];
export const EMOJIS: Option[] = [
  { value: "none", label: "使わない", rule: "使わない" },
  { value: "some", label: "たまに使う", rule: "1つの返信に1つまで。つらい気持ちや深刻な話への返信では使わない" },
];
export const CALLS = ["〇〇さん", "〇〇ちゃん"];
const DEFAULT_CALL = "〇〇さん";

export type StyleChoice = { tone: string; replyLength: string; emoji: string; howToCall: string };

const pick = (options: Option[], value: string) => options.find((o) => o.value === value);
/** 知らない値は「指定しない」にする */
export const known = (options: Option[], value: unknown) => (typeof value === "string" ? (pick(options, value)?.value ?? "") : "");
export const optionLabel = (options: Option[], value: string) => pick(options, value)?.label ?? NO_CHOICE;

export const callRule = (howToCall: string) => howToCall.trim() || DEFAULT_CALL;
export const callName = (howToCall: string, name: string) => callRule(howToCall).replace("〇〇", name);

/** AIに渡す、話し方の決まり */
export function styleRules(s: StyleChoice): string[] {
  return [
    `相談者の呼び方：${callRule(s.howToCall)}`,
    `口調：${pick(TONES, s.tone)?.rule ?? "指定なし。先生が直した例があれば合わせ、なければ相談者に合うやさしい話し方にする"}`,
    `返信の長さ：${pick(LENGTHS, s.replyLength)?.rule ?? "指定なし。相談の長さと内容に合わせる。200〜300字を目安にする"}`,
    `絵文字：${pick(EMOJIS, s.emoji)?.rule ?? "指定なし。先生が直した例で使っていなければ、使わない"}`,
  ];
}

// ---- 話し方の見本（決まった文。えらぶたびに、その場で変わる） ----

export const SAMPLE_ASK = "今日も夫とけんかしてしまいました。もう疲れました。";
export const SAMPLE_CHAT = "おはようございます。今日は寒いですね。";
const SAMPLE: Record<string, string[]> = {
  polite: ["お話しくださり、ありがとうございます。", "けんかのあとは、心も体もお疲れになりますよね。", "今日は、何も決めなくて大丈夫です。", "温かいものを飲んで、ゆっくりお休みください。", "落ち着かれましたら、いちばんおつらかったことを、お聞かせください。"],
  soft: ["話してくれてありがとう。", "けんかのあとは、くたくたになりますよね。", "今日はもう、何も決めなくて大丈夫ですよ。", "温かいものを飲んで、少し休んでくださいね。", "落ち着いたら、何がいちばんつらかったかを、また聞かせてください。"],
  casual: ["話してくれてありがとう。", "けんかのあとって、くたくたになるよね。", "今日はもう、何も決めなくていいよ。", "温かいものでも飲んで、ゆっくりしてね。", "落ち着いたら、何がいちばんつらかったか、また聞かせてね。"],
};
const CHAT: Record<string, string> = {
  polite: "おはようございます。本当に寒いですね。昨夜は、よくお休みになれましたか？",
  soft: "おはようございます。本当に寒いですね。昨日は、少し眠れましたか？",
  casual: "おはよう。ほんとに寒いね。昨日は、少し眠れた？",
};

export function styleSample(s: StyleChoice, words: string[] = [], name = "さくら"): string {
  const count = { short: 3, long: 5 }[s.replyLength] ?? 4;
  const text = (SAMPLE[s.tone] ?? SAMPLE.soft).slice(0, count).join("");
  const word = words.find((w) => !text.includes(w));
  return `${callName(s.howToCall, name)}、${text}${word ? (/[。！？!?]$/.test(word) ? word : `${word}。`) : ""}`;
}

export const chatSample = (s: StyleChoice, name = "さくら") => `${callName(s.howToCall, name)}、${CHAT[s.tone] ?? CHAT.soft}${s.emoji === "some" ? "☕" : ""}`;

// ---- こんなとき、どう返す？ ----

export type SceneOption = { value: string; label: string; note: string; rule: string; sample: string };
export type Scene = { key: string; title: string; ask: string; options: SceneOption[] };

export const SCENES: Scene[] = [
  {
    key: "hard",
    title: "つらい気持ちを話されたとき",
    ask: SAMPLE_ASK,
    options: [
      { value: "receive", label: "受け止めるだけ", note: "気持ちを言葉にして返す。助言はしない", rule: "気持ちを言葉にして受け止める。助言や提案はしない", sample: "話してくれてありがとう。けんかのあとは、くたくたになりますよね。今日はもう、何も決めなくて大丈夫ですよ。" },
      { value: "ask", label: "受け止めてから、質問する", note: "もう少し聞かせてもらう", rule: "まず気持ちを受け止め、そのあと答えやすい質問を1つだけする。助言はしない", sample: "話してくれてありがとう。けんかのあとは、くたくたになりますよね。いま、いちばん心に残っている言葉は何ですか？" },
      { value: "step", label: "受け止めてから、小さな提案をする", note: "今日できることを1つだけ", rule: "まず気持ちを受け止め、そのあと今日できる小さなことを1つだけ提案する", sample: "話してくれてありがとう。けんかのあとは、くたくたになりますよね。今夜は、温かいものを1杯だけ、ゆっくり飲んでみませんか。" },
    ],
  },
  {
    key: "chat",
    title: "あいさつや、ふだんの会話",
    ask: SAMPLE_CHAT,
    options: [
      { value: "short", label: "短く返す", note: "あいさつに、あいさつで返す", rule: "あいさつや話題に短く返す。助言や質問はしない", sample: "おはようございます。本当に寒いですね。温かくして過ごしてくださいね。" },
      { value: "ask", label: "短く返して、ひとつ質問する", note: "会話が続くようにする", rule: "短く返し、答えやすい質問を1つだけする。助言はしない", sample: "おはようございます。本当に寒いですね。昨日は、少し眠れましたか？" },
      { value: "feel", label: "返してから、いまの気持ちを聞く", note: "相談につなげる", rule: "短く返し、いまの気持ちや最近の様子をやさしく聞く", sample: "おはようございます。本当に寒いですね。このごろ、気持ちのほうはいかがですか？" },
    ],
  },
  {
    key: "thanks",
    title: "お礼や、うれしい報告",
    ask: "昨日は、自分の気持ちを夫に言えました。ありがとうございました。",
    options: [
      { value: "joy", label: "一緒によろこぶ", note: "うれしい気持ちを、そのまま返す", rule: "一緒によろこぶ。次の課題や助言は出さない", sample: "教えてくれてありがとう。言えたんですね。私もとてもうれしいです。" },
      { value: "praise", label: "できたことを、言葉にする", note: "その人の力だと伝える", rule: "一緒によろこび、相談者ができたことを具体的に言葉にする。先生のおかげではなく、本人の力だと伝える", sample: "言えたんですね。こわい気持ちがあっても、自分の言葉で伝えた。それは、あなたの力です。" },
      { value: "next", label: "よろこんでから、次の一歩を話す", note: "いい流れを、続けられるようにする", rule: "一緒によろこび、そのあと続けられそうな小さな一歩を1つだけ提案する", sample: "言えたんですね。とてもうれしいです。よかったら、言えたときの気持ちを一行だけ書いておきませんか。" },
    ],
  },
  {
    key: "how",
    title: "「どうしたらいい？」と聞かれたとき",
    ask: "夫が口をきいてくれません。どうしたらいいですか？",
    options: [
      { value: "step", label: "小さな一歩を、1つだけ伝える", note: "答えを急がず、できることから", rule: "答えを急がず、登録された考え方から、今日できる小さな一歩を1つだけ伝える", sample: "口をきいてもらえないのは、苦しいですよね。今日は、あいさつだけ、いつもどおりにしてみませんか。" },
      { value: "ask", label: "先に、どうしたいかを聞く", note: "本人の答えを、一緒に見つける", rule: "すぐに答えを出さず、本人がどうしたいかを先に1つだけ質問する", sample: "口をきいてもらえないのは、苦しいですよね。もし一つだけ伝わるとしたら、何を分かってほしいですか？" },
      { value: "answer", label: "先生の考えを、はっきり伝える", note: "迷っている人の、よりどころになる", rule: "登録された考え方の範囲で、先生の考えをはっきり伝える。最後は本人が決められるように、命令はしない", sample: "口をきいてもらえないのは、苦しいですよね。私は、追いかけて話しかけなくていいと思います。まず、自分の時間を大切にしてください。" },
    ],
  },
  {
    key: "repeat",
    title: "同じ悩みを、くり返し話されたとき",
    ask: "やっぱり、また同じことで悩んでいます。何度もすみません。",
    options: [
      { value: "again", label: "何度でも、受け止める", note: "くり返すことを、責めない", rule: "くり返し話すことを責めず、何度でも受け止める。前にも聞いたことを指摘しない", sample: "何度でも話してくださいね。同じところで悩むのは、それだけ大切なことだからです。" },
      { value: "change", label: "前とのちがいを、一緒に見つける", note: "少し進んでいることに、気づいてもらう", rule: "受け止めたうえで、これまでのやりとりに書かれている範囲で、前と変わったところを伝えるか質問する。変化を作り話にしない", sample: "話してくれてありがとう。前に話してくれたときと、少しちがうところはありますか？" },
      { value: "other", label: "別の見方を、1つ伝える", note: "同じ助言を、くり返さない", rule: "受け止めたうえで、これまでと同じ助言はくり返さず、登録された考え方から別の見方を1つ伝える", sample: "話してくれてありがとう。今日は解決しようとせず、悩んでいる自分をいたわる日にしてみませんか。" },
    ],
  },
];

export const OWN_SCENE_MAX = 10;
export const sceneOf = (key: string) => SCENES.find((s) => s.key === key) ?? null;

export type SceneRow = { key: string; title: string; choice: string; note: string };

/** 一覧に出す、決めた返し方の短い説明。決めていなければ空 */
export function sceneSummary(row: SceneRow | undefined): string {
  if (!row) return "";
  return sceneOf(row.key)?.options.find((o) => o.value === row.choice)?.label ?? row.note.split("\n")[0];
}

/** AIに渡す形にする。何も決めていない場面は渡さない */
export function sceneRules(rows: SceneRow[]): { title: string; rule: string }[] {
  return rows.flatMap((r) => {
    const scene = sceneOf(r.key);
    const title = scene?.title ?? r.title;
    const rule = [scene?.options.find((o) => o.value === r.choice)?.rule, r.note.trim()].filter(Boolean).join("。先生の言葉：");
    return title && rule ? [{ title, rule }] : [];
  });
}
