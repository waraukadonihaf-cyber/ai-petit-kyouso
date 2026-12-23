const ITEMS: { act: string; lead: string; gain: string }[] = [
  { act: "今日の気持ちを話す", lead: "「私が我慢すれば」の続きを、", gain: "初めて聞いてもらえる。" },
  { act: "3分だけ書く", lead: "怒りの下にあった", gain: "「寂しかった」に気づく。" },
  { act: "同じ悩みの人と話す", lead: "説明しなくても、", gain: "「わかる」が返ってくる。" },
  { act: "先生と1対1で話す", lead: "「どうしたらいい？」が、", gain: "「私はこうしたい」に変わる。" },
];

/** 「すること → 得られるもの」。トップページと先生の紹介ページで同じものを出す */
export function WhatYouGet() {
  return (
    <section className="bg-night-glow text-white">
      <div className="mx-auto max-w-5xl px-5 py-14 md:grid md:grid-cols-2 md:gap-12 md:py-20">
        <h2 className="phrase font-serif text-4xl font-black leading-snug tracking-tight md:text-5xl md:leading-snug">
          「大丈夫」って
          <br />
          言うの、
          <br />
          今日はお休み。
        </h2>
        <div className="mt-7 md:mt-0">
          <ul>
            {ITEMS.map((it, i) => (
              <li key={it.act} className={i === 0 ? "-mx-2 mb-1 rounded-2xl bg-fill p-5 text-on-fill" : `px-3 py-4 ${i > 1 ? "border-t border-white/15" : ""}`}>
                <p className={`text-sm font-bold ${i === 0 ? "" : "text-white/75"}`}>{it.act}　→</p>
                <p className="phrase mt-1 font-serif text-xl font-bold leading-relaxed sm:text-2xl sm:leading-relaxed">
                  {it.lead}
                  <br />
                  <span className={i === 0 ? "" : "text-brand-400"}>{it.gain}</span>
                </p>
              </li>
            ))}
          </ul>
          <p className="mt-5 text-xs text-white/70">返事はAIが下書きし、先生が確かめて送ります。</p>
        </div>
      </div>
    </section>
  );
}
