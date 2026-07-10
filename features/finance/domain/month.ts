const monthPattern = /^\d{4}-(0[1-9]|1[0-2])$/;

export function isValidBudgetMonth(month: string) {
  return monthPattern.test(month);
}

export function currentBudgetMonth() {
  return new Date().toISOString().slice(0, 7);
}

export function assertUniqueMonth(existingMonths: string[], month: string) {
  if (existingMonths.includes(month)) {
    throw new Error("A budget already exists for this month.");
  }
}
