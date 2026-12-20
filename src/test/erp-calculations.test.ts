import { describe, it, expect } from "vitest";
import { allocations, production, invoiceTotals, taxPreview } from "@/lib/erp/calculations";
import { initialData, permitted } from "@/lib/erp/data";
describe("Gamage demo business rules", () => {
  it("allocates LKR 100,000 as 60%, 25%, 10% and 5%", () => {
    expect(allocations(100000, [60, 25, 10, 5])).toEqual({
      amounts: [60000, 25000, 10000, 5000],
      totalPercent: 100,
      total: 100000,
      balance: 0,
      valid: true,
    });
  });
  it("rejects allocations above 100%", () => {
    expect(allocations(100000, [60, 30, 10, 5]).valid).toBe(false);
  });
  it("shows an unallocated balance when allocations are below 100%", () => {
    expect(allocations(100000, [60, 25]).balance).toBe(15000);
  });
  it("makes 190 500g packages from 100kg raw pepper with 5kg loss", () => {
    expect(production(100, 5, 500, 42500)).toEqual({
      output: 95,
      packages: 190,
      yield: 95,
      wastage: 5,
      unitCost: 223.68,
    });
  });
  it("updates invoice discounts, tax and partial outstanding using cents", () => {
    expect(invoiceTotals([{ quantity: 3, price: 19.99, discount: 10, tax: 5 }], 20)).toEqual({
      subtotal: 59.97,
      discount: 6,
      tax: 2.7,
      total: 56.67,
      outstanding: 36.67,
    });
  });
  it("supports tax-inclusive illustrative rates", () => {
    expect(taxPreview(10500, 5, true)).toEqual({ net: 10000, tax: 500, total: 10500 });
  });
  it("keeps exempt rice at zero tax", () => {
    expect(taxPreview(1450, 0, false).tax).toBe(0);
  });
  it("shows only HR, analytics overview permissions appropriate to demo role", () => {
    expect(permitted("HR Officer", "Human Resources")).toBe(true);
    expect(permitted("HR Officer", "Finance")).toBe(false);
    expect(permitted("Super Admin", "Administration")).toBe(true);
  });
  it("connects each initial invoice to existing customers and products", () => {
    const data = initialData();
    for (const inv of data.invoices) {
      expect(data.records["customers"]?.some((c) => c.id === inv.customerId)).toBe(true);
      for (const line of inv.lines)
        expect(data.records["products"]?.some((p) => p.id === line.productId)).toBe(true);
    }
  });
});
