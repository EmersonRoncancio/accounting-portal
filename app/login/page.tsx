import { auth } from "@/auth";
import { AuthGate } from "@/features/auth/components/auth-gate";
import {
  AUTHENTICATED_HOME_PATH,
  getApplicationPageAccess,
} from "@/features/auth/route-policy";
import { redirect } from "next/navigation";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const session = await auth();
  if (
    getApplicationPageAccess("/login", Boolean(session?.user?.id)) ===
    "redirect-to-home"
  ) {
    redirect(AUTHENTICATED_HOME_PATH);
  }

  const { error } = await searchParams;
  return <AuthGate authError={error} />;
}
