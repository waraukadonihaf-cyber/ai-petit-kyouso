"use client";

import { useState, useTransition } from "react";
import { PERSONA_BLANK, PERSONA_MAX, SAMPLE_ASK, TYPES, typeOf, typeReply, typeText } from "@/lib/persona";
import { BottomBar } from "@/components/BottomBar";
import { Dictate } from "@/components/Dictate";
import { personaExample, savePersona } from "../actions";
import { TalkSample } from "./TalkSample";

/** タイプを選ぶと文が入り、そのまま書き直せる */
export function PersonaForm({ initial, ai, serverTranscription }: { initial: string; ai: boolean; serverTranscription: boolean }) {
  const [text, setText] = useState(initial);
  const [base, setBase] = useState(initial); // 書き直す前の文
  const [backup, setBackup] = useState<string | null>(null); // 選んだり戻したりして、消えた文
  const [made, setMade] = useState<{ text: string; reply: string | null } | null>(null);
  const [pending, start] = useTransition();
  const [making, startMaking] = useTransition();

  /** 文をまるごと入れかえる。先生が書いた文だったら、戻せるようにとっておく */
  function replace(next: string) {
    const own = text.trim() !== "" && typeReply(text) === null;
    setBackup(own ? text : null);
    setBase(next);
    setText(next);
  }

  const on = typeOf(text);
  const back = text !== base ? { label: "元の文に戻す", to: base } : backup !== null ? { label: "前の文に戻す", to: backup } : null;
  const reply = typeReply(text) ?? (made?.text === text ? made.reply : null);
  const failed = made?.text === text && made.reply === null;

  return (
    <div className="space-y-6">
      <section>
        <h2 className="mb-2.5 font-bold">近いタイプを選ぶと、下に文が入ります</h2>
        <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
          {TYPES.map((t) => (
            <button
              key={t.name}
              type="button"
              aria-pressed={t === on}
              onClick={() => replace(typeText(t, text))}
              className={`flex flex-col rounded-xl p-3 text-left ${t === on ? "bg-brand-50 ring-2 ring-brand-600" : "ring-1 ring-gray-300 hover:bg-gray-50"}`}
            >
              <span className={`block text-[15px] font-bold ${t === on ? "text-brand-700" : ""}`}>{t.name}</span>
              <span className="phrase mt-1 block text-xs leading-relaxed text-gray-600">{t.note}</span>
            </button>
          ))}
        </div>
      </section>
      <div className="gap-8 space-y-5 lg:grid lg:grid-cols-[minmax(0,1fr)_24rem] lg:space-y-0">
        <section className="min-w-0">
          <div className="flex min-h-11 items-center justify-between gap-3">
            <label htmlFor="persona" className="font-bold">
              こんな人として返します
            </label>
            {back && (
              <button type="button" onClick={() => replace(back.to)} className="min-h-11 shrink-0 text-sm font-bold text-brand-700">
                {back.label}
              </button>
            )}
          </div>
          <textarea
            id="persona"
            rows={7}
            maxLength={PERSONA_MAX}
            value={text}
            placeholder={PERSONA_BLANK}
            onChange={(e) => setText(e.target.value)}
            className="input field-sizing-content min-h-52 resize-none leading-[1.9]"
          />
          {!text.trim() && <p className="phrase mt-2 text-xs leading-relaxed text-gray-600">空のままでも大丈夫です。分身は、先生が直した返事に合わせて話します。</p>}
          <div className="mt-2">
            <Dictate serverTranscription={serverTranscription} label="話して書き足す" className="btn-secondary h-11 px-4" onText={(t) => setText((x) => (x.trim() ? `${x.trimEnd()}\n${t}` : t).slice(0, PERSONA_MAX))} />
          </div>
        </section>
        <aside aria-live="polite" className="space-y-2 lg:pt-11">
          {reply ? (
            <>
              <TalkSample title="この人格だと、こう返します" ask={SAMPLE_ASK} reply={reply} />
              <p className="text-xs text-gray-600">見本の文です。実際の返事は、相談に合わせて書きます。</p>
            </>
          ) : text.trim() && ai ? (
            <>
              <button type="button" disabled={making} className="btn-soft h-12 w-full" onClick={() => startMaking(async () => setMade({ text, reply: await personaExample(text).catch(() => null) }))}>
                {making ? "作っています…" : "この人格で、返事の例を見る"}
              </button>
              {failed && <p className="text-sm text-red-700">例を作れませんでした。少し待って、もう一度お試しください。</p>}
            </>
          ) : text.trim() ? (
            <p className="phrase rounded-xl bg-gray-100 p-4 text-sm leading-relaxed text-gray-700">書き直した文での返事の例は、本物のAIをつなぐと見られます。</p>
          ) : null}
        </aside>
      </div>
      <BottomBar>
        <button type="button" className="btn-primary h-13 w-full text-base lg:max-w-72" disabled={pending} onClick={() => start(() => savePersona(text))}>
          {pending ? "保存しています…" : "保存する"}
        </button>
      </BottomBar>
    </div>
  );
}
