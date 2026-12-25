"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import type { ReplyFrom } from "@/lib/approval";
import type { BeliefChoice, HelperDraft } from "@/lib/helperDraft";
import type { IdeaCard } from "@/lib/ideaData";
import { hintLines } from "@/lib/platform";
import { AttachIdea } from "@/components/AttachIdea";
import { Icon } from "@/components/Icons";
import { SidePanel } from "@/components/SidePanel";
import { VoiceRecorder } from "@/components/VoiceRecorder";
import { SessionForm } from "@/app/s/events/SessionForm";
import { sendChat } from "../reply";
import { Helper } from "./Helper";

/** 入力欄の文の出どころ。base は、直す前の文 */
type Source = { from: ReplyFrom; base: string; replyDraftId?: string };
const OWN: Source = { from: "own", base: "" };

/** チャットの下の入力欄。文字か声で送る。分身の下書きを使った文は、送る前に確認を出す */
export function Composer({
  clientId,
  name,
  holdIds,
  ready,
  drafting,
  beliefs,
  inviteText,
  sessionPlace,
  ideas,
  startWithVoice,
  serverTranscription,
  listHref,
}: {
  clientId: string;
  name: string;
  /** この画面に出ている、返事を待っている相談。空なら追加の1通になる */
  holdIds: string[];
  /** 相談が届いたときに、分身が作っておいた下書き */
  ready: HelperDraft | null;
  /** 分身が、その下書きをまだ書いている */
  drafting: boolean;
  /** 下書きに足せる考え方 */
  beliefs: BeliefChoice[];
  inviteText: string;
  /** 前の個別セッションで使ったURL */
  sessionPlace: string;
  ideas: IdeaCard[];
  startWithVoice: boolean;
  serverTranscription: boolean;
  /** 送ったあとに出す、待っている人の一覧へのリンク */
  listHref: string;
}) {
  const [text, setText] = useState("");
  const [source, setSource] = useState<Source>(OWN);
  const [ideaId, setIdeaId] = useState("");
  const [choosing, setChoosing] = useState(false);
  const [helping, setHelping] = useState(false);
  // 確認を開いたときに出ていた相談。確認の後ろで届いたものは、まだ読んでいないので閉じない
  const [confirming, setConfirming] = useState<string[] | null>(null);
  const [note, setNote] = useState("");
  const [keepInvite, setKeepInvite] = useState(false);
  const [voice, setVoice] = useState(startWithVoice);
  const [hints, setHints] = useState<string[]>([]);
  const [sent, setSent] = useState(false);
  const [booking, setBooking] = useState(false);
  const [booked, setBooked] = useState(false);
  const [error, setError] = useState("");
  const [sending, startSending] = useTransition();
  const [openedAt, setOpenedAt] = useState(() => Date.now());
  const voiceBox = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (voice) voiceBox.current?.scrollIntoView({ block: "center" });
  }, [voice]);

  function type(v: string) {
    setText(v);
    setSent(false);
    if (!v.trim()) setSource(OWN); // 全部消したら、はじめから自分で書いたのと同じ
  }
  function reflect(v: string, from: Source) {
    setText(v);
    setSource(from);
    setSent(false);
    setHelping(false);
    setTimeout(() => input.current?.focus());
  }
  function finish() {
    setText("");
    setSource(OWN);
    setIdeaId("");
    setNote("");
    setKeepInvite(false);
    setConfirming(null);
    setVoice(false);
    setHints([]);
    setSent(true);
    setOpenedAt(Date.now());
  }
  function send() {
    setError("");
    startSending(async () => {
      const r = await sendChat({ clientId, holdIds: confirming ?? holdIds, text, from: source.from, replyDraftId: source.replyDraftId, note, openedAt, ideaId, keepInvite }).catch(() => ({ error: "通信できませんでした。もう一度お試しください。" }));
      if (r.error) setError(r.error);
      else finish();
    });
  }

  if (voice) {
    return (
      <div ref={voiceBox} className="space-y-2">
        <VoiceRecorder clientId={clientId} holdIds={holdIds} openedAt={openedAt} ideas={ideas} ideaId={ideaId} onIdea={setIdeaId} onSent={finish} hints={hints} serverTranscription={serverTranscription} />
        <button type="button" className="min-h-11 p-1 text-sm text-gray-600 underline" onClick={() => setVoice(false)}>
          文字で送る
        </button>
      </div>
    );
  }

  const written = Boolean(text.trim());
  const edited = text.trim() !== source.base.trim();
  return (
    <div className="sticky bottom-[calc(3.75rem+env(safe-area-inset-bottom))] -mx-4 space-y-2.5 border-t border-gray-200 bg-white px-4 py-3 md:bottom-0 md:mx-0 md:px-0">
      {sent && (
        <p className="flex items-center justify-between gap-3 text-sm font-bold text-brand-700" role="status">
          送りました。
          {listHref && (
            <Link href={listHref} className="p-1 underline">
              待っている人の一覧へ
            </Link>
          )}
        </p>
      )}
      {error && !confirming && <p className="text-sm text-red-700">{error}</p>}
      <AttachIdea ideas={ideas} text={text} value={ideaId} onChange={setIdeaId} open={choosing} onOpen={setChoosing} />
      {booked && (
        <p className="flex items-center justify-between gap-3 text-sm font-bold text-brand-700" role="status">
          個別セッションを入れました。
          <Link href="/s/events" className="p-1 underline">
            予定を見る
          </Link>
        </p>
      )}
      <div className="flex gap-2">
        <button type="button" className="btn-secondary h-11 min-w-0 flex-1 px-2" onClick={() => setHelping(true)}>
          {ready && holdIds.length > 0 ? "分身の下書きを見る" : "分身に下書きを頼む"}
        </button>
        <button
          type="button"
          className="btn-secondary h-11 shrink-0 px-4"
          onClick={() => {
            setBooked(false);
            setBooking(true);
          }}
        >
          <Icon name="calendar" />
          会う日を入れる
        </button>
      </div>
      <div className="flex items-end gap-2">
        <textarea
          ref={input}
          rows={1}
          value={text}
          onChange={(e) => type(e.target.value)}
          aria-label={`${name}さんへのメッセージ`}
          placeholder="メッセージ"
          className="field-sizing-content max-h-48 min-h-11 min-w-0 flex-1 resize-none rounded-3xl border border-gray-300 px-4 py-2.5 text-base focus:border-brand-600 focus:outline-none"
        />
        {ideas.length > 0 && (
          <button type="button" aria-label="教材を添える" className="btn-soft h-11 w-11 px-0" onClick={() => setChoosing(true)}>
            <Icon name="book" />
          </button>
        )}
        {written ? (
          <button type="button" className="btn-primary h-11 px-4" disabled={sending} onClick={() => (source.from === "own" ? send() : setConfirming(holdIds))}>
            {sending ? "送信中" : "送る"}
          </button>
        ) : (
          <button type="button" aria-label="声で送る" className="btn-soft h-11 w-11 px-0" onClick={() => setVoice(true)}>
            <Icon name="mic" />
          </button>
        )}
      </div>

      {helping && (
        <Helper
          clientId={clientId}
          ready={ready}
          drafting={drafting}
          beliefs={beliefs}
          // 先生が書きかけていた文は消さず、その下に入れる
          onReflect={(v, d) => reflect(source.from === "own" && text.trim() ? `${text.trim()}\n${v}` : v, { from: "draft", base: d.text, replyDraftId: d.id })}
          onInvite={() => reflect(inviteText, { from: "invite", base: inviteText })}
          onVoice={(draft) => {
            setHints(hintLines(draft));
            setHelping(false);
            setVoice(true);
          }}
          onClose={() => setHelping(false)}
        />
      )}

      {booking && (
        <SidePanel label="個別セッションを入れる" onClose={() => setBooking(false)}>
          <h2 className="pr-10 text-xl font-bold">{name}さんとの個別セッション</h2>
          <SessionForm
            people={[{ id: clientId, name }]}
            place={sessionPlace}
            onDone={() => {
              setBooking(false);
              setBooked(true);
            }}
          />
        </SidePanel>
      )}

      {confirming && (
        <SidePanel label="送る前の確認" onClose={() => setConfirming(null)}>
          <h2 className="pr-10 text-xl font-bold">{name}さんに送りますか？</h2>
          <p className="whitespace-pre-wrap break-words rounded-2xl bg-brand-100 px-4 py-3 text-[15px] leading-loose">{text.trim()}</p>
          {ideaId && <p className="text-sm text-gray-600">教材「{ideas.find((i) => i.id === ideaId)?.title}」を添えて送ります。</p>}
          {source.from === "draft" && edited && holdIds.length > 0 && (
            <input value={note} onChange={(e) => setNote(e.target.value)} aria-label="直した理由をひとこと（相談者には見えません）" className="input" placeholder="直した理由をひとこと（書かなくてもOK）" />
          )}
          {source.from === "invite" && edited && (
            <label className="flex min-h-11 items-center gap-2 text-sm">
              <input type="checkbox" checked={keepInvite} onChange={(e) => setKeepInvite(e.target.checked)} className="h-5 w-5 accent-brand-600" />
              次からも、この文で誘う
            </label>
          )}
          {error && <p className="text-sm text-red-700">{error}</p>}
          <div className="space-y-2.5">
            <button type="button" className="btn-primary h-13 w-full text-base" disabled={sending} onClick={send}>
              {sending ? "送信中…" : "送る"}
            </button>
            <button type="button" className="btn-secondary h-11 w-full" disabled={sending} onClick={() => setConfirming(null)}>
              もどって直す
            </button>
          </div>
        </SidePanel>
      )}
    </div>
  );
}
