"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";

type AdviceForm = { question: string; month?: string };

export function AiAdvisor({ defaultMonth }: { defaultMonth?: string }) {
  const { register, handleSubmit, formState } = useForm<AdviceForm>({
    defaultValues: {
      month: defaultMonth,
      question: "¿Cómo debería priorizar este mes?",
    },
  });
  const [answer, setAnswer] = useState<string>();

  async function onSubmit(values: AdviceForm) {
    setAnswer("Analizando el contexto de tu planificación...");
    const payload = values.month
      ? values
      : {
          question: values.question,
        };
    const response = await fetch("/api/ai-advice", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = (await response.json()) as { advice?: string; error?: string };
    setAnswer(
      data.advice ?? data.error ?? "No se recibió ninguna orientación.",
    );
  }

  return (
    <section
      id="ia"
      className="scroll-mt-5 rounded-[var(--radius-card)] border bg-[var(--surface)] p-5 shadow-[var(--shadow)] sm:p-6"
    >
      <p className="text-title-accent text-sm font-semibold uppercase tracking-[0.24em]">
        Asistente prudente
      </p>
      <h2 className="mt-3 font-[family-name:var(--font-space-grotesk)] text-2xl font-semibold tracking-tight">
        Orientación de planificación con IA
      </h2>
      <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
        Solo orientación general. No es asesoramiento financiero, fiscal, legal
        ni de inversión profesional.
      </p>
      <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-3">
        <label className="block text-sm font-medium text-[var(--muted)]">
          Mes
          <input
            {...register("month")}
            suppressHydrationWarning
            type="month"
            className="mt-1.5 min-h-11 w-full rounded-xl border bg-[var(--surface-muted)] px-3 text-[var(--foreground)] outline-none focus:border-[var(--primary)] focus:ring-2 focus:ring-[var(--primary-soft)]"
          />
        </label>
        <label className="block text-sm font-medium text-[var(--muted)]">
          Pregunta
          <textarea
            {...register("question", { required: true })}
            suppressHydrationWarning
            className="mt-1.5 min-h-28 w-full rounded-xl border bg-[var(--surface-muted)] px-3 py-2 text-[var(--foreground)] outline-none focus:border-[var(--primary)] focus:ring-2 focus:ring-[var(--primary-soft)]"
          />
        </label>
        <button
          disabled={formState.isSubmitting}
          className="min-h-11 rounded-xl bg-[var(--primary)] px-4 font-semibold text-[#07130d] hover:bg-[var(--primary-strong)] disabled:cursor-not-allowed disabled:opacity-60"
        >
          Consultar de forma segura
        </button>
      </form>
      {answer && (
        <div
          aria-live="polite"
          className="mt-5 whitespace-pre-wrap rounded-xl border bg-[var(--surface-muted)] p-4 text-sm leading-6"
        >
          {answer}
        </div>
      )}
    </section>
  );
}
