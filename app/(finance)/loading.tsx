export default function FinanceLoading() {
  return (
    <div
      aria-busy="true"
      aria-label="Cargando sección financiera"
      className="space-y-6"
    >
      <div className="h-8 w-56 animate-pulse rounded bg-[var(--surface-strong)]" />
      <div className="grid gap-4 sm:grid-cols-3">
        {[0, 1, 2].map((item) => (
          <div
            key={item}
            className="h-32 animate-pulse rounded-[var(--radius-card)] border bg-[var(--surface)]"
          />
        ))}
      </div>
      <div className="h-72 animate-pulse rounded-[var(--radius-card)] border bg-[var(--surface)]" />
    </div>
  );
}
