import Link from "next/link";
import { dayParts, type WordMessage } from "@/lib/dailyWords";
import { dayWords } from "@/lib/digest";
import { VOICE_ONLY_TEXT } from "@/lib/voice";
import { Icon } from "@/components/Icons";
import { VoicePlayer } from "@/components/VoicePlayer";

const fmtTime = (d: Date) => new Intl.DateTimeFormat("ja-JP", { timeZone: "Asia/Tokyo", hour: "numeric", minute: "2-digit" }).format(d);

/** 相談者の「記録帳」の1日 */
export function DayView({
  base,
  day,
  salon,
  messages,
  digest,
}: {
  base: string;
  day: string;
  salon: { showAiNote: boolean };
  messages: WordMessage[];
  digest: { quote: string; points: string[]; sourceKey: string } | null;
}) {
  const { quote, points } = dayWords(messages, digest);
  const p = dayParts(day);
  const quotedIn = messages.find((m) => m.body.includes(quote));

  return (
    <div>
      <div aria-hidden className="bg-mesh absolute inset-x-0 top-0 -z-10 h-[26rem] [mask-image:linear-gradient(#000_60%,transparent)]" />
      <Link href={`${base}/records`} className="-ml-1 inline-flex items-center gap-1 py-1 text-sm font-medium">
        <Icon name="back" />
        記録帳
      </Link>
      <h1 className="mt-5">
        <span className="block text-sm font-medium">
          {p.month}月{p.date}日 {p.weekday}
        </span>
        <span className="phrase headline mt-3 block text-[2.2rem] leading-[1.34]">{quote}</span>
      </h1>
      {quotedIn && <p className="mt-3 text-[13px] font-medium">届いたメッセージから、そのままの言葉で</p>}

      {points.length > 0 && (
        <section className="card mt-8 px-6 py-5">
          <div className="flex items-center justify-between">
            <h2 className="headline text-xl">この日のまとめ</h2>
            <span className="text-xs text-gray-600">AIが要約</span>
          </div>
          <ul className="mt-1 divide-y divide-gray-200">
            {points.map((t, i) => (
              <li key={i} className="phrase py-3 text-[15px] leading-relaxed">
                {t}
              </li>
            ))}
          </ul>
        </section>
      )}

      <h2 className="headline mb-3 mt-8 text-xl">もとのメッセージ</h2>
      <div className="space-y-3">
        {messages.map((m) => (
          <article key={m.id} className="card rounded-tl-md px-6 py-5">
            <p className="mb-1.5 text-xs text-gray-600">
              {fmtTime(m.createdAt)}
              {!m.voice && salon.showAiNote && "・AIの補助あり"}
            </p>
            {m.voice && <VoicePlayer messageId={m.id} durationSec={m.voice.durationSec} hasText={m.body !== VOICE_ONLY_TEXT} />}
            {!(m.voice && m.body === VOICE_ONLY_TEXT) && (
              <p className="whitespace-pre-wrap text-[15px] leading-relaxed">{m === quotedIn ? <Marked text={m.body} quote={quote} /> : m.body}</p>
            )}
          </article>
        ))}
      </div>
      <Link href={`${base}/chat`} className="btn-secondary mt-5 h-12 w-full">
        相談の画面で見る
      </Link>
    </div>
  );
}

/** 大きく出した一文が、もとのどこにあったかを色で示す */
function Marked({ text, quote }: { text: string; quote: string }) {
  const i = text.indexOf(quote);
  return (
    <>
      {text.slice(0, i)}
      <mark className="rounded-sm bg-brand-100 text-inherit">{quote}</mark>
      {text.slice(i + quote.length)}
    </>
  );
}
