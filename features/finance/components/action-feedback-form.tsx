"use client";

import { useState } from "react";

import type { ActionResult } from "../validation/schemas";

const initialResult: ActionResult = { ok: true, message: "" };

export function ActionFeedbackForm({
  action,
  children,
  className,
}: {
  action: (formData: FormData) => Promise<ActionResult>;
  children: React.ReactNode;
  className?: string;
}) {
  const [result, setResult] = useState(initialResult);

  async function submit(formData: FormData) {
    setResult(initialResult);
    const nextResult = await action(formData);
    setResult(nextResult);
  }

  return (
    <form action={submit} className={className}>
      {children}
      {result.message ? (
        <p
          role={result.ok ? "status" : "alert"}
          className={`mt-3 text-sm ${result.ok ? "text-[var(--success)]" : "text-[var(--danger)]"}`}
        >
          {result.message}
        </p>
      ) : null}
    </form>
  );
}
