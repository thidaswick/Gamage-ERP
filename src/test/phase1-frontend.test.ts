import { describe, expect, it } from "vitest";
import { initialData } from "@/lib/erp/data";
import { dashboardFinancials, periodRange } from "@/lib/erp/dashboard";
import { applyStockMovement, lowStockProducts } from "@/lib/erp/inventory";
import {
  paymentBelongsToSupplier,
  purchaseOutstanding,
  recordSupplierPayment,
  supplierPayments,
} from "@/lib/erp/payments";
import {
  duplicateBatch,
  mockPurchaseService,
  type AgriculturalPurchase,
} from "@/lib/erp/purchases";
import { matchesSearch, nextSequentialId, phoneDigits } from "@/lib/erp/search";
import { migrateStoredData } from "@/lib/erp/store";

const draft: AgriculturalPurchase = {
  id: "PP-2026-0002",
  kind: "pepper",
  supplierId: "SUP-001",
  supplierName: "Ruhunu Spice Suppliers",
  telephone: "+94 77 000 0000",
  location: "Deniyaya",
  dateTime: "2026-12-20T10:00",
  batch: "BTH-PP-2026-0002",
  purchaseType: "Dry Pepper",
  grossWeight: 20,
  bags: 2,
  tarePerBag: 0.5,
  measuredMoisture: 12,
  stalkDeduction: 10,
  moistureDeduction: 0,
  impurityDeduction: 0,
  pricePerKg: 1000,
  paymentMethod: "Cash",
  advancePayment: 0,
  paidAmount: 0,
  notes: "",
  documentName: "",
  status: "Draft",
  createdBy: "Manju Kasthurisinghe",
};

describe("phase 1 search and references", () => {
  it("matches telephone numbers across local and international formatting", () => {
    expect(phoneDigits("+94 77 000 0000")).toBe("0770000000");
    expect(
      matchesSearch("0770000000", ["Ruhunu Spice Suppliers", "SUP-001"], "+94 77 000 0000"),
    ).toBe(true);
    expect(matchesSearch("770000000", ["Ruhunu Spice Suppliers"], "+94 77 000 0000")).toBe(true);
    expect(matchesSearch("SUP-001", ["Ruhunu Spice Suppliers", "SUP-001"], "+94 77 000 0000")).toBe(
      true,
    );
  });

  it("generates the next sequential customer reference", () => {
    expect(nextSequentialId("CUS", ["CUS-001", "CUS-006", "CUS-003"])).toBe("CUS-007");
  });

  it("generates purchase references after the highest existing sequence", () => {
    const data = initialData();
    expect(mockPurchaseService.nextReference("pepper", data.purchases)).toBe("PP-2026-0002");
    expect(
      mockPurchaseService.nextReference("pepper", [
        ...data.purchases,
        { ...draft, id: "PP-2026-0008" },
      ]),
    ).toBe("PP-2026-0009");
  });
});

describe("phase 1 purchases, payments and inventory", () => {
  it("does not return a confirmed purchase to draft", () => {
    const data = initialData();
    const confirmed = data.purchases.find((item) => item.id === "PP-2026-0001")!;
    const next = mockPurchaseService.saveDraft(data, { ...confirmed, notes: "changed" });
    expect(next).toBe(data);
    expect(next.purchases.find((item) => item.id === "PP-2026-0001")?.status).toBe("Confirmed");
  });

  it("rejects a duplicate batch number", () => {
    const data = initialData();
    expect(duplicateBatch({ ...draft, batch: "BTH-PP-2026-0001" }, data.purchases)).toBe(true);
    expect(() =>
      mockPurchaseService.confirm(data, { ...draft, batch: "bth-pp-2026-0001" }),
    ).toThrow("This batch or lot number is already used by another purchase.");
  });

  it("keeps stalk deduction on physical weight and measured moisture separate", () => {
    const result = mockPurchaseService.calculate({
      ...draft,
      purchaseType: "Raw Pepper with Stalks",
      grossWeight: 100,
      bags: 10,
      tarePerBag: 0.5,
      measuredMoisture: 18,
      stalkDeduction: 12,
    });
    expect(result.physicalWeight).toBe(95);
    expect(result.stalkDeductionWeight).toBe(11.4);
    expect(result.moistureDeductionWeight).toBe(0);
    expect(result.payableWeight).toBe(83.6);
  });

  it("allocates a later supplier payment to a confirmed purchase", () => {
    const data = initialData();
    const purchase = data.purchases[0]!;
    const before = purchaseOutstanding(data, purchase);
    expect(before).toBe(53975);
    const next = recordSupplierPayment(data, {
      supplierId: "SUP-001",
      amount: 10000,
      method: "Cash",
      purchaseId: purchase.id,
      reference: "PAY-LATER-1",
    });
    expect(purchaseOutstanding(next, purchase)).toBe(43975);
    expect(next.records["suppliers"]?.find((item) => item.id === "SUP-001")?.amount).toBe(175000);
    expect(supplierPayments(next).some((row) => row.id === "PAY-LATER-1")).toBe(true);
  });

  it("leaves balances unchanged for a pending cheque and rejects overpayment", () => {
    const data = initialData();
    const purchase = data.purchases[0]!;
    const pending = recordSupplierPayment(data, {
      supplierId: "SUP-001",
      amount: 5000,
      method: "Cheque",
      purchaseId: purchase.id,
    });
    expect(purchaseOutstanding(pending, purchase)).toBe(purchaseOutstanding(data, purchase));
    expect(pending.records["suppliers"]?.find((item) => item.id === "SUP-001")?.amount).toBe(
      185000,
    );
    expect(() =>
      recordSupplierPayment(data, {
        supplierId: "SUP-001",
        amount: 60000,
        method: "Cash",
        purchaseId: purchase.id,
      }),
    ).toThrow("Payment cannot exceed the outstanding amount of the selected purchase.");
  });

  it("links payment history by supplier id", () => {
    const data = initialData();
    const supplier = data.records["suppliers"]!.find((item) => item.id === "SUP-001")!;
    const other = { ...supplier, id: "SUP-009", name: "Ruhunu Spice" };
    const payment = supplierPayments(data)[0]!;
    expect(paymentBelongsToSupplier(payment, supplier)).toBe(true);
    expect(paymentBelongsToSupplier(payment, other)).toBe(false);
  });

  it("records movements for batch inventory and rejects negative outgoing stock", () => {
    const data = initialData();
    const next = applyStockMovement(data, {
      collection: "raw-materials",
      itemId: "BATCH-PP-2026-0001",
      type: "Stock Out",
      quantity: 5,
      warehouse: "Main Warehouse",
      notes: "Issued",
    });
    expect(
      next.records["raw-materials"]?.find((item) => item.id === "BATCH-PP-2026-0001")?.quantity,
    ).toBe(90);
    expect(next.records["stock-movements"]?.[0]?.unit).toBe("KG");
    expect(() =>
      applyStockMovement(data, {
        collection: "raw-materials",
        itemId: "BATCH-PP-2026-0001",
        type: "Stock Out",
        quantity: 1000,
        warehouse: "Main Warehouse",
        notes: "",
      }),
    ).toThrow("Insufficient stock");
  });

  it("uses the same low-stock products for dashboard alerts", () => {
    const low = lowStockProducts(initialData());
    expect(low.map((item) => item.id)).toEqual(["GPRW-BP500", "GPRW-RR5"]);
  });

  it("adds the seeded purchase receipt to stored movement history", () => {
    const data = initialData();
    const stored = {
      ...data,
      records: {
        ...data.records,
        "stock-movements": (data.records["stock-movements"] ?? []).filter(
          (item) => item.id !== "MOV-PP-2026-0001",
        ),
        "supplier-payments": [
          {
            ...data.records["suppliers"]![0]!,
            id: "SUP-001",
            name: "Supplier Payments · December 2026",
          },
        ],
      },
    };
    const migrated = migrateStoredData(stored);
    expect(
      migrated.records["stock-movements"]?.some((item) => item.id === "MOV-PP-2026-0001"),
    ).toBe(true);
    expect(supplierPayments(migrated).some((item) => item.id === "PAY-PP-2026-0001")).toBe(true);
    expect(
      supplierPayments(migrated).some((item) => item.name.startsWith("Supplier Payments ·")),
    ).toBe(false);
  });
});

describe("phase 1 dashboard records", () => {
  it("calculates revenue from invoices in the selected period", () => {
    const data = initialData();
    const december = dashboardFinancials(
      data,
      periodRange("This Month", { start: "", end: "" }, "2026-12-20"),
    );
    const invoiceTotal = data.invoices.reduce(
      (sum, invoice) =>
        sum + invoice.lines.reduce((lineSum, line) => lineSum + line.quantity * line.price, 0),
      0,
    );
    expect(december.revenue).toBe(invoiceTotal);
    const today = dashboardFinancials(
      data,
      periodRange("Today", { start: "", end: "" }, "2026-12-20"),
    );
    expect(today.revenue).toBe(0);
  });
});
