const monthPattern = /^\d{4}-(0[1-9]|1[0-2])$/;

export function isValidBudgetMonth(month: string) {
  return monthPattern.test(month);
}

export function currentBudgetMonth(now = new Date()) {
  return formatBudgetMonth(now);
}

export function assertUniqueMonth(existingMonths: string[], month: string) {
  if (existingMonths.includes(month)) {
    throw new Error("A budget already exists for this month.");
  }
}

export function formatBudgetMonth(date: Date) {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

export function addBudgetMonths(month: string, amount: number) {
  if (!isValidBudgetMonth(month)) return null;

  const [year, monthNumber] = month.split("-").map(Number);
  return formatBudgetMonth(
    new Date(Date.UTC(year, monthNumber - 1 + amount, 1)),
  );
}

export function getPlanningMonthNavigation(
  requestedMonth: string | string[] | undefined,
  now = new Date(),
) {
  const currentMonth = currentBudgetMonth(now);
  const maximumMonth = addBudgetMonths(currentMonth, 12)!;
  const isCanonicalRequest =
    typeof requestedMonth === "string" &&
    isValidBudgetMonth(requestedMonth) &&
    requestedMonth >= currentMonth &&
    requestedMonth <= maximumMonth;
  const selectedMonth = isCanonicalRequest ? requestedMonth : currentMonth;

  return {
    currentMonth,
    maximumMonth,
    selectedMonth,
    isCanonicalRequest,
    previousMonth:
      selectedMonth === currentMonth
        ? null
        : addBudgetMonths(selectedMonth, -1),
    nextMonth:
      selectedMonth === maximumMonth ? null : addBudgetMonths(selectedMonth, 1),
  };
}

export function formatBudgetMonthLabel(month: string) {
  return new Intl.DateTimeFormat("es-CO", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${month}-01T00:00:00Z`));
}
