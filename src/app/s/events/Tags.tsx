/** 書いたものが、だれに見えるかの札 */
export function SharedTag() {
  return <span className="badge bg-brand-100 text-brand-700">相談者にも見える</span>;
}

export function MemoTag() {
  return <span className="badge bg-gray-200 text-gray-700">先生だけのメモ</span>;
}
