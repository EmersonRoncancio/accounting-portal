import { SignOutButton } from "@/features/auth/components/sign-out-button";
import { BrandMark } from "@/features/ui/brand-mark";
import { FinanceNav } from "./finance-nav";

export function FinanceShell({
  children,
  databaseReady = true,
}: {
  children: React.ReactNode;
  databaseReady?: boolean;
}) {
  return (
    <div className="min-h-dvh bg-[var(--background)] text-[var(--foreground)]">
      <a
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 flex min-h-11 items-center rounded bg-[var(--primary)] px-3 py-2 text-[#07130d]"
        href="#contenido"
      >
        Saltar al contenido
      </a>
      <div className="mx-auto flex max-w-[1600px] lg:min-h-dvh">
        <aside className="hidden w-59 shrink-0 border-r bg-[var(--surface)] p-5 lg:flex lg:flex-col">
          <BrandMark />
          <FinanceNav variant="desktop" />
          <div className="mt-auto">
            <SignOutButton />
          </div>
        </aside>
        <div className="min-w-0 flex-1">
          <header className="sticky top-0 z-10 overflow-x-hidden border-b bg-[color:var(--background)]/95 px-4 py-3 backdrop-blur sm:px-6 lg:hidden">
            <div className="flex items-center justify-between">
              <BrandMark compact />
              <SignOutButton />
            </div>
            <FinanceNav variant="mobile" />
          </header>
          <main
            id="contenido"
            tabIndex={-1}
            className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-10 lg:py-10"
          >
            {!databaseReady ? (
              <p
                role="status"
                className="mb-5 rounded-xl border border-[var(--risk)] bg-[var(--risk-soft)] p-4 text-sm text-[var(--risk)]"
              >
                La persistencia está configurada, pero inactiva localmente.
                Definí <code>DATABASE_URL</code> y ejecutá las migraciones.
              </p>
            ) : null}
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
