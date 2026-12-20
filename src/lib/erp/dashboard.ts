import type { DemoData } from "./data";
import { invoiceTotals } from "./calculations";
import { calculatePurchase } from "./purchases";
import { colomboDate } from "./search";

export type PeriodRange = { start: string; end: string };

function shiftDays(date: string, days: number) {
  const value = new Date(`${date}T12:00:00Z`);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}

export function periodRange(
  period: string,
  custom: PeriodRange,
  today = colomboDate(),
): PeriodRange {
  const year = Number(today.slice(0, 4));
  const month = Number(today.slice(5, 7));
  if (period === "Today") return { start: today, end: today };
  if (period === "This Week") return { start: shiftDays(today, -6), end: today };
  if (period === "This Quarter") {
    const quarterStart = Math.floor((month - 1) / 3) * 3 + 1;
    return { start: `${year}-${String(quarterStart).padStart(2, "0")}-01`, end: today };
  }
  if (period === "This Year") return { start: `${year}-01-01`, end: today };
  if (period === "Custom Date Range") {
    if (!custom.start && !custom.end) return { start: "0000-01-01", end: "9999-12-31" };
    return { start: custom.start || "0000-01-01", end: custom.end || "9999-12-31" };
  }
  return { start: `${today.slice(0, 7)}-01`, end: today };
}

export function inRange(date: string, range: PeriodRange) {
  const day = date.slice(0, 10);
  return day >= range.start && day <= range.end;
}

const countedInvoice = (status: string) => !["Draft", "Cancelled", "Void"].includes(status);

export function dashboardFinancials(data: DemoData, range: PeriodRange) {
  const invoices = data.invoices.filter(
    (invoice) => countedInvoice(invoice.status) && inRange(invoice.date, range),
  );
  const revenue = invoices.reduce((sum, invoice) => sum + invoiceTotals(invoice.lines).total, 0);
  const expenseRows = (data.records["expenses"] ?? []).filter(
    (expense) => expense.status !== "Archived" && inRange(expense.date, range),
  );
  const purchases = data.purchases.filter(
    (purchase) => purchase.status === "Confirmed" && inRange(purchase.dateTime, range),
  );
  const purchaseValue = purchases.reduce(
    (sum, purchase) => sum + calculatePurchase(purchase).totalPurchaseAmount,
    0,
  );
  const hasRawMaterialExpense = expenseRows.some((expense) => expense.category === "Raw Materials");
  const replaceRawMaterialExpense = hasRawMaterialExpense && purchases.length > 0;
  const expenses =
    expenseRows
      .filter((expense) => !(replaceRawMaterialExpense && expense.category === "Raw Materials"))
      .reduce((sum, expense) => sum + expense.amount, 0) +
    (replaceRawMaterialExpense || !hasRawMaterialExpense ? purchaseValue : 0);

  return { revenue, expenses, profit: revenue - expenses, invoices };
}
