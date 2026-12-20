import { describe, expect, it } from "vitest";
import { initialData, permitted, type DemoData } from "@/lib/erp/data";
import {
  calculatePurchase,
  mockPurchaseService,
  type AgriculturalPurchase,
} from "@/lib/erp/purchases";

function purchase(patch: Partial<AgriculturalPurchase> = {}): AgriculturalPurchase {
  return {
    id: "PP-2026-9999",
    kind: "pepper",
    supplierId: "SUP-001",
    supplierName: "Ruhunu Spice Suppliers",
    telephone: "+94 77 000 0000",
    location: "Deniyaya",
    dateTime: "2026-12-20T09:00",
    batch: "BTH-TEST-9999",
    purchaseType: "Raw Pepper with Stalks",
    grossWeight: 100,
    bags: 10,
    tarePerBag: 0.5,
    measuredMoisture: 0,
    stalkDeduction: 10,
    moistureDeduction: 0,
    impurityDeduction: 0,
    pricePerKg: 1000,
    paymentMethod: "Cash",
    advancePayment: 5000,
    paidAmount: 1000,
    notes: "",
    documentName: "",
    status: "Draft",
    createdBy: "Field Officer",
    ...patch,
  };
}

function withSupplier(): DemoData {
  const data = initialData();
  const supplier = {
    id: "SUP-001",
    name: "Ruhunu Spice Suppliers",
    category: "Spices",
    email: "",
    contact: "+94 77 000 0000",
    amount: 0,
    quantity: 0,
    status: "Active",
    date: "2026-12-20",
    notes: "",
    price: 0,
    minimum: 0,
    warehouse: "",
    batch: "",
    expiry: "",
    address: "",
    documentName: "",
  };
  return { ...data, records: { ...data.records, suppliers: [supplier] } };
}

describe("agricultural purchase calculations", () => {
  it("calculates raw pepper tare, 10% stalks, payable weight and outstanding", () => {
    expect(calculatePurchase(purchase())).toEqual({
      totalTareWeight: 5,
      physicalWeight: 95,
      stalkDeductionWeight: 9.5,
      moistureDeductionWeight: 0,
      impurityDeductionWeight: 0,
      payableWeight: 85.5,
      totalPurchaseAmount: 85500,
      totalPaid: 6000,
      outstanding: 79500,
      errors: [],
    });
  });

  it("keeps measured moisture separate from approved deduction for threshed pepper", () => {
    const result = calculatePurchase(
      purchase({
        purchaseType: "Threshed Raw Pepper",
        grossWeight: 50,
        bags: 5,
        tarePerBag: 0.2,
        measuredMoisture: 18,
        moistureDeduction: 3,
        impurityDeduction: 1,
        advancePayment: 0,
        paidAmount: 0,
      }),
    );
    expect(result.physicalWeight).toBe(49);
    expect(result.moistureDeductionWeight).toBe(1.47);
    expect(result.impurityDeductionWeight).toBe(0.475);
    expect(result.payableWeight).toBe(47.055);
    expect(result.totalPurchaseAmount).toBe(47055);
  });

  it("rejects overpayment and tare greater than gross weight", () => {
    expect(calculatePurchase(purchase({ advancePayment: 90000 })).errors).toContain(
      "Advance and paid amounts cannot exceed the purchase total.",
    );
    expect(calculatePurchase(purchase({ tarePerBag: 20 })).errors).toContain(
      "Total tare weight cannot exceed gross weight.",
    );
  });

  it("saves drafts without changing stock, balances or movements", () => {
    const data = withSupplier();
    const draft = mockPurchaseService.saveDraft(data, purchase());
    expect(draft.records).toBe(data.records);
    expect(draft.purchases.find((item) => item.id === purchase().id)?.status).toBe("Draft");
  });

  it("posts one physical batch and one stock movement even when confirmation repeats", () => {
    const data = withSupplier();
    const rawCount = data.records["raw-materials"]?.length ?? 0;
    const movementCount = data.records["stock-movements"]?.length ?? 0;
    const supplierBalance =
      data.records["suppliers"]?.find((item) => item.id === "SUP-001")?.amount ?? 0;
    const once = mockPurchaseService.confirm(data, purchase({ status: "Confirmed" }));
    const twice = mockPurchaseService.confirm(once, purchase({ status: "Confirmed" }));
    expect(once.records["raw-materials"]).toHaveLength(rawCount + 1);
    expect(once.records["stock-movements"]).toHaveLength(movementCount + 1);
    expect(once.records["raw-materials"]?.[0]?.quantity).toBe(95);
    expect(once.records["raw-materials"]?.[0]?.notes).toContain("Payable weight 85.5 KG");
    expect(once.records["suppliers"]?.find((item) => item.id === "SUP-001")?.amount).toBe(
      supplierBalance + 79500,
    );
    expect(twice).toBe(once);
  });

  it("keeps confidential finance navigation away from field and warehouse roles", () => {
    expect(permitted("Field Officer", "Finance & Expenses")).toBe(false);
    expect(permitted("Warehouse Officer", "Reports & Analytics")).toBe(false);
    expect(permitted("Field Officer", "Mobile Field Operations")).toBe(true);
    expect(permitted("Administrator", "Settings & Administration")).toBe(true);
  });
});
