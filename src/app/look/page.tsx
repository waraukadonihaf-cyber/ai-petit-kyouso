import { redirect } from "next/navigation";
import { LOOK_BASE } from "@/lib/clientBase";

export default function LookHome() {
  redirect(`${LOOK_BASE}/ideas`);
}
