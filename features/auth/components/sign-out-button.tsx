import { signOut } from "@/auth";
import { Icon } from "@/features/ui/icons";

export function SignOutButton() {
  return (
    <form
      action={async () => {
        "use server";
        await signOut();
      }}
    >
      <button className="inline-flex min-h-11 items-center gap-2 rounded-xl border bg-[var(--surface)] px-3 text-sm font-semibold transition hover:bg-[var(--surface-muted)]">
        <Icon name="logout" /> Cerrar sesión
      </button>
    </form>
  );
}
