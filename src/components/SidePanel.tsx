"use client";

import { useEffect, useRef, useState } from "react";

/** PCでは右から、スマホでは下から出てくる画面。×・Escキー・外側を押すと閉じる */
export function SidePanel({ label, onClose, children }: { label: string; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={label}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && ref.current.close()}
      className="fixed inset-x-0 bottom-0 top-auto m-0 max-h-[90dvh] w-full max-w-none overflow-y-auto rounded-t-2xl bg-white text-gray-900 backdrop:bg-gray-900/40 md:inset-y-0 md:left-auto md:right-0 md:h-dvh md:max-h-none md:w-[27rem] md:rounded-none"
    >
      <div className="relative space-y-5 p-5 pb-[calc(2rem+env(safe-area-inset-bottom))] md:p-7">
        <button type="button" aria-label="閉じる" onClick={() => ref.current?.close()} className="absolute right-3 top-3 z-10 h-11 w-11 rounded-full text-2xl leading-none text-gray-500 hover:bg-gray-100">
          ×
        </button>
        {children}
      </div>
    </dialog>
  );
}

/** 押すと SidePanel が開くボタン */
export function PanelButton({ label, title, buttonClass, children }: { label: string; title: string; buttonClass: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className={buttonClass} onClick={() => setOpen(true)}>
        {label}
      </button>
      {open && (
        <SidePanel label={title} onClose={() => setOpen(false)}>
          <h2 className="pr-10 text-xl font-bold">{title}</h2>
          {children}
        </SidePanel>
      )}
    </>
  );
}
