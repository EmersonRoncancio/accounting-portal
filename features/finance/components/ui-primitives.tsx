type Tone = "primary" | "success" | "risk" | "neutral" | "danger";

const toneClasses: Record<Tone, string> = {
  primary: "text-[var(--primary)] bg-[var(--primary-soft)]",
  success: "text-[var(--success)] bg-[var(--success-soft)]",
  risk: "text-[var(--risk)] bg-[var(--risk-soft)]",
  neutral: "text-[var(--foreground)] bg-[var(--surface-strong)]",
  danger: "text-[var(--danger)] bg-[var(--danger-soft)]",
};

export function Panel({
  title,
  description,
  children,
  id,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
  id?: string;
}) {
  return (
    <section
      id={id}
      className="scroll-mt-5 rounded-[var(--radius-card)] border bg-[var(--surface)] p-5 shadow-[var(--shadow)] sm:p-6"
    >
      <div className="mb-5">
        <h2 className="text-title-accent font-[family-name:var(--font-space-grotesk)] text-2xl font-semibold tracking-tight">
          {title}
        </h2>
        {description ? (
          <p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--muted)]">
            {description}
          </p>
        ) : null}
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
  tone?: Tone;
}) {
  return (
    <div className="rounded-[var(--radius-card)] border bg-[var(--surface)] p-4 shadow-[var(--shadow)]">
      <p className="text-xs font-semibold uppercase tracking-[.12em] text-[var(--muted)]">
        {label}
      </p>
      <p
        className={`mt-2 font-[family-name:var(--font-space-grotesk)] text-2xl font-semibold tracking-tight ${toneClasses[tone].split(" ")[0]}`}
      >
        {value}
      </p>
    </div>
  );
}

const fieldClass =
  "mt-1.5 min-h-11 w-full rounded-xl border bg-[var(--surface-muted)] px-3 text-[var(--foreground)] outline-none transition placeholder:text-[var(--muted)] focus:border-[var(--primary)] focus:ring-2 focus:ring-[var(--primary-soft)]";

export function Input(
  props: React.InputHTMLAttributes<HTMLInputElement> & { label: string },
) {
  const { label, ...inputProps } = props;
  return (
    <label className="block text-sm font-medium text-[var(--foreground)]">
      {label}
      <input {...inputProps} suppressHydrationWarning className={fieldClass} />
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
    <label className="block text-sm font-medium text-[var(--foreground)]">
      {label}
      <select name={name} suppressHydrationWarning className={fieldClass}>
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
    <button className="min-h-11 self-end rounded-xl bg-[var(--primary)] px-4 py-2 text-sm font-semibold text-[#07130d] transition hover:bg-[var(--primary-strong)] disabled:cursor-not-allowed disabled:opacity-60">
      {children}
    </button>
  );
}
export function Empty({ label }: { label: string }) {
  return (
    <p className="rounded-xl border border-dashed bg-[var(--surface-muted)] p-4 text-sm leading-6 text-[var(--muted)]">
      {label}
    </p>
  );
}
export function HiddenInput({ name, value }: { name: string; value: string }) {
  return (
    <input type="hidden" name={name} value={value} suppressHydrationWarning />
  );
}
export function Status({
  children,
  tone = "neutral",
}: {
  children: React.ReactNode;
  tone?: Tone;
}) {
  return (
    <span
      className={`inline-flex min-h-7 items-center rounded-full px-2.5 text-xs font-semibold ${toneClasses[tone]}`}
    >
      {children}
    </span>
  );
}
export function Progress({ value, label }: { value: number; label: string }) {
  const bounded = Math.max(0, Math.min(100, value));
  return (
    <div>
      <div className="mb-2 flex justify-between gap-3 text-xs text-[var(--muted)]">
        <span>{label}</span>
        <span>{bounded}%</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-[var(--surface-strong)]">
        <div
          className="h-full rounded-full bg-[var(--primary)] transition-[width] motion-reduce:transition-none"
          style={{ width: `${bounded}%` }}
        />
      </div>
    </div>
  );
}
