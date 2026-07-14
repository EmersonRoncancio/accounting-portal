import { revalidatePath } from "next/cache";

export const FINANCE_ROUTE_PATHS = {
  summary: "/resumen",
  planning: "/planificacion",
  debts: "/deudas",
  purchases: "/compras",
  history: "/historial",
} as const;

const pathsByMutation = {
  budget: [
    FINANCE_ROUTE_PATHS.summary,
    FINANCE_ROUTE_PATHS.planning,
    FINANCE_ROUTE_PATHS.history,
  ],
  debt: [
    FINANCE_ROUTE_PATHS.summary,
    FINANCE_ROUTE_PATHS.planning,
    FINANCE_ROUTE_PATHS.debts,
    FINANCE_ROUTE_PATHS.history,
  ],
  purchase: [FINANCE_ROUTE_PATHS.purchases],
  purchaseConversion: [
    FINANCE_ROUTE_PATHS.summary,
    FINANCE_ROUTE_PATHS.planning,
    FINANCE_ROUTE_PATHS.purchases,
    FINANCE_ROUTE_PATHS.history,
  ],
} as const;

export type FinanceMutation = keyof typeof pathsByMutation;

export function revalidateFinanceMutation(mutation: FinanceMutation) {
  pathsByMutation[mutation].forEach((path) => revalidatePath(path));
}
