"use client";

import { useState } from "react";
import type { IdeaCard } from "@/lib/ideaData";
import { numberIn } from "@/lib/thumb";
import { Icon } from "./Icons";
import { IdeaNo, IdeaThumb } from "./IdeaThumb";
import { SidePanel } from "./SidePanel";

/**
 * 返事に添える考え方。えらんだものと、文の中の「No.11」から見つけた候補を出す。
 * えらぶ画面を開くボタンは、使う画面ごとに置く場所がちがうので、open で受け取る。
 */
export function AttachIdea({
  ideas,
  text,
  value,
  onChange,
  open,
  onOpen,
}: {
  ideas: IdeaCard[];
  /** 送ろうとしている文 */
  text: string;
  value: string;
  onChange: (id: string) => void;
  open: boolean;
  onOpen: (open: boolean) => void;
}) {
  const [refused, setRefused] = useState("");
  const chosen = ideas.find((i) => i.id === value);
  const no = chosen ? null : numberIn(text);
  const found = no === null ? undefined : ideas.find((i) => i.no === no && i.id !== refused);

  return (
    <>
      <input type="hidden" name="ideaId" value={chosen?.id ?? ""} />
      {(chosen || found) && (
        <div className="ml-6 rounded-2xl border border-gray-200 bg-white p-3 shadow-xs">
          <p className="mb-2 text-xs font-bold text-brand-700">{chosen ? "この考え方を添えて送ります" : `「No.${no}」は、この考え方ですか？`}</p>
          <div className="flex items-center gap-3">
            <IdeaThumb idea={(chosen ?? found)!} className="w-20" />
            <div className="min-w-0 flex-1">
              <IdeaNo no={(chosen ?? found)!.no} />
              <p className="phrase mt-1 break-words text-sm font-bold leading-snug">{(chosen ?? found)!.title}</p>
            </div>
            {chosen && (
              <button type="button" className="min-h-11 px-1 text-sm font-bold text-brand-700" onClick={() => (setRefused(chosen.id), onChange(""))}>
                外す
              </button>
            )}
          </div>
          {found && (
            <div className="mt-3 flex gap-2">
              <button type="button" className="btn-primary h-11 flex-1" onClick={() => onChange(found.id)}>
                添える
              </button>
              <button type="button" className="btn-secondary h-11" onClick={() => setRefused(found.id)}>
                ちがう
              </button>
            </div>
          )}
        </div>
      )}
      {open && (
        <SidePanel label="添える考え方をえらぶ" onClose={() => onOpen(false)}>
          <Chooser
            ideas={ideas}
            onPick={(id) => {
              onChange(id);
              onOpen(false);
            }}
          />
        </SidePanel>
      )}
    </>
  );
}

function Chooser({ ideas, onPick }: { ideas: IdeaCard[]; onPick: (id: string) => void }) {
  const [word, setWord] = useState("");
  const [cat, setCat] = useState("");
  const categories = [...new Set(ideas.map((i) => i.category).filter(Boolean))];
  const q = word.normalize("NFKC").trim().toLowerCase();
  const no = /^(?:no\.?\s*)?(\d+)番?$/.exec(q)?.[1];
  const shown = ideas.filter((i) => (!cat || i.category === cat) && (!q || i.title.normalize("NFKC").toLowerCase().includes(q) || i.no === Number(no)));
  return (
    <>
      <h2 className="pr-10 text-xl font-bold">添える考え方をえらぶ</h2>
      {ideas.length === 0 ? (
        <p className="text-sm leading-relaxed text-gray-600">相談者に見せている考え方が、まだありません。「先生の考え方」から載せると、ここでえらべます。</p>
      ) : (
        <>
          <label className="flex h-11 items-center gap-2 rounded-full border border-gray-300 px-4 focus-within:border-brand-600">
            <Icon name="search" className="h-4.5 w-4.5 text-gray-500" />
            <input
              value={word}
              onChange={(e) => setWord(e.target.value)}
              // 返事の入力欄の中にあるので、Enterで返事が送られないようにする
              onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
              aria-label="番号やタイトルで探す"
              placeholder="番号やタイトルで探す"
              className="min-w-0 flex-1 text-base focus:outline-none sm:text-sm"
            />
          </label>
          {categories.length > 0 && (
            <div className="flex flex-wrap gap-2 text-sm font-bold">
              {["", ...categories].map((c) => (
                <button key={c} type="button" aria-pressed={c === cat} onClick={() => setCat(c)} className={`rounded-full px-4 py-2 ${c === cat ? "bg-fill text-on-fill" : "bg-brand-50 text-brand-700"}`}>
                  {c || "すべて"}
                </button>
              ))}
            </div>
          )}
          {shown.length === 0 && <p className="text-sm text-gray-600">見つかりませんでした。</p>}
          <ul className="divide-y divide-gray-100">
            {shown.map((i) => (
              <li key={i.id}>
                <button type="button" onClick={() => onPick(i.id)} className="flex w-full items-center gap-3 py-3 text-left hover:bg-gray-50">
                  <IdeaThumb idea={i} className="w-20" />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2 text-xs text-gray-600">
                      <IdeaNo no={i.no} className="text-[17px] text-gray-900" />
                      {i.category}
                    </span>
                    <span className="phrase mt-1 block break-words text-[15px] font-bold leading-snug">{i.title}</span>
                  </span>
                  <span className="btn-soft px-3.5">添える</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
