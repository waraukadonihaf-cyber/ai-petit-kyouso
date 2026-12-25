import { redirect } from "next/navigation";
import { CLIENT_BASE } from "@/lib/clientBase";

/** 相談者は、開いたらすぐ先生とのチャット */
export default function ClientHome() {
  redirect(`${CLIENT_BASE}/chat`);
}
