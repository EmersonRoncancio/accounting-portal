"use client";

import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  function retry() {
    reset();
    window.location.reload();
  }

  return (
    <main className="grid min-h-dvh place-items-center bg-[var(--background)] p-6 text-[var(--foreground)]">
      <section className="max-w-lg rounded-[var(--radius-card)] border bg-[var(--surface)] p-6 shadow-[var(--shadow)]">
        <h1 className="font-[family-name:var(--font-space-grotesk)] text-2xl font-semibold">
          No pudimos cargar tu planificación
        </h1>
        <p className="mt-3 text-sm leading-6 text-[var(--muted)]">
          Comprobá tu conexión y volvé a intentarlo. Tus registros no fueron
          modificados.
        </p>
        <button
          onClick={retry}
          className="mt-5 min-h-11 rounded-xl bg-[var(--primary)] px-4 font-semibold text-[#07130d]"
        >
          Reintentar carga
        </button>
      </section>
    </main>
  );
}
