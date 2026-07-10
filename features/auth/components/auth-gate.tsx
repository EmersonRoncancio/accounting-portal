import { signIn } from "@/auth";

export function AuthGate() {
  return (
    <main className="min-h-screen overflow-hidden bg-[var(--background)] px-6 py-10 text-[var(--foreground)]">
      <section className="relative mx-auto grid min-h-[calc(100vh-5rem)] w-full max-w-6xl items-center gap-8 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="absolute -right-28 -top-28 h-80 w-80 rounded-full bg-blue-500/20 blur-3xl" />
        <div className="absolute -bottom-24 left-10 h-72 w-72 rounded-full bg-indigo-500/20 blur-3xl" />

        <div className="relative rounded-[2.5rem] border border-[var(--border)] bg-[var(--surface)] p-8 shadow-[var(--shadow)] lg:p-10">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-blue-600 text-xl font-black text-white">
              F
            </div>
            <div>
              <p className="text-xl font-bold">Finanzas personales</p>
              <p className="text-sm text-[var(--muted)]">
                Planificación mensual privada
              </p>
            </div>
          </div>

          <p className="mt-12 text-sm font-semibold uppercase tracking-[0.3em] text-[var(--primary)]">
            Acceso seguro
          </p>
          <h1 className="mt-4 max-w-2xl text-4xl font-bold tracking-tight sm:text-6xl">
            Ordená tu plata sin perder calma.
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-8 text-[var(--muted)]">
            Presupuestos, deudas, compras futuras y orientación prudente de IA
            en un panel diseñado para decidir mejor antes de gastar.
          </p>

          <div className="mt-8 grid gap-3 sm:grid-cols-3">
            {[
              "Datos por usuario",
              "Google OAuth",
              "Sin compartir registros",
            ].map((label) => (
              <div
                key={label}
                className="rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] px-4 py-3 text-sm font-semibold text-[var(--foreground)]"
              >
                {label}
              </div>
            ))}
          </div>
        </div>

        <div className="relative rounded-[2.5rem] border border-[var(--border)] bg-[var(--surface)] p-7 shadow-[var(--shadow)]">
          <div className="rounded-[2rem] bg-[var(--surface-muted)] p-5">
            <p className="text-sm font-semibold text-[var(--muted)]">
              Balance proyectado
            </p>
            <p className="mt-2 text-4xl font-bold tracking-tight text-[var(--success)]">
              $428.000
            </p>
            <div className="mt-5 h-3 rounded-full bg-[var(--border)]">
              <div className="h-3 w-2/3 rounded-full bg-gradient-to-r from-indigo-500 to-blue-500" />
            </div>
          </div>

          <div className="mt-6">
            <h2 className="text-3xl font-bold tracking-tight">
              Entrá con Google
            </h2>
            <p className="mt-3 text-sm leading-6 text-[var(--muted)]">
              La app carga tu información solo después de autenticarte. Tus
              datos financieros quedan asociados a tu usuario y no se mezclan
              con otros.
            </p>
          </div>

          <form
            action={async () => {
              "use server";
              await signIn("google");
            }}
            className="mt-7"
          >
            <button className="flex w-full items-center justify-center gap-3 rounded-2xl bg-[var(--primary)] px-6 py-4 font-bold text-white shadow-lg shadow-blue-600/20 transition hover:bg-[var(--primary-strong)]">
              <span className="grid h-6 w-6 place-items-center rounded-full bg-white text-sm font-black text-slate-900">
                G
              </span>
              Continuar con Google
            </button>
          </form>

          <p className="mt-5 rounded-2xl border border-[var(--border)] bg-[var(--success-soft)] p-4 text-sm leading-6 text-[var(--muted)]">
            Usamos autenticación segura y filtros por usuario en el servidor
            para proteger presupuestos, deudas, compras y consultas de IA.
          </p>
        </div>
      </section>
    </main>
  );
}
