import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";

// Entry point: signed-in users go straight to the directory search; everyone
// else to sign-in. (Also where the header logo "home" link lands.)
export default async function Home() {
  const session = await auth();
  redirect(session?.user ? "/directory" : "/login");
}
