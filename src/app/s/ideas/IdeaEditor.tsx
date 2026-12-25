"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { FILE_MAX_COUNT, KIND_LABEL, PDF, ideaProblem, youtubeId, type IdeaKind, type ShownFile, type ShownIdea, type ThumbChoice } from "@/lib/ideas";
import type { Way } from "@/lib/ideaHints";
import type { IdeaInput } from "@/lib/ideaStore";
import { uploadForm } from "@/lib/browserFile";
import { BottomBar } from "@/components/BottomBar";
import { Dictate } from "@/components/Dictate";
import { Icon } from "@/components/Icons";
import { PanelButton } from "@/components/SidePanel";
import { VideoThumb } from "@/components/VideoThumb";
import { autosaveIdea, deleteIdea, discardEdit, publishIdea } from "./actions";
import { CategoryPicker } from "./CategoryPicker";
import { IdeaPreview } from "./IdeaPreview";
import { ThumbPicker } from "./ThumbPicker";

export type EditorInitial = {
  id: string;
  kind: IdeaKind;
  title: string;
  link: string;
  point: string;
  body: string;
  categoryId: string | null;
  files: ShownFile[];
  topic: string;
  beliefId: string;
} & ThumbChoice;

const NEW_TITLE: Record<IdeaKind, string> = { TEXT: "文章を書く", VIDEO: "動画を載せる", FILE: "資料を載せる" };
const joinAnswers = (a: string[]) => a.map((x) => x.trim()).filter(Boolean).join("\n\n");

/** 載せるもの1つを書く画面。書いたところまで自動で保存し、相談者からの見え方を確かめてから見せる */
export function IdeaEditor({
  initial,
  live,
  way,
  voiceFirst = false,
  memo,
  by,
  dailyWord,
  categories,
  clients,
  nextNo,
  serverTranscription,
}: {
  initial: EditorInitial;
  /** もう相談者に見せているものを直しているか */
  live: boolean;
  way: Way | null;
  voiceFirst?: boolean;
  memo?: ReactNode;
  by: string;
  dailyWord: string;
  categories: { id: string; name: string }[];
  clients: number;
  /** 見せたときの番号（No.） */
  nextNo: number;
  serverTranscription: boolean;
}) {
  const router = useRouter();
  const { kind } = initial;
  const what = KIND_LABEL[kind];
  const [v, setV] = useState(initial);
  const [answers, setAnswers] = useState<string[] | null>(way ? ["", "", ""] : null);
  const [asking, setAsking] = useState(0);
  const [step, setStep] = useState<"edit" | "preview">("edit");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [voice, setVoice] = useState(voiceFirst);
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const videoId = kind === "VIDEO" ? (youtubeId(v.link) ?? "") : "";

  // ---- 自動保存。1つずつ順番に送り、同じ内容は送らない
  const input: IdeaInput = {
    id: v.id,
    kind,
    title: v.title,
    link: v.link,
    point: v.point,
    body: v.body,
    categoryId: v.categoryId,
    fileIds: v.files.map((f) => f.id),
    thumbStyle: v.thumbStyle,
    thumbWords: v.thumbWords,
    thumbFileId: v.thumbFileId,
    topic: v.topic,
    beliefId: v.beliefId,
  };
  const latest = useRef(input);
  const savedId = useRef(initial.id);
  const lastSaved = useRef(contentKey(input));
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const closed = useRef(false); // 見せた・消したあとは、もう保存しない
  useEffect(() => {
    latest.current = input;
  });

  const save = useCallback((force = false): Promise<string> => {
    const run = queue.current.then(async () => {
      const now = latest.current;
      const key = contentKey(now);
      if (closed.current || (key === lastSaved.current && !(force && !savedId.current))) return savedId.current;
      const r = await autosaveIdea({ ...now, id: savedId.current });
      if (r.error !== undefined) throw new Error(r.error);
      lastSaved.current = key;
      if (!savedId.current) {
        savedId.current = r.id;
        // 読み込み直しても続きから書けるように、下書きのURLにしておく
        if (window.location.pathname === "/s/ideas/new") window.history.replaceState(null, "", `/s/ideas/${r.id}/edit`);
      }
      setNote("自動で保存しました");
      return r.id;
    });
    queue.current = run.catch(() => setNote("保存できていません"));
    return run;
  }, []);

  const key = contentKey(input);
  useEffect(() => {
    if (key === lastSaved.current) return;
    const t = setTimeout(() => void save().catch(() => {}), 1200);
    return () => clearTimeout(t);
  }, [key, save]);
  // ほかの画面へ移ったときも、書いたところまで残す
  useEffect(() => () => void save().catch(() => {}), [save]);

  async function leave(to: string) {
    setBusy("leave");
    try {
      await save();
      router.push(to);
    } catch {
      setBusy("");
      setError("保存できませんでした。通信を確かめて、もう一度お試しください。");
    }
  }
  const listHref = live ? `/s/ideas/${v.id}` : "/s/ideas?tab=draft";
  const saveAndLeave = () => leave(live ? `/s/ideas/${v.id}?saved=pending` : "/s/ideas?tab=draft&saved=draft");

  // ---- 書く
  const set = (k: "title" | "link" | "point" | "body") => (e: { target: { value: string } }) => setV((p) => ({ ...p, [k]: e.target.value }));
  function answer(i: number, text: string) {
    if (!answers) return;
    const next = answers.map((a, n) => (n === i ? text : a));
    setAnswers(next);
    setV((p) => ({ ...p, body: joinAnswers(next) }));
  }
  function spoken(text: string) {
    setVoice(false);
    if (answers) return answer(asking, `${answers[asking]}${text}`);
    setV((p) => ({ ...p, body: p.body.trim() ? `${p.body.trimEnd()}\n\n${text}` : text }));
  }
  function starter(text: string) {
    if (!answers) return;
    answer(asking, `${answers[asking]}${text}`);
    const el = document.getElementById(`answer${asking}`) as HTMLTextAreaElement | null;
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(el.value.length, el.value.length);
    });
  }

  async function addFiles(list: File[]) {
    if (!list.length) return;
    setError("");
    setBusy("file");
    try {
      const id = await save(true);
      if (!v.title.trim()) setV((p) => ({ ...p, title: p.title || list[0].name.replace(/\.[^.]+$/, "").slice(0, 100) }));
      let count = v.files.length;
      for (const file of list) {
        if (count >= FILE_MAX_COUNT) {
          setError(`ファイルは${FILE_MAX_COUNT}つまでです。`);
          break;
        }
        const sent = await sendFile(id, file);
        if ("error" in sent) {
          setError(sent.error);
          continue;
        }
        const added = sent.file;
        count++;
        setV((p) => ({ ...p, files: [...p.files, added] }));
      }
    } catch {
      setError("ファイルを送れませんでした。通信を確かめて、もう一度お試しください。");
    }
    setBusy("");
  }

  async function addThumb(file: File): Promise<{ id: string } | { error: string }> {
    try {
      const sent = await sendFile(await save(true), file);
      return "error" in sent ? sent : { id: sent.file.id };
    } catch {
      return { error: "画像を送れませんでした。通信を確かめて、もう一度お試しください。" };
    }
  }

  // ---- 見え方を確かめて、見せる
  function preview() {
    const problem = ideaProblem(kind, { title: v.title.trim(), videoId, body: v.body.trim(), fileIds: v.files.map((f) => f.id) });
    setError(problem ?? "");
    if (problem) return;
    setStep("preview");
    window.scrollTo(0, 0);
  }
  async function publish() {
    setBusy("publish");
    setError("");
    try {
      const id = await save();
      closed.current = true;
      const r = await publishIdea({ ...latest.current, id });
      // 見せられたときは一覧へ移るので、ここに来るのは足りないものがあるときだけ
      if (r?.error) {
        closed.current = false;
        setError(r.error);
        setStep("edit");
        setBusy("");
      }
    } catch (err) {
      if (isRedirect(err)) throw err;
      closed.current = false;
      setBusy("");
      setError("見せられませんでした。通信を確かめて、もう一度お試しください。");
    }
  }

  const shown: ShownIdea = { id: v.id, kind, title: v.title.trim(), videoId, point: v.point.trim(), body: v.body.trim(), files: v.files, thumbStyle: v.thumbStyle, thumbWords: v.thumbWords, thumbFileId: v.thumbFileId };
  const alert = error && (
    <p role="alert" className="phrase text-sm leading-relaxed text-red-700">
      {error}
    </p>
  );

  if (step === "preview") {
    return (
      <div className="max-w-xl space-y-4">
        <Head title="相談者にはこう見えます" onBack={() => setStep("edit")} />
        <IdeaPreview idea={shown} no={nextNo} by={by} dailyWord={dailyWord} />
        <BottomBar tall>
          {alert}
          <button type="button" className="btn-primary h-13 w-full text-base" onClick={publish} disabled={busy !== ""}>
            {busy === "publish" ? "見せています…" : live ? "直したものを見せる" : clients > 0 ? `${clients}人の相談者に見せる` : "相談者に見せる"}
          </button>
          <div className="grid grid-cols-2 text-sm font-bold text-brand-700">
            <button type="button" className="min-h-11" onClick={() => setStep("edit")}>
              {what}を直す
            </button>
            <button type="button" className="min-h-11" onClick={saveAndLeave} disabled={busy !== ""}>
              {live ? "保存だけする" : "下書きにしておく"}
            </button>
          </div>
        </BottomBar>
      </div>
    );
  }

  return (
    <div className="max-w-xl space-y-5">
      <Head title={live ? `${what}を直す` : NEW_TITLE[kind]} onBack={() => leave(listHref)} disabled={busy !== ""}>
        <span role="status" className="shrink-0 text-xs text-gray-600">
          {note}
        </span>
      </Head>
      {live && (
        <div className="rounded-xl bg-brand-50 p-4 text-sm leading-relaxed text-brand-900">
          <p className="font-bold">相談者には、直す前のものが見えています。</p>
          <p>「直したものを見せる」を押すと入れかわります。</p>
        </div>
      )}
      {v.topic && !live && <p className="break-words text-sm font-bold text-brand-700">{v.topic}</p>}
      {memo}

      {kind === "VIDEO" && (
        <div>
          <label className="label" htmlFor="link">
            YouTubeのリンクを貼る
          </label>
          <input id="link" inputMode="url" value={v.link} onChange={set("link")} className="input" placeholder="https://youtu.be/..." />
          {v.link.trim() && !videoId && <p className="mt-1.5 text-xs text-red-700">YouTubeの動画のリンクではないようです。</p>}
          <p className="mt-1.5 text-xs leading-relaxed text-gray-600">
            「限定公開」の動画も使えます。ただし、リンクを知っている人は誰でも見られます。「非公開」の動画は、相談者には再生できません。
          </p>
          {videoId && (
            <div className="relative mt-3">
              <VideoThumb videoId={videoId} className="aspect-video w-full rounded-xl" />
              <span className="absolute bottom-3 left-3 rounded-full bg-white px-3 py-1 text-xs font-bold text-brand-700">この動画が出ます</span>
            </div>
          )}
        </div>
      )}

      {kind === "FILE" && (
        <div>
          {v.files.length > 0 && (
            <ul className="mb-3 divide-y divide-gray-100 rounded-xl border border-gray-200">
              {v.files.map((f) => (
                <li key={f.id} className="flex items-center gap-3 px-3.5 py-3">
                  <span className={`flex h-12 w-11 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${f.mimeType === PDF ? "bg-red-50 text-red-700" : "bg-brand-100 text-brand-700"}`}>
                    {f.mimeType === PDF ? "PDF" : "写真"}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="line-clamp-2 break-all text-[15px] font-bold leading-snug">{f.name}</span>
                    {f.pages > 0 && <span className="text-xs text-gray-600">{f.pages}ページ</span>}
                  </span>
                  <button type="button" className="min-h-11 px-1 text-sm font-bold text-brand-700" onClick={() => setV((p) => ({ ...p, files: p.files.filter((x) => x.id !== f.id) }))}>
                    外す
                  </button>
                </li>
              ))}
            </ul>
          )}
          {v.files.length < FILE_MAX_COUNT && (
            <label
              className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-brand-400 font-bold text-brand-700 focus-within:border-brand-600 ${v.files.length ? "h-14 text-sm" : "h-40 flex-col bg-brand-50"} ${busy ? "pointer-events-none opacity-60" : ""}`}
            >
              <Icon name={v.files.length ? "plus" : "up"} className={v.files.length ? "h-4 w-4" : "h-8 w-8"} />
              {busy === "file" ? "読みこんでいます…" : v.files.length ? "ファイルを足す" : "PDFや写真をえらぶ"}
              <input
                type="file"
                multiple
                accept="application/pdf,image/*"
                className="sr-only"
                disabled={busy !== ""}
                onChange={(e) => {
                  void addFiles(Array.from(e.target.files ?? []));
                  e.target.value = "";
                }}
              />
            </label>
          )}
          <p className="mt-1.5 text-xs text-gray-600">
            PDFと写真を{FILE_MAX_COUNT}つまで。ひとつ10MBまで
          </p>
        </div>
      )}

      {kind === "TEXT" ? (
        <textarea
          aria-label="タイトル"
          rows={1}
          maxLength={100}
          value={v.title}
          onChange={(e) => setV((p) => ({ ...p, title: e.target.value.replace(/\n/g, "") }))}
          placeholder="タイトル"
          className="field-sizing-content block w-full resize-none border-b border-gray-200 pb-3 text-[22px] font-bold leading-snug placeholder:text-gray-400 focus:border-fill focus:outline-none"
        />
      ) : (
        <div>
          <label className="label" htmlFor="title">
            タイトル
          </label>
          <input id="title" maxLength={100} value={v.title} onChange={set("title")} className="input font-bold" placeholder={kind === "VIDEO" ? "例：まず、自分の土台を整える" : "例：気持ちの整理シート"} />
        </div>
      )}

      {kind === "TEXT" && voice && (
        <div className="rounded-2xl bg-brand-50 px-5 py-8">
          <Dictate big serverTranscription={serverTranscription} label="押して、話す" onText={spoken} onUnavailable={() => bodyRef.current?.focus()} />
          <p className="phrase mt-2 text-center text-sm leading-relaxed text-gray-600">話した言葉が、下の文章に入ります。あとから直せます。3分まで</p>
        </div>
      )}

      {kind === "TEXT" && answers && way && (
        <div className="space-y-5">
          {way.questions.map((q, i) => (
            <div key={q}>
              <label htmlFor={`answer${i}`} className="phrase block text-sm font-bold text-brand-700">
                {i + 1}. {q}
              </label>
              <textarea
                id={`answer${i}`}
                rows={3}
                value={answers[i]}
                onFocus={() => setAsking(i)}
                onChange={(e) => answer(i, e.target.value)}
                className="input field-sizing-content mt-1.5 min-h-24 text-base! leading-relaxed"
              />
              {asking === i && (
                <div className="mt-2 flex flex-wrap items-center gap-2" aria-label="書き出しの例">
                  <span className="text-xs text-gray-600">書き出しの例</span>
                  {way.starters[i].map((s) => (
                    <button key={s} type="button" onClick={() => starter(s)} className="rounded-full bg-brand-100 px-3.5 py-2 text-sm font-bold text-brand-800">
                      {s}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
          <button type="button" className="min-h-11 text-sm font-bold text-brand-700" onClick={() => setAnswers(null)}>
            質問をはずして、1つの文章にする
          </button>
        </div>
      )}

      {kind === "VIDEO" && (
        <div>
          <label className="label" htmlFor="point">
            いちばん伝えたいこと（なくても大丈夫）
          </label>
          <textarea id="point" rows={2} maxLength={300} value={v.point} onChange={set("point")} className="input" />
        </div>
      )}

      {!answers && (
        <div>
          {kind !== "TEXT" && (
            <label className="label" htmlFor="body">
              {kind === "VIDEO" ? "動画の説明（なくても大丈夫）" : "ひとこと（使い方など。なくても大丈夫）"}
            </label>
          )}
          <textarea
            id="body"
            ref={bodyRef}
            aria-label={kind === "TEXT" ? "相談者に見せる文章" : undefined}
            rows={kind === "TEXT" ? 10 : 3}
            maxLength={10000}
            value={v.body}
            onChange={set("body")}
            placeholder={kind === "TEXT" ? "相談者に見せる文章。短くても大丈夫です" : undefined}
            className={kind === "TEXT" ? "field-sizing-content block min-h-64 w-full resize-none text-base leading-[1.95] placeholder:text-gray-400 focus:outline-none" : "input leading-relaxed"}
          />
        </div>
      )}

      <ThumbPicker idea={shown} onChange={(t) => setV((p) => ({ ...p, ...t }))} onUpload={addThumb} />

      <CategoryPicker categories={categories} value={v.categoryId} onChange={(categoryId) => setV((p) => ({ ...p, categoryId }))} />

      <div className="flex flex-wrap justify-center gap-x-6">
        {live && (
          <PanelButton label="直すのをやめる" title="直した内容を消しますか？" buttonClass="min-h-11 text-sm font-bold text-gray-600">
            <p className="text-sm leading-relaxed">いま相談者に見えているものは、そのまま残ります。</p>
            <button
              type="button"
              className="btn-danger h-13 w-full text-base"
              onClick={() => {
                closed.current = true;
                void queue.current.then(() => discardEdit(v.id));
              }}
            >
              直した内容を消す
            </button>
          </PanelButton>
        )}
        {!live && note && (
          <PanelButton label="この下書きを削除する" title="下書きを削除しますか？" buttonClass="min-h-11 text-sm font-bold text-red-700">
            <p className="text-sm leading-relaxed">元に戻せません。</p>
            <button
              type="button"
              className="btn-danger h-13 w-full text-base"
              onClick={() => {
                closed.current = true;
                void queue.current.then(() => {
                  const fd = new FormData();
                  fd.set("id", savedId.current);
                  return deleteIdea(fd);
                });
              }}
            >
              削除する
            </button>
          </PanelButton>
        )}
      </div>

      <BottomBar tall>
        {alert}
        <div className="flex flex-wrap gap-3">
          {kind === "TEXT" && !voice && <Dictate serverTranscription={serverTranscription} onText={spoken} onUnavailable={() => bodyRef.current?.focus()} />}
          <button type="button" className="btn-primary h-13 flex-1 text-base" onClick={preview} disabled={busy !== ""}>
            見え方を確かめる
          </button>
        </div>
        <button type="button" className="min-h-10 w-full text-sm font-bold text-brand-700" onClick={saveAndLeave} disabled={busy !== ""}>
          {live ? "まだ見せずに、保存だけする" : "下書きに保存する"}
        </button>
      </BottomBar>
    </div>
  );
}

function Head({ title, onBack, disabled, children }: { title: string; onBack: () => void; disabled?: boolean; children?: ReactNode }) {
  return (
    <div className="flex min-h-11 items-center gap-1">
      <button type="button" aria-label="もどる" onClick={onBack} disabled={disabled} className="-ml-2.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-gray-100">
        <Icon name="back" />
      </button>
      <h1 className="min-w-0 flex-1 text-xl font-bold">{title}</h1>
      {children}
    </div>
  );
}

async function sendFile(ideaId: string, file: File): Promise<{ file: ShownFile } | { error: string }> {
  const made = await uploadForm(file);
  if ("error" in made) return made;
  made.fd.append("ideaId", ideaId);
  const res = await fetch("/api/idea-file", { method: "POST", body: made.fd });
  const json = (await res.json()) as { file?: ShownFile; error?: string };
  return json.file ? { file: json.file } : { error: json.error ?? "保存できませんでした。" };
}

function contentKey(i: IdeaInput): string {
  return JSON.stringify([i.title, i.link, i.point, i.body, i.categoryId, i.fileIds, i.thumbStyle, i.thumbWords, i.thumbFileId]);
}

function isRedirect(err: unknown): boolean {
  return typeof err === "object" && err !== null && "digest" in err && String((err as { digest: unknown }).digest).startsWith("NEXT_REDIRECT");
}
