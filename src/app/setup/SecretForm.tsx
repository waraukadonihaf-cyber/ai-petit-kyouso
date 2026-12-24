"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { ErrorLine, PasswordField, TextField } from "@/components/LoginFields";

/** 合言葉と名前で確かめる。first は、最初の運営アカウントを作るとき */
export function SecretForm({ action, first, error }: { action: (fd: FormData) => Promise<void>; first: boolean; error?: string }) {
  const [secret, setSecret] = useState("");
  const [name, setName] = useState("");
  return (
    <form action={action} className="space-y-5">
      <div>
        <PasswordField id="secret" label="合言葉" value={secret} onChange={setSecret} />
        <p className="mt-2 text-sm text-gray-600">Render（サーバー）の設定にある「SETUP_SECRET」の値です。</p>
      </div>
      <div>
        <TextField id="name" label={first ? "あなたの名前" : "運営の名前"} value={name} onChange={setName} maxLength={50} />
        <p className="mt-2 text-sm text-gray-600">{first ? "管理画面に出る名前です。" : "ふだん管理画面に出ている、自分の名前です。"}</p>
      </div>
      <ErrorLine>{error}</ErrorLine>
      <Submit />
    </form>
  );
}

function Submit() {
  const { pending } = useFormStatus();
  return (
    <button className="btn-primary h-13 w-full text-base" disabled={pending}>
      {pending ? "確認中…" : "つぎへ"}
    </button>
  );
}
