"use client";

import { useEffect, useRef } from "react";

export function PlanningMonthFocus({
  selectedMonth,
}: {
  selectedMonth: string;
}) {
  const previousMonth = useRef(selectedMonth);

  useEffect(() => {
    if (previousMonth.current !== selectedMonth) {
      document.querySelector<HTMLElement>("main#contenido")?.focus();
    }
    previousMonth.current = selectedMonth;
  }, [selectedMonth]);

  return null;
}
