import type { ReactNode } from "react";

/** 画面の下にいつも出しておくボタン。スマホでは下のメニューの場所に重ね、その分の余白を先に取る */
export function BottomBar({ children, tall = false }: { children: ReactNode; tall?: boolean }) {
  return (
    <>
      <div aria-hidden className={`md:hidden ${tall ? "h-20" : "h-8"}`} />
      <div className="fixed inset-x-0 bottom-0 z-20 space-y-2 border-t border-gray-200 bg-white px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 md:sticky md:px-0">{children}</div>
    </>
  );
}
