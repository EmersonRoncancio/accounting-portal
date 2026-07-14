type IconName =
  "overview" | "plan" | "debt" | "purchase" | "sparkle" | "history" | "logout";

const paths: Record<IconName, React.ReactNode> = {
  overview: (
    <>
      <path d="M4 4h6v6H4zM14 4h6v10h-6zM4 14h6v6H4zM14 18h6v2h-6z" />
    </>
  ),
  plan: (
    <>
      <path d="M5 4h14v16H5z" />
      <path d="M8 8h8M8 12h8M8 16h5" />
    </>
  ),
  debt: (
    <>
      <circle cx="12" cy="12" r="8" />
      <path d="M9 12h6M12 9v6" />
    </>
  ),
  purchase: (
    <>
      <path d="M4 5h2l2 10h9l2-7H8M10 19a1 1 0 1 0 0 .01M17 19a1 1 0 1 0 0 .01" />
    </>
  ),
  sparkle: (
    <>
      <path d="m12 3 1.6 5.4L19 10l-5.4 1.6L12 17l-1.6-5.4L5 10l5.4-1.6L12 3ZM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16Z" />
    </>
  ),
  history: (
    <>
      <path d="M4 12a8 8 0 1 0 2-5.3" />
      <path d="M4 4v4h4M12 7v5l3 2" />
    </>
  ),
  logout: (
    <>
      <path d="M10 4H5v16h5M13 8l4 4-4 4M8 12h9" />
    </>
  ),
};

export function Icon({ name, label }: { name: IconName; label?: string }) {
  return (
    <svg
      aria-hidden={label ? undefined : true}
      aria-label={label}
      className="h-5 w-5"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.8"
    >
      {paths[name]}
    </svg>
  );
}
