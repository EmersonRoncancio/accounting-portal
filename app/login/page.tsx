import { auth } from "@/auth";
import { AuthGate } from "@/features/auth/components/auth-gate";
import { getApplicationPageAccess } from "@/features/auth/route-policy";
import { redirect } from "next/navigation";

export default async function LoginPage() {
  const session = await auth();
  if (
    getApplicationPageAccess("/login", Boolean(session?.user?.id)) ===
    "redirect-to-home"
  ) {
    redirect("/");
  }

  return <AuthGate />;
}
