/**
 * 予定の入力欄。出すときと、あとから直すときで同じものを使う。
 * session は個別セッション。タイトルと定員は聞かず、いまの値をそのまま送る
 */
export function EventFields({ typed, session = false }: { typed: Record<string, string | undefined>; session?: boolean }) {
  const extra = (
    <>
      <div className="sm:col-span-2">
        <label className="label" htmlFor="ev-note">当日の内容（相談者にも見えます）</label>
        <textarea name="note" id="ev-note" defaultValue={typed.note} rows={3} className="input" placeholder={session ? "例：この1か月のことを、ゆっくり聞かせてください" : "例：前半はお話、後半は質問の時間です"} />
      </div>
      <div className="sm:col-span-2">
        <label className="label" htmlFor="ev-bring">持ち物・準備（相談者にも見えます）</label>
        <input name="bring" id="ev-bring" defaultValue={typed.bring} className="input" placeholder="例：飲み物、書くもの" />
      </div>
    </>
  );
  const duration = (
    <div>
      <label className="label" htmlFor="ev-durationMin">時間（分）</label>
      <input type="number" name="durationMin" id="ev-durationMin" defaultValue={typed.durationMin ?? 60} min={10} max={600} className="input" />
    </div>
  );
  return (
    <>
      {session ? (
        <>
          <input type="hidden" name="title" value={typed.title ?? ""} />
          <input type="hidden" name="capacity" value={typed.capacity ?? 1} />
        </>
      ) : (
        <div>
          <label className="label" htmlFor="ev-title">タイトル</label>
          <input name="title" id="ev-title" defaultValue={typed.title} className="input" placeholder="例：オンライン座談会" />
        </div>
      )}
      <div>
        <label className="label" htmlFor="ev-startsAt">日時（日本時間）</label>
        <input type="datetime-local" name="startsAt" id="ev-startsAt" defaultValue={typed.startsAt} required className="input" />
      </div>
      {session ? (
        duration
      ) : (
        <div className="grid grid-cols-2 gap-2">
          {duration}
          <div>
            <label className="label" htmlFor="ev-capacity">定員（0は上限なし）</label>
            <input type="number" name="capacity" id="ev-capacity" defaultValue={typed.capacity ?? 0} min={0} max={1000} className="input" />
          </div>
        </div>
      )}
      <div className="sm:col-span-2">
        <label className="label" htmlFor="ev-place">{session ? "MeetやZoomのURL（会う場所でもOK）" : "参加方法（申し込んだ人だけに見えます。ZoomのURLや場所など）"}</label>
        <input name="place" id="ev-place" defaultValue={typed.place} className="input" placeholder={session ? "https://meet.google.com/…" : undefined} />
      </div>
      {session ? (
        <details className="sm:col-span-2" open={Boolean(typed.note || typed.bring)}>
          <summary className="inline-flex min-h-11 cursor-pointer list-none items-center text-sm text-gray-600 underline">当日の内容・持ち物を書く</summary>
          <div className="grid gap-3 pt-1">{extra}</div>
        </details>
      ) : (
        extra
      )}
    </>
  );
}
