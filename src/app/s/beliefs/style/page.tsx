import { redirect } from "next/navigation";

/** 前の「話し方」のページ。いまは「分身の人格」 */
export default function StylePage() {
  redirect("/s/beliefs/persona");
}
