"use client";

import Link from "next/link";
import { useState, useTransition, type MouseEvent, type ReactNode } from "react";
import { CALLS, EMOJIS, LENGTHS, NO_CHOICE, SAMPLE_ASK, SAMPLE_CHAT, TONES, callName, chatSample, styleSample } from "@/lib/replyStyle";
import { BottomBar } from "@/components/BottomBar";
import { Icon } from "@/components/Icons";
import { RowList } from "@/components/RowList";
import { saveStyle, type StyleInput } from "../actions";
import { TalkSample } from "./TalkSample";

export type SceneLink = { key: string; title: string; summary: string };

/** 話し方をえらぶ。えらぶたびに、見本の返事が変わる */
export function StyleForm({ initial, scenes, newScene, children }: { initial: StyleInput; scenes: SceneLink[]; newScene: string | null; children: ReactNode }) {
  const [v, setV] = useState<StyleInput>(initial);
  const [own, setOwn] = useState(initial.howToCall !== "" && !CALLS.includes(initial.howToCall));
  const [pending, start] = useTransition();
  const set = (p: Partial<StyleInput>) => setV((old) => ({ ...old, ...p }));

  // 話し方をえらびかけのまま場面を開いたら、先に保存する
  function open(e: MouseEvent, key: string) {
    if (JSON.stringify(v) === JSON.stringify(initial)) return;
    e.preventDefault();
    start(() => saveStyle(v, key));
  }

  return (
    <div className="gap-10 lg:grid lg:grid-cols-[minmax(0,1fr)_24rem]">
      <aside className="space-y-4 lg:order-last lg:sticky lg:top-8 lg:self-start" aria-live="polite">
        <TalkSample title="えらぶたびに、ここが変わります" ask={SAMPLE_ASK} reply={styleSample(v, v.wordsUse)} />
        <div className="hidden lg:block">
          <TalkSample title="ふだんの会話では" ask={SAMPLE_CHAT} reply={chatSample(v)} />
        </div>
        <p className="text-xs text-gray-600">見本の文です。実際の返事は、相談に合わせて書きます。</p>
      </aside>
      <div className="mt-6 min-w-0 space-y-6 lg:mt-0">
        <div className="grid gap-x-6 gap-y-5 2xl:grid-cols-2">
          <Pick title="口調" options={TONES} value={v.tone} onPick={(tone) => set({ tone })} />
          <Pick title="返事の長さ" options={LENGTHS} value={v.replyLength} onPick={(replyLength) => set({ replyLength })} />
          <Pick title="絵文字" options={EMOJIS} value={v.emoji} onPick={(emoji) => set({ emoji })} />
          <Pick
            title="呼び方"
            options={[...CALLS.map((c) => ({ value: c, label: callName(c, "さくら") })), { value: "own", label: "自分で" }]}
            value={own ? "own" : v.howToCall}
            onPick={(c) => {
              setOwn(c === "own");
              if (c !== "own") set({ howToCall: c });
            }}
          />
        </div>
        {own && (
          <div>
            <label className="label" htmlFor="howToCall">
              〇〇のところに、相談者の名前が入ります
            </label>
            <input id="howToCall" maxLength={50} value={v.howToCall} placeholder="例：〇〇ちゃん" onChange={(e) => set({ howToCall: e.target.value })} className="input" />
          </div>
        )}
        <p className="phrase text-xs leading-relaxed text-gray-600">「{NO_CHOICE}」のところは、相談に合わせて分身が決めます。呼び方だけは「さくらさん」のように、名前＋さんになります。</p>
        <Words title="よく使う言葉" words={v.wordsUse} onChange={(wordsUse) => set({ wordsUse })} placeholder="例：話してくれてありがとう" />
        <Words title="使わない言葉" gray words={v.wordsAvoid} onChange={(wordsAvoid) => set({ wordsAvoid })} placeholder="例：我慢しましょう" />

        <section id="scenes" className="scroll-mt-4">
          <h2 className="text-lg font-bold">こんなとき、どう返す？</h2>
          <p className="phrase mb-3 mt-1 text-sm leading-relaxed text-gray-600">悩みの内容にかかわらず、いつも守る返し方です。決めていない場面は、分身が考えて返します。</p>
          <RowList>
            {scenes.map((s) => (
              <li key={s.key}>
                <Link href={`/s/beliefs/style/${s.key}`} onClick={(e) => open(e, s.key)} className="flex min-h-16 items-center gap-3 px-3.5 py-2.5 hover:bg-gray-50">
                  <span className="min-w-0 flex-1">
                    <span className="phrase block break-words text-[15px] font-bold leading-snug">{s.title}</span>
                    <span className={`mt-0.5 block truncate text-xs leading-relaxed ${s.summary ? "text-brand-700" : "text-gray-600"}`}>{s.summary || NO_CHOICE}</span>
                  </span>
                  {s.summary ? <Icon name="next" className="h-4 w-4 text-gray-400" /> : <span className="btn-soft h-10 px-4">決める</span>}
                </Link>
              </li>
            ))}
          </RowList>
          {newScene && (
            <Link href={`/s/beliefs/style/${newScene}`} onClick={(e) => open(e, newScene)} className="mt-2 flex min-h-11 items-center justify-center text-sm font-bold text-brand-700">
              ＋ ほかの場面を足す
            </Link>
          )}
          {children}
        </section>

        <section>
          <label htmlFor="invite" className="mb-2 block font-bold">
            個別セッションに誘うとき
          </label>
          <textarea id="invite" rows={4} maxLength={1000} value={v.sessionInviteText} onChange={(e) => set({ sessionInviteText: e.target.value })} className="input leading-relaxed" />
        </section>
        <BottomBar>
          <button type="button" className="btn-primary h-13 w-full text-base" disabled={pending} onClick={() => start(() => saveStyle(v))}>
            {pending ? "保存しています…" : "保存する"}
          </button>
        </BottomBar>
      </div>
    </div>
  );
}

function Pick({ title, options, value, onPick }: { title: string; options: { value: string; label: string }[]; value: string; onPick: (v: string) => void }) {
  const all = [{ value: "", label: NO_CHOICE }, ...options];
  return (
    <div role="group" aria-label={title}>
      <p className="mb-1.5 text-[15px] font-bold">{title}</p>
      <div className={`grid gap-1 rounded-xl bg-gray-100 p-1 text-xs font-bold sm:text-[13px] ${all.length === 3 ? "grid-cols-3" : "grid-cols-4"}`}>
        {all.map((o) => (
          <button
            key={o.value}
            type="button"
            aria-pressed={o.value === value}
            onClick={() => onPick(o.value)}
            className={`min-h-11 rounded-lg px-0.5 leading-tight ${o.value === value ? "bg-white text-brand-700 shadow-xs ring-1 ring-brand-400" : "text-gray-600"}`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function Words({ title, words, onChange, placeholder, gray = false }: { title: string; words: string[]; onChange: (w: string[]) => void; placeholder: string; gray?: boolean }) {
  const [text, setText] = useState("");
  function add() {
    const w = text.replace(/[「」]/g, "").trim();
    if (w && !words.includes(w)) onChange([...words, w]);
    setText("");
  }
  return (
    <section>
      <h2 className="mb-2 font-bold">{title}</h2>
      <div className="flex flex-wrap gap-2 text-sm font-bold">
        {words.map((w) => (
          <span key={w} className={`inline-flex max-w-full items-center rounded-full pl-4 ${gray ? "bg-gray-100 text-gray-800" : "bg-brand-100 text-brand-800"}`}>
            <span className="min-w-0 break-words py-2">{w}</span>
            <button type="button" aria-label={`「${w}」を外す`} onClick={() => onChange(words.filter((x) => x !== w))} className="flex h-10 w-10 shrink-0 items-center justify-center text-lg">
              ×
            </button>
          </span>
        ))}
      </div>
      <div className="mt-2 flex gap-2">
        <input
          value={text}
          maxLength={60}
          onChange={(e) => setText(e.target.value)}
          onBlur={add}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.nativeEvent.isComposing) {
              e.preventDefault();
              add();
            }
          }}
          aria-label={`${title}を足す`}
          placeholder={placeholder}
          className="input min-w-0 flex-1"
        />
        <button type="button" onClick={add} className="btn-secondary px-4">
          <Icon name="plus" className="h-4 w-4" />
          足す
        </button>
      </div>
    </section>
  );
}
