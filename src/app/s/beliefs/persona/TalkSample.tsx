/** 相談と、分身の返事の見本 */
export function TalkSample({ title, ask, reply }: { title: string; ask: string; reply: string }) {
  return (
    <div className="rounded-2xl bg-brand-50 p-4">
      <p className="text-xs font-bold text-brand-800">{title}</p>
      <p className="phrase ml-auto mt-3 w-fit max-w-[85%] rounded-2xl rounded-br-md bg-white px-3.5 py-2.5 text-sm leading-relaxed">{ask}</p>
      <p className="phrase mr-6 mt-2.5 break-words rounded-2xl rounded-bl-md bg-fill px-3.5 py-2.5 text-[15px] leading-relaxed text-on-fill">{reply}</p>
    </div>
  );
}
