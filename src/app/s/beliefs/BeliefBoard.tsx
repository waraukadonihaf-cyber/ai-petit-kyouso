"use client";

import Link from "next/link";
import { useState, useTransition, type ReactNode } from "react";
import type { Example } from "@/lib/ai/example";
import type { TopicCount } from "@/lib/ideaHintData";
import { Row, RowList } from "@/components/RowList";
import { setBeliefActive } from "./actions";
import { BeliefEditor } from "./BeliefEditor";
import { BeliefExample } from "./BeliefExample";
import { ANY, type Category } from "./CategoryChips";

export type BoardBelief = { id: string; title: string; text: string; categoryId: string | null; autonomy: number; active: boolean; used: number; example: Example | null; exampleModel: boolean };

const QUESTIONS: Record<string, string> = {
  [ANY]: "どんな相談でも、先生が大事にしていることは？",
  夫婦: "夫婦のことで悩む人に、先生がまず伝えたいことは？",
  "家族・義実家": "家族や義実家のことで疲れた人に、先生がまず伝えたいことは？",
  仕事: "仕事で自信をなくした人に、先生がまず伝えたいことは？",
  自分の気持ち: "自分を責めてしまう人に、先生がまず伝えたいことは？",
};
const questionOf = (name: string) => QUESTIONS[name] ?? `「${name}」の相談で、先生がまず伝えたいことは？`;

type Props = { beliefs: BoardBelief[]; categories: Category[]; topics: TopicCount[]; phase1: boolean; serverTranscription: boolean; children: ReactNode };

/** 分身が使う考え方を、分類ごとに見て、その場で書く・直す */
export function BeliefBoard({ beliefs, categories, topics, phase1, serverTranscription, children }: Props) {
  const [filter, setFilter] = useState("all"); // "all"、"any"（どの相談にも）、または分類のID
  const [editing, setEditing] = useState(""); // 直している考え方のID。新しく書くときは "new:分類"
  const [message, setMessage] = useState("");
  const [pending, start] = useTransition();
  const active = beliefs.filter((b) => b.active);
  const stopped = beliefs.filter((b) => !b.active);
  const groups = [{ key: "any", id: null as string | null, name: ANY }, ...categories.map((c) => ({ key: c.id, id: c.id as string | null, name: c.name }))].map((g) => ({
    ...g,
    list: active.filter((b) => b.categoryId === g.id),
  }));
  const open = groups.filter((g) => filter === "all" || g.key === filter);
  const shown = filter === "all" ? open.filter((g) => g.list.length > 0 || editing === `new:${g.key}`) : open;
  const empty = filter === "all" ? open.filter((g) => !shown.includes(g)) : [];

  function edit(key: string) {
    setMessage("");
    setEditing(key);
  }
  const editor = { categories, phase1, serverTranscription, onClose: (m = "") => (setEditing(""), setMessage(m)) };

  return (
    <div className="gap-9 lg:flex">
      <aside className="lg:w-52 lg:shrink-0">
        <p className="mb-2 hidden text-xs text-gray-600 lg:block">分類</p>
        <div role="group" aria-label="分類でしぼる" className="flex flex-wrap gap-2 text-sm font-bold lg:flex-col lg:gap-1 lg:text-[15px]">
          {[{ key: "all", name: "すべて", list: active }, ...groups].map((g) => (
            <button
              key={g.key}
              type="button"
              aria-pressed={filter === g.key}
              disabled={editing !== ""}
              onClick={() => (setFilter(g.key), setMessage(""))}
              className={`flex min-h-10 items-center justify-between gap-1.5 rounded-full px-3.5 disabled:opacity-60 lg:min-h-11 lg:rounded-lg lg:px-3 ${filter === g.key ? "bg-fill text-on-fill lg:bg-brand-100 lg:text-brand-700" : "bg-brand-100 text-brand-800 lg:bg-transparent lg:text-gray-900 lg:hover:bg-gray-50"}`}
            >
              {g.name} <span>{g.list.length}</span>
            </button>
          ))}
        </div>
        <Link href="/s/ideas/categories?from=beliefs" className="mt-1 inline-flex min-h-11 items-center text-sm font-bold text-brand-700 lg:px-3">
          分類の名前や順番を変える
        </Link>
        {editing !== "" && <p className="text-xs text-gray-600 lg:px-3">書きおわると、分類を切りかえられます。</p>}
      </aside>

      <div className="min-w-0 flex-1 space-y-8 pt-3 lg:pt-0">
        {message && (
          <p role="status" className="rounded-lg bg-brand-50 p-3 text-sm text-brand-900">
            {message}
          </p>
        )}
        {shown.map((g) => (
          <section key={g.key}>
            <div className="flex min-h-11 items-center justify-between border-b-2 border-gray-900">
              <h2 className="text-lg font-bold">
                {g.name}
                {g.key === "any" && <span className="ml-2 text-xs font-normal text-gray-600">いつも使います</span>}
              </h2>
              {editing === "" && g.list.length > 0 && (
                <button type="button" onClick={() => edit(`new:${g.key}`)} className="min-h-11 shrink-0 pl-3 text-sm font-bold text-brand-700">
                  ＋ 書く
                </button>
              )}
            </div>
            {editing === `new:${g.key}` && <BeliefEditor categoryId={g.id} {...editor} />}
            {g.list.length === 0 && editing !== `new:${g.key}` && <Ask name={g.name} onWrite={editing === "" ? () => edit(`new:${g.key}`) : undefined} />}
            <ul className="divide-y divide-gray-200">
              {g.list.map((b) =>
                editing === b.id ? (
                  <li key={b.id}>
                    <BeliefEditor belief={b} categoryId={b.categoryId} {...editor} />
                  </li>
                ) : (
                  <li key={b.id} className="py-4">
                    <div className="flex items-start gap-3">
                      <h3 className="phrase min-w-0 flex-1 break-words text-[17px] font-bold leading-snug">{b.title}</h3>
                      {editing === "" && (
                        <button type="button" aria-label={`「${b.title}」を直す`} onClick={() => edit(b.id)} className="-my-2.5 min-h-11 shrink-0 pl-3 text-sm font-bold text-brand-700">
                          直す
                        </button>
                      )}
                    </div>
                    {b.text && <p className="phrase mt-1.5 whitespace-pre-wrap break-words text-[15px] leading-relaxed">{b.text}</p>}
                    {b.used > 0 ? (
                      <Link href={`/s/beliefs/${b.id}`} className="flex min-h-11 w-fit items-center text-xs font-bold text-brand-700">
                        この30日で{b.used}回使いました
                      </Link>
                    ) : (
                      <p className="mt-2 text-xs text-gray-600">この30日は、まだ使っていません</p>
                    )}
                    <BeliefExample key={`${b.title}${b.text}${b.example?.reply ?? ""}`} belief={b} serverTranscription={serverTranscription} />
                  </li>
                ),
              )}
            </ul>
          </section>
        ))}

        {empty.length > 0 && editing === "" && (
          <section>
            <h2 className="mb-2 font-bold">まだ書いていない分類</h2>
            <RowList>
              {empty.map((g) => (
                <Row
                  key={g.key}
                  title={g.name}
                  note={<span className="phrase whitespace-normal">{questionOf(g.name)}</span>}
                  side={
                    <button type="button" className="btn-soft h-11" onClick={() => edit(`new:${g.key}`)}>
                      書く
                    </button>
                  }
                />
              ))}
            </RowList>
          </section>
        )}

        {topics.length > 0 && editing === "" && (
          <section id="topics" className="scroll-mt-4">
            <h2 className="mb-2 font-bold">
              まだ考え方がない相談<span className="ml-2 text-xs font-normal text-gray-600">この30日</span>
            </h2>
            <RowList>
              {topics.slice(0, 5).map((t) => (
                <Row
                  key={t.topic}
                  title={t.topic}
                  note={`${t.count}件`}
                  side={
                    <Link href={`/s/beliefs/teach?topic=${encodeURIComponent(t.topic)}`} className="btn-soft h-11">
                      これに答える
                    </Link>
                  }
                />
              ))}
            </RowList>
          </section>
        )}

        {children}

        {stopped.length > 0 && (
          <details>
            <summary className="flex min-h-11 cursor-pointer items-center text-sm text-gray-600">使うのを止めているもの（{stopped.length}）</summary>
            <RowList>
              {stopped.map((b) => (
                <Row
                  key={b.id}
                  title={b.title}
                  side={
                    <button type="button" className="btn-secondary h-11" disabled={pending} onClick={() => start(() => setBeliefActive(b.id, true))}>
                      また使う
                    </button>
                  }
                />
              ))}
            </RowList>
          </details>
        )}
      </div>
    </div>
  );
}

function Ask({ name, onWrite }: { name: string; onWrite?: () => void }) {
  return (
    <div className="mt-3 rounded-xl bg-brand-50 p-4">
      <p className="text-xs text-gray-600">まだ書いていません</p>
      <p className="phrase mt-1 text-[17px] font-bold leading-snug">{questionOf(name)}</p>
      {onWrite && (
        <button type="button" className="btn-primary mt-3 h-11" onClick={onWrite}>
          書いてみる
        </button>
      )}
    </div>
  );
}
