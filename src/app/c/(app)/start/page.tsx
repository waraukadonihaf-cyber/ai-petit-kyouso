import { saveDiagnosis } from "../../actions";

const QUESTIONS: { name: string; label: string; options: string[] }[] = [
  { name: "q1", label: "いちばんの悩みは？", options: ["夫と話し合えない", "夫の言葉に傷つく", "夫の不倫", "義実家との関係", "離婚するか迷っている", "その他"] },
  { name: "q2", label: "いつごろから続いていますか？", options: ["1か月以内", "半年以内", "1年以上", "もっと前から"] },
  { name: "q3", label: "相手との会話は？", options: ["ふつうにある", "必要なことだけ", "ほとんどない", "話すとけんかになる"] },
  { name: "q4", label: "いまの気持ちにいちばん近いのは？", options: ["不安", "怒り", "悲しい", "疲れた", "自分を責めてしまう"] },
  { name: "q5", label: "どうなりたいですか？", options: ["落ち着いて話せるようになりたい", "自分の気持ちを整理したい", "関係を続けるか決めたい", "まだわからない"] },
];

export default function StartPage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="headline text-3xl">かんたん悩み診断</h1>
        <p className="mt-1 text-sm text-gray-600">5つの質問に答えると、あなたのことが、先生に伝わりやすくなります。答えを見るのは、先生と、返事を手伝うAIだけです。</p>
      </div>
      <form action={saveDiagnosis} className="space-y-4">
        {QUESTIONS.map((q, i) => (
          <fieldset key={q.name} className="card space-y-2">
            <legend className="text-sm font-medium">
              {i + 1}. {q.label}
            </legend>
            {q.options.map((o) => (
              <label key={o} className="flex items-center gap-2 text-sm">
                <input type="radio" name={q.name} value={o} required />
                {o}
              </label>
            ))}
          </fieldset>
        ))}
        <button className="btn-primary w-full">答えを送る</button>
      </form>
    </div>
  );
}
