import { redirect } from "next/navigation";
import { currentUser, homeFor } from "@/lib/auth";

export default async function Top() {
  const user = await currentUser();
  if (user) redirect(homeFor(user.role));
  redirect("/login");
}
