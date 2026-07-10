export function Panel({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-[2rem] border border-[var(--border)] bg-[var(--surface)] p-6 shadow-[var(--shadow)]">
      <div className="mb-5">
        <h2 className="text-2xl font-bold tracking-tight text-[var(--foreground)]">
          {title}
        </h2>
        {description && (
          <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
            {description}
          </p>
        )}
      </div>
      {children}
    </section>
  );
}

export function Metric({
  label,
  value,
  tone = "primary",
}: {
  label: string;
  value: string;
  tone?: "primary" | "success" | "risk" | "neutral";
}) {
  const toneClass = {
    primary: "text-[var(--primary)]",
    success: "text-[var(--success)]",
    risk: "text-[var(--risk)]",
    neutral: "text-[var(--foreground)]",
  }[tone];

  return (
    <div className="rounded-[1.75rem] border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--shadow)]">
      <p className="text-sm font-medium text-[var(--muted)]">{label}</p>
      <p className={`mt-2 text-3xl font-bold tracking-tight ${toneClass}`}>
        {value}
      </p>
    </div>
  );
}

export function Input(
  props: React.InputHTMLAttributes<HTMLInputElement> & { label: string },
) {
  const { label, ...inputProps } = props;
  return (
    <label className="text-sm font-medium text-[var(--muted)]">
      {label}
      <input
        {...inputProps}
        className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2 text-[var(--foreground)] outline-none transition placeholder:text-[var(--muted)] focus:border-[var(--primary)] focus:ring-4 focus:ring-[var(--primary-soft)]"
      />
    </label>
  );
}

export function Select({
  label,
  name,
  options,
}: {
  label: string;
  name: string;
  options: Array<{ value: string; label: string }>;
}) {
  return (
    <label className="text-sm font-medium text-[var(--muted)]">
      {label}
      <select
        name={name}
        className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2 text-[var(--foreground)] outline-none transition focus:border-[var(--primary)] focus:ring-4 focus:ring-[var(--primary-soft)]"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function Submit({ children }: { children: React.ReactNode }) {
  return (
    <button className="self-end rounded-xl bg-[var(--primary)] px-4 py-2 font-semibold text-white shadow-lg shadow-blue-600/20 transition hover:bg-[var(--primary-strong)]">
      {children}
    </button>
  );
}

export function Empty({ label }: { label: string }) {
  return (
    <p className="rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-muted)] p-4 text-sm text-[var(--muted)]">
      {label}
    </p>
  );
}
