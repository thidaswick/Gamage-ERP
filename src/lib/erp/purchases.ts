import type { DemoData, RecordRow } from "./data";
import { colomboDateTime } from "./search";
import { isPlaceholderPayment } from "./payments";

export function purchaseYear(dateTime = colomboDateTime()) {
  return dateTime.slice(0, 4);
}

export function duplicateBatch(
  purchase: Pick<AgriculturalPurchase, "id" | "batch">,
  purchases: AgriculturalPurchase[],
) {
  const batch = purchase.batch.trim().toLowerCase();
  return purchases.some(
    (item) => item.id !== purchase.id && item.batch.trim().toLowerCase() === batch,
  );
}

export type PurchaseKind = "pepper" | "paddy";
export type PepperPurchaseType = "Raw Pepper with Stalks" | "Threshed Raw Pepper" | "Dry Pepper";
export type PurchaseStatus = "Draft" | "Confirmed";

export type AgriculturalPurchase = {
  id: string;
  kind: PurchaseKind;
  supplierId: string;
  supplierName: string;
  telephone: string;
  location: string;
  dateTime: string;
  batch: string;
  purchaseType: string;
  grossWeight: number;
  bags: number;
  tarePerBag: number;
  measuredMoisture: number;
  stalkDeduction: number;
  moistureDeduction: number;
  impurityDeduction: number;
  pricePerKg: number;
  paymentMethod: string;
  advancePayment: number;
  paidAmount: number;
  notes: string;
  documentName: string;
  status: PurchaseStatus;
  createdBy: string;
};

export type PurchaseRules = {
  defaultStalkDeduction: number;
  defaultMoistureDeduction: number;
  paddyVarieties: string[];
};

export type PurchaseCalculation = {
  totalTareWeight: number;
  physicalWeight: number;
  stalkDeductionWeight: number;
  moistureDeductionWeight: number;
  impurityDeductionWeight: number;
  payableWeight: number;
  totalPurchaseAmount: number;
  totalPaid: number;
  outstanding: number;
  errors: string[];
};

const grams = (kg: number) => Math.round(kg * 1000);
const kg = (value: number) => value / 1000;
const cents = (value: number) => Math.round(value * 100);
const deduction = (weight: number, percentage: number) => Math.round((weight * percentage) / 100);

export function calculatePurchase(
  purchase: Pick<
    AgriculturalPurchase,
    | "kind"
    | "purchaseType"
    | "grossWeight"
    | "bags"
    | "tarePerBag"
    | "measuredMoisture"
    | "stalkDeduction"
    | "moistureDeduction"
    | "impurityDeduction"
    | "pricePerKg"
    | "advancePayment"
    | "paidAmount"
  >,
): PurchaseCalculation {
  const errors: string[] = [];
  const weights = [purchase.grossWeight, purchase.tarePerBag];
  const percentages = [
    purchase.measuredMoisture,
    purchase.stalkDeduction,
    purchase.moistureDeduction,
    purchase.impurityDeduction,
  ];
  if (weights.some((value) => !Number.isFinite(value) || value < 0))
    errors.push("Weights cannot be negative.");
  if (!Number.isInteger(purchase.bags) || purchase.bags < 0)
    errors.push("Number of bags must be a whole, non-negative number.");
  if (percentages.some((value) => !Number.isFinite(value) || value < 0 || value > 100))
    errors.push("Percentages must be between 0 and 100.");
  if (!Number.isFinite(purchase.pricePerKg) || purchase.pricePerKg < 0)
    errors.push("Price per KG cannot be negative.");
  if (
    [purchase.advancePayment, purchase.paidAmount].some(
      (value) => !Number.isFinite(value) || value < 0,
    )
  )
    errors.push("Payments cannot be negative.");

  const grossGrams = grams(purchase.grossWeight);
  const tareGrams = Math.round(purchase.bags * grams(purchase.tarePerBag));
  const physicalGrams = grossGrams - tareGrams;
  if (physicalGrams < 0) errors.push("Total tare weight cannot exceed gross weight.");

  const usesStalks =
    purchase.kind === "pepper" && purchase.purchaseType === "Raw Pepper with Stalks";
  const stalkGrams = usesStalks
    ? deduction(Math.max(0, physicalGrams), purchase.stalkDeduction)
    : 0;
  const afterStalk = Math.max(0, physicalGrams) - stalkGrams;
  const moistureGrams = usesStalks ? 0 : deduction(afterStalk, purchase.moistureDeduction);
  const afterMoisture = afterStalk - moistureGrams;
  const impurityGrams = deduction(afterMoisture, purchase.impurityDeduction);
  const payableGrams = Math.max(0, afterMoisture - impurityGrams);
  const totalCents = Math.round((payableGrams * cents(purchase.pricePerKg)) / 1000);
  const paidCents = cents(purchase.advancePayment) + cents(purchase.paidAmount);
  if (paidCents > totalCents)
    errors.push("Advance and paid amounts cannot exceed the purchase total.");
  if (purchase.grossWeight <= 0) errors.push("Gross weight must be greater than zero.");
  if (purchase.pricePerKg <= 0) errors.push("Price per KG must be greater than zero.");

  return {
    totalTareWeight: kg(tareGrams),
    physicalWeight: kg(Math.max(0, physicalGrams)),
    stalkDeductionWeight: kg(stalkGrams),
    moistureDeductionWeight: kg(moistureGrams),
    impurityDeductionWeight: kg(impurityGrams),
    payableWeight: kg(payableGrams),
    totalPurchaseAmount: totalCents / 100,
    totalPaid: paidCents / 100,
    outstanding: Math.max(0, totalCents - paidCents) / 100,
    errors,
  };
}

function purchaseRecord(
  purchase: AgriculturalPurchase,
  calculation: PurchaseCalculation,
): RecordRow {
  return {
    id: `BATCH-${purchase.id}`,
    name: purchase.purchaseType,
    category: purchase.kind === "pepper" ? "Pepper" : "Paddy",
    email: "",
    contact: purchase.telephone,
    amount: calculation.totalPurchaseAmount,
    quantity: calculation.physicalWeight,
    status: "In Stock",
    date: purchase.dateTime.slice(0, 10),
    notes: `Payable weight ${calculation.payableWeight} KG; physical receipt ${calculation.physicalWeight} KG. Source ${purchase.id}.`,
    price: purchase.pricePerKg,
    minimum: 50,
    warehouse: "Main Warehouse",
    batch: purchase.batch,
    expiry: "2027-12-31",
    address: purchase.location,
    documentName: purchase.documentName,
    unit: "KG",
  };
}

export interface PurchaseService {
  calculate: typeof calculatePurchase;
  nextReference: (kind: PurchaseKind, purchases: AgriculturalPurchase[]) => string;
  saveDraft: (data: DemoData, purchase: AgriculturalPurchase) => DemoData;
  confirm: (data: DemoData, purchase: AgriculturalPurchase) => DemoData;
}

function upsertPurchase(data: DemoData, purchase: AgriculturalPurchase): AgriculturalPurchase[] {
  const exists = data.purchases.some((item) => item.id === purchase.id);
  return exists
    ? data.purchases.map((item) => (item.id === purchase.id ? purchase : item))
    : [purchase, ...data.purchases];
}

export const mockPurchaseService: PurchaseService = {
  calculate: calculatePurchase,
  nextReference: (kind, purchases) => {
    const prefix = kind === "pepper" ? "PP" : "PDY";
    const year = purchaseYear();
    const pattern = new RegExp(`^${prefix}-${year}-(\\d+)$`);
    const highest = purchases.reduce((max, item) => {
      const match = pattern.exec(item.id);
      return match ? Math.max(max, Number(match[1])) : max;
    }, 0);
    return `${prefix}-${year}-${String(highest + 1).padStart(4, "0")}`;
  },
  saveDraft: (data, purchase) => {
    const previous = data.purchases.find((item) => item.id === purchase.id);
    if (previous?.status === "Confirmed") return data;
    return {
      ...data,
      purchases: upsertPurchase(data, { ...purchase, status: "Draft" }),
    };
  },
  confirm: (data, purchase) => {
    const previous = data.purchases.find((item) => item.id === purchase.id);
    if (previous?.status === "Confirmed") return data;
    if (duplicateBatch(purchase, data.purchases))
      throw new Error("This batch or lot number is already used by another purchase.");
    if (!data.records["suppliers"]?.some((supplier) => supplier.id === purchase.supplierId))
      throw new Error("Select a registered supplier.");
    const confirmed = { ...purchase, status: "Confirmed" as const };
    const calculation = calculatePurchase(confirmed);
    if (calculation.errors.length) throw new Error(calculation.errors.join(" "));
    const stock = purchaseRecord(confirmed, calculation);
    const movement: RecordRow = {
      ...stock,
      id: `MOV-${purchase.id}`,
      category: "Purchase Receipt",
      status: "Completed",
      notes: `Single receipt movement for ${purchase.id}; batch ${purchase.batch}.`,
    };
    const payment: RecordRow = {
      ...stock,
      id: `PAY-${purchase.id}`,
      name: `${purchase.supplierName} · ${purchase.paymentMethod}`,
      category: purchase.paymentMethod,
      amount: calculation.totalPaid,
      quantity: 0,
      status: "Paid",
      notes: `Advance and purchase payment for ${purchase.id}.`,
      supplierId: purchase.supplierId,
      purchaseId: purchase.id,
      paymentSource: "initial",
      date: purchase.dateTime.slice(0, 10),
    };
    return {
      ...data,
      purchases: upsertPurchase(data, confirmed),
      records: {
        ...data.records,
        "raw-materials": [stock, ...(data.records["raw-materials"] ?? [])],
        "stock-movements": [movement, ...(data.records["stock-movements"] ?? [])],
        suppliers: (data.records["suppliers"] ?? []).map((supplier) =>
          supplier.id === purchase.supplierId
            ? { ...supplier, amount: supplier.amount + calculation.outstanding }
            : supplier,
        ),
        "supplier-payments":
          calculation.totalPaid > 0
            ? [
                payment,
                ...(data.records["supplier-payments"] ?? []).filter(
                  (row) => !isPlaceholderPayment(row),
                ),
              ]
            : (data.records["supplier-payments"] ?? []).filter((row) => !isPlaceholderPayment(row)),
      },
    };
  },
};
