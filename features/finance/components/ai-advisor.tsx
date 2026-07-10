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
    const response = await fetch("/api/ai-advice", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });
    const data = (await response.json()) as { advice?: string; error?: string };
    setAnswer(
      data.advice ?? data.error ?? "No se recibió ninguna orientación.",
    );
  }

  return (
    <section className="rounded-[2rem] border border-[var(--border)] bg-[var(--surface)] p-6 shadow-[var(--shadow)]">
      <p className="text-sm font-semibold uppercase tracking-[0.24em] text-[var(--primary)]">
        Asistente prudente
      </p>
      <h2 className="mt-3 text-2xl font-bold tracking-tight">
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
            type="month"
            className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2 text-[var(--foreground)] outline-none focus:border-[var(--primary)] focus:ring-4 focus:ring-[var(--primary-soft)]"
          />
        </label>
        <label className="block text-sm font-medium text-[var(--muted)]">
          Pregunta
          <textarea
            {...register("question", { required: true })}
            className="mt-1 min-h-28 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2 text-[var(--foreground)] outline-none focus:border-[var(--primary)] focus:ring-4 focus:ring-[var(--primary-soft)]"
          />
        </label>
        <button
          disabled={formState.isSubmitting}
          className="rounded-xl bg-[var(--primary)] px-4 py-2 font-semibold text-white shadow-lg shadow-blue-600/20 disabled:opacity-60"
        >
          Consultar de forma segura
        </button>
      </form>
      {answer && (
        <div className="mt-5 whitespace-pre-wrap rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] p-4 text-sm leading-6 text-[var(--foreground)]">
          {answer}
        </div>
      )}
    </section>
  );
}
