import Link from "next/link";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center bg-[var(--background)] p-6 text-[var(--foreground)]">
      <section className="max-w-lg rounded-[var(--radius-card)] border bg-[var(--surface)] p-6 shadow-[var(--shadow)]">
        <h1 className="font-[family-name:var(--font-space-grotesk)] text-2xl font-semibold">
          No encontramos esta página
        </h1>
        <p className="mt-3 text-sm leading-6 text-[var(--muted)]">
          Volvé al resumen para continuar con tu planificación.
        </p>
        <Link
          href="/resumen"
          className="mt-5 inline-flex min-h-11 items-center rounded-xl bg-[var(--primary)] px-4 font-semibold text-[#07130d]"
        >
          Ir al resumen
        </Link>
      </section>
    </main>
  );
}
