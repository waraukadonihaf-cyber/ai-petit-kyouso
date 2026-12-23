const TILE = "flex flex-col justify-between gap-10 rounded-card p-6";

/** 「すること → 得られるもの」。トップページと先生の紹介ページで同じものを出す */
export function WhatYouGet() {
  return (
    <section className="mx-auto w-full max-w-5xl px-4 py-14 md:px-5 md:py-20">
      <h2 className="headline px-1 text-4xl leading-snug md:text-5xl md:leading-snug">
        話したあと、
        <br className="md:hidden" />
        こう変わる。
      </h2>
      <ul className="mt-6 grid grid-cols-2 gap-2.5 md:grid-cols-4 md:gap-4">
        <li className={`${TILE} bg-mesh col-span-2 min-h-60 md:min-h-72`}>
          <p className="text-sm font-medium">今日の気持ちを話す</p>
          <p className="phrase headline text-[27px] leading-snug md:text-3xl md:leading-snug">「私が我慢すれば」の続きを、初めて聞いてもらえる。</p>
        </li>
        <li className={`${TILE} bg-fill text-on-fill min-h-52`}>
          <p className="text-[13px] text-white/80">3分だけ書く</p>
          <p className="phrase text-lg font-medium leading-normal">怒りの下の「寂しかった」に気づく。</p>
        </li>
        <li className={`${TILE} min-h-52 bg-white`}>
          <p className="text-[13px] text-gray-600">同じ悩みの人と話す</p>
          <p className="phrase text-lg font-medium leading-normal">説明しなくても「わかる」が返る。</p>
        </li>
        <li className={`${TILE} bg-mesh-cool col-span-2 min-h-52 md:col-span-4`}>
          <p className="text-sm font-medium">先生と1対1で話す</p>
          <p className="phrase headline text-2xl leading-snug md:text-3xl md:leading-snug">「どうしたらいい？」が、「私はこうしたい」に。</p>
        </li>
      </ul>
      <p className="mt-4 px-1 text-xs text-gray-600">返事はAIが下書きし、先生が確かめて送ります。</p>
    </section>
  );
}
