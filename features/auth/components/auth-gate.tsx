import { signIn } from "@/auth";
import { BrandMark } from "@/features/ui/brand-mark";

export function AuthGate({ authError }: { authError?: string }) {
  return (
    <main className="min-h-dvh bg-[var(--background)] p-4 text-[var(--foreground)] sm:p-6 lg:p-8">
      <section className="mx-auto grid min-h-[calc(100dvh-2rem)] max-w-7xl overflow-hidden rounded-[1.5rem] border bg-[var(--surface)] shadow-[var(--shadow)] lg:grid-cols-[1.15fr_.85fr]">
        <div className="relative flex min-h-96 flex-col justify-between overflow-hidden bg-[var(--surface-muted)] p-7 sm:p-10 lg:p-14">
          <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[var(--primary-soft)] blur-3xl" />
          <BrandMark />
          <div className="relative mt-16 max-w-xl lg:mt-0">
            <p className="text-title-accent text-xs font-semibold uppercase tracking-[.18em]">
              Planificación personal
            </p>
            <h1 className="mt-5 font-[family-name:var(--font-space-grotesk)] text-4xl font-semibold tracking-tight sm:text-6xl">
              Tus decisiones, con contexto.
            </h1>
            <p className="mt-5 max-w-lg text-base leading-7 text-[var(--muted)]">
              Organizá ingresos, gastos, deudas y compras sin perder de vista lo
              que importa este mes.
            </p>
          </div>
          <ul className="relative mt-10 grid gap-3 text-sm text-[var(--muted)] sm:grid-cols-3">
            <li className="rounded-xl border bg-[var(--surface)] p-3">
              Datos separados por usuario
            </li>
            <li className="rounded-xl border bg-[var(--surface)] p-3">
              Acceso con Google
            </li>
            <li className="rounded-xl border bg-[var(--surface)] p-3">
              Acciones protegidas
            </li>
          </ul>
        </div>
        <div className="flex items-center p-7 sm:p-10 lg:p-14">
          <div className="w-full">
            <p className="text-title-accent text-xs font-semibold uppercase tracking-[.18em]">
              Acceso seguro
            </p>
            <h2 className="mt-4 font-[family-name:var(--font-space-grotesk)] text-3xl font-semibold tracking-tight">
              Entrá a tu planificación
            </h2>
            <p className="mt-3 max-w-md text-sm leading-6 text-[var(--muted)]">
              Tu información financiera se carga únicamente después de
              autenticarte y permanece asociada a tu cuenta.
            </p>
            {authError ? (
              <p
                role="alert"
                className="mt-4 rounded-xl border border-[var(--danger)] bg-[var(--danger-soft)] p-3 text-sm text-[var(--danger)]"
              >
                No pudimos completar el acceso con Google. Verificá la cuenta
                elegida e intentá nuevamente.
              </p>
            ) : null}
            <form
              action={async () => {
                "use server";
                await signIn("google");
              }}
              className="mt-8"
            >
              <button className="flex min-h-12 w-full items-center justify-center gap-3 rounded-xl bg-[var(--primary)] px-5 py-3 font-semibold text-[#07130d] transition hover:bg-[var(--primary-strong)]">
                <span className="grid h-6 w-6 place-items-center rounded-full bg-white font-bold text-[#4285f4]">
                  G
                </span>
                Continuar con Google
              </button>
            </form>
            <p className="mt-5 border-t pt-5 text-sm leading-6 text-[var(--muted)]">
              Usamos autenticación segura y controles de acceso en el servidor
              para proteger tus registros.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
