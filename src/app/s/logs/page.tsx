import { redirect } from "next/navigation";

/** 前の「承認の記録」。いまは「分身の下書きの成績」にある */
export default function LogsPage() {
  redirect("/s/beliefs/score");
}
