import type { DemoData, RecordRow } from "./data";
import { calculatePurchase } from "./purchases";
import { colomboDate } from "./search";

const cents = (value: number) => Math.round(value * 100);

export function isPlaceholderPayment(row: RecordRow) {
  return row.name.startsWith("Supplier Payments ·") || row.name.startsWith("Customer Payments ·");
}

export function supplierPayments(data: DemoData) {
  return (data.records["supplier-payments"] ?? []).filter((row) => !isPlaceholderPayment(row));
}

export function allocatedLaterPayments(data: DemoData, purchaseId: string) {
  return (
    supplierPayments(data)
      .filter(
        (payment) =>
          payment.purchaseId === purchaseId &&
          payment.paymentSource === "later" &&
          payment.status === "Paid",
      )
      .reduce((sum, payment) => sum + cents(payment.amount), 0) / 100
  );
}

export function purchaseOutstanding(data: DemoData, purchase: DemoData["purchases"][number]) {
  const initial = calculatePurchase(purchase).outstanding;
  if (purchase.status !== "Confirmed") return initial;
  return Math.max(0, cents(initial) - cents(allocatedLaterPayments(data, purchase.id))) / 100;
}

export function paymentBelongsToSupplier(payment: RecordRow, supplier: RecordRow) {
  if (payment.supplierId) return payment.supplierId === supplier.id;
  return payment.name === supplier.name || payment.name.startsWith(`${supplier.name} ·`);
}

export type SupplierPaymentInput = {
  supplierId: string;
  amount: number;
  method: string;
  purchaseId?: string;
  reference?: string;
};

export function recordSupplierPayment(data: DemoData, input: SupplierPaymentInput): DemoData {
  const supplier = (data.records["suppliers"] ?? []).find((item) => item.id === input.supplierId);
  if (!supplier) throw new Error("Select a supplier.");
  if (!Number.isFinite(input.amount) || input.amount <= 0)
    throw new Error("Enter a payment amount greater than zero.");

  const purchase = input.purchaseId
    ? data.purchases.find(
        (item) =>
          item.id === input.purchaseId &&
          item.supplierId === supplier.id &&
          item.status === "Confirmed",
      )
    : undefined;
  if (input.purchaseId && !purchase)
    throw new Error("Select a confirmed purchase belonging to this supplier.");

  const limit = purchase ? purchaseOutstanding(data, purchase) : supplier.amount;
  if (cents(input.amount) > cents(limit))
    throw new Error(
      purchase
        ? "Payment cannot exceed the outstanding amount of the selected purchase."
        : "Payment cannot exceed the supplier's outstanding balance.",
    );

  const existing = data.records["supplier-payments"] ?? [];
  const reference = input.reference?.trim();
  if (reference && existing.some((payment) => payment.id === reference))
    throw new Error("This payment reference has already been recorded.");

  const id =
    reference ||
    `PAY-${Date.now()}-${existing.length + 1}-${Math.random().toString(36).slice(2, 6)}`;
  const pending = input.method === "Cheque";
  const payment: RecordRow = {
    ...supplier,
    id,
    name: `${supplier.name} · ${input.method}`,
    category: input.method,
    amount: input.amount,
    quantity: 0,
    status: pending ? "Pending" : "Paid",
    date: colomboDate(),
    notes: pending
      ? "Pending clearance; outstanding balance unchanged. Cheque clearance is a Phase 2 workflow."
      : purchase
        ? `Cleared payment allocated to ${purchase.id}.`
        : "Cleared payment against the supplier balance.",
    supplierId: supplier.id,
    paymentSource: "later",
    ...(purchase ? { purchaseId: purchase.id } : {}),
  };

  return {
    ...data,
    records: {
      ...data.records,
      suppliers: (data.records["suppliers"] ?? []).map((item) =>
        item.id === supplier.id && !pending
          ? { ...item, amount: Math.max(0, cents(item.amount) - cents(input.amount)) / 100 }
          : item,
      ),
      "supplier-payments": [payment, ...existing.filter((row) => !isPlaceholderPayment(row))],
    },
  };
}
