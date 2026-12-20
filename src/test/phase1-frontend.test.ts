import { describe, expect, it } from "vitest";
import { initialData, type DemoData, type RecordRow } from "@/lib/erp/data";
import type { AgriculturalPurchase } from "@/lib/erp/purchases";
import { dashboardFinancials, periodRange } from "@/lib/erp/dashboard";
import { applyStockMovement, lowStockProducts } from "@/lib/erp/inventory";
import {
  paymentBelongsToSupplier,
  purchaseOutstanding,
  recordSupplierPayment,
  supplierPayments,
} from "@/lib/erp/payments";
import { duplicateBatch, mockPurchaseService } from "@/lib/erp/purchases";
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

function record(id: string, name: string, patch: Partial<RecordRow> = {}): RecordRow {
  return {
    id,
    name,
    category: "",
    email: "",
    contact: "+94 77 000 0000",
    amount: 0,
    quantity: 0,
    status: "Active",
    date: "2026-12-19",
    notes: "",
    price: 0,
    minimum: 50,
    warehouse: "Main Warehouse",
    batch: "",
    expiry: "",
    address: "",
    documentName: "",
    ...patch,
  };
}

const confirmedPurchase: AgriculturalPurchase = {
  id: "PP-2026-0001",
  kind: "pepper",
  supplierId: "SUP-001",
  supplierName: "Ruhunu Spice Suppliers",
  telephone: "+94 77 000 0000",
  location: "Deniyaya",
  dateTime: "2026-12-19T09:30",
  batch: "BTH-PP-2026-0001",
  purchaseType: "Raw Pepper with Stalks",
  grossWeight: 100,
  bags: 10,
  tarePerBag: 0.5,
  measuredMoisture: 0,
  stalkDeduction: 10,
  moistureDeduction: 0,
  impurityDeduction: 0,
  pricePerKg: 1450,
  paymentMethod: "Bank Transfer",
  advancePayment: 20000,
  paidAmount: 50000,
  notes: "",
  documentName: "",
  status: "Confirmed",
  createdBy: "Manju Kasthurisinghe",
};

function fixture(): DemoData {
  const data = initialData();
  return {
    ...data,
    purchases: [confirmedPurchase],
    records: {
      ...data.records,
      suppliers: [record("SUP-001", "Ruhunu Spice Suppliers", { amount: 185000 })],
      products: [
        record("GPRW-BP500", "Ceylon Black Pepper – 500g", {
          quantity: 32,
          minimum: 50,
          status: "Low Stock",
          unit: "units",
        }),
        record("GPRW-RR5", "Red Raw Rice – 5kg", {
          quantity: 24,
          minimum: 50,
          status: "Low Stock",
          unit: "units",
        }),
        record("GPRW-BP100", "Ceylon Black Pepper – 100g", { quantity: 840, minimum: 50 }),
      ],
      "raw-materials": [
        record("BATCH-PP-2026-0001", "Raw Pepper with Stalks", {
          quantity: 95,
          unit: "KG",
          batch: "BTH-PP-2026-0001",
        }),
      ],
      "supplier-payments": [
        record("PAY-PP-2026-0001", "Ruhunu Spice Suppliers · Bank Transfer", {
          amount: 70000,
          status: "Paid",
          supplierId: "SUP-001",
          purchaseId: "PP-2026-0001",
          paymentSource: "initial",
        }),
      ],
      "stock-movements": [
        record("MOV-PP-2026-0001", "Raw Pepper with Stalks", {
          quantity: 95,
          unit: "KG",
          category: "Purchase Receipt",
        }),
      ],
    },
    invoices: [
      {
        id: "INV-2026-042",
        customerId: "CUS-001",
        date: "2026-12-05",
        due: "2026-12-19",
        status: "Paid",
        lines: [{ productId: "GPRW-BP500", quantity: 25, price: 1200, discount: 0, tax: 0 }],
        paid: 30000,
        method: "Bank Transfer",
        notes: "",
      },
    ],
  };
}

describe("clean starting data", () => {
  it("starts without business records", () => {
    const data = initialData();
    expect(Object.values(data.records).every((rows) => rows.length === 0)).toBe(true);
    expect(data.purchases).toEqual([]);
    expect(data.invoices).toEqual([]);
    expect(data.activities).toEqual([]);
  });
});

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
    const data = fixture();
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
    const data = fixture();
    const confirmed = data.purchases.find((item) => item.id === "PP-2026-0001")!;
    const next = mockPurchaseService.saveDraft(data, { ...confirmed, notes: "changed" });
    expect(next).toBe(data);
    expect(next.purchases.find((item) => item.id === "PP-2026-0001")?.status).toBe("Confirmed");
  });

  it("rejects a duplicate batch number", () => {
    const data = fixture();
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
    const data = fixture();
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
    const data = fixture();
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
    const data = fixture();
    const supplier = data.records["suppliers"]!.find((item) => item.id === "SUP-001")!;
    const other = { ...supplier, id: "SUP-009", name: "Ruhunu Spice" };
    const payment = supplierPayments(data)[0]!;
    expect(paymentBelongsToSupplier(payment, supplier)).toBe(true);
    expect(paymentBelongsToSupplier(payment, other)).toBe(false);
  });

  it("records movements for batch inventory and rejects negative outgoing stock", () => {
    const data = fixture();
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
    const low = lowStockProducts(fixture());
    expect(low.map((item) => item.id)).toEqual(["GPRW-BP500", "GPRW-RR5"]);
  });

  it("keeps stored records and removes placeholder payment rows", () => {
    const data = fixture();
    const stored = {
      ...data,
      records: {
        ...data.records,
        "supplier-payments": [
          ...(data.records["supplier-payments"] ?? []),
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
    expect(migrated.records["customers"]).toEqual([]);
  });
});

describe("phase 1 dashboard records", () => {
  it("calculates revenue from invoices in the selected period", () => {
    const data = fixture();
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
