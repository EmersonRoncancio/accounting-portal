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

  return (
    <html lang="es">
      <body>
        <main
          style={{
            alignItems: "center",
            display: "grid",
            fontFamily: "system-ui, sans-serif",
            minHeight: "100dvh",
            padding: "1.5rem",
            placeItems: "center",
          }}
        >
          <section style={{ maxWidth: "32rem" }}>
            <h1>No pudimos cargar tu planificación</h1>
            <p>
              Comprobá tu conexión y volvé a intentarlo. Tus registros no fueron
              modificados.
            </p>
            <button onClick={reset} type="button">
              Reintentar carga
            </button>
          </section>
        </main>
      </body>
    </html>
  );
}
