export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <span className="flex items-center gap-3">
      <svg
        aria-hidden="true"
        className="h-10 w-10 shrink-0"
        viewBox="0 0 40 40"
      >
        <path d="M4 30 17 8l7 12 5-8 7 18H4Z" fill="var(--primary)" />
        <path d="M17 8h8L20 17l-3-9Z" fill="var(--foreground)" opacity=".92" />
      </svg>
      {compact ? null : (
        <span className="font-[family-name:var(--font-space-grotesk)] text-lg font-semibold tracking-tight">
          Rumbo
        </span>
      )}
    </span>
  );
}
