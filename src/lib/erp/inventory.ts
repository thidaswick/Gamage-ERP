import type { DemoData, RecordRow } from "./data";
import { colomboDate } from "./search";

export const stockCollections = ["products", "raw-materials", "packaging"] as const;
export type StockCollection = (typeof stockCollections)[number];

export function stockUnit(collection: string, row: Pick<RecordRow, "unit">) {
  if (row.unit) return row.unit;
  if (collection === "raw-materials") return "KG";
  if (collection === "packaging") return "packages";
  return "units";
}

export function movementUnit(row: RecordRow, data: DemoData) {
  if (row.unit) return row.unit;
  if (row.sourceModule) return stockUnit(row.sourceModule, row);
  if (
    row.id.startsWith("MOV-PP-") ||
    row.id.startsWith("MOV-PDY-") ||
    row.category === "Purchase Receipt"
  )
    return "KG";
  const product = (data.records["products"] ?? []).find((item) => item.name === row.name);
  return product ? stockUnit("products", product) : "units";
}

export function lowStockProducts(data: DemoData) {
  return (data.records["products"] ?? []).filter(
    (item) => item.status !== "Archived" && item.quantity < item.minimum,
  );
}

export type StockMovementInput = {
  collection: StockCollection;
  itemId: string;
  type: string;
  quantity: number;
  warehouse: string;
  notes: string;
};

export function applyStockMovement(data: DemoData, input: StockMovementInput): DemoData {
  const item = (data.records[input.collection] ?? []).find((row) => row.id === input.itemId);
  if (!item) throw new Error("Select a stock item.");
  if (!Number.isFinite(input.quantity) || input.quantity < 0)
    throw new Error("Quantity cannot be negative.");
  if (input.type !== "Stock Adjustment" && input.quantity <= 0)
    throw new Error("Enter a quantity greater than zero.");

  const outgoing = input.type === "Stock Out" || input.type === "Damaged Stock";
  if (outgoing && input.quantity > item.quantity) throw new Error("Insufficient stock");

  const next = outgoing
    ? item.quantity - input.quantity
    : input.type === "Stock Adjustment"
      ? input.quantity
      : input.type === "Stock Transfer"
        ? item.quantity
        : item.quantity + input.quantity;

  const unit = stockUnit(input.collection, item);
  const movements = data.records["stock-movements"] ?? [];
  const movement: RecordRow = {
    ...item,
    id: `MOV-${Date.now()}-${movements.length + 1}-${Math.random().toString(36).slice(2, 6)}`,
    category: input.type,
    quantity: input.type === "Stock Adjustment" ? Math.abs(next - item.quantity) : input.quantity,
    status: "Completed",
    amount: input.quantity * item.price,
    date: colomboDate(),
    notes:
      input.type === "Stock Adjustment"
        ? `Adjusted from ${item.quantity} to ${next} ${unit}. ${input.notes}`.trim()
        : input.notes,
    warehouse: input.warehouse || item.warehouse,
    batch: item.batch,
    unit,
    sourceModule: input.collection,
    ...(input.collection === "raw-materials" ? { purchaseId: item.id.replace(/^BATCH-/, "") } : {}),
  };

  return {
    ...data,
    records: {
      ...data.records,
      [input.collection]: (data.records[input.collection] ?? []).map((row) =>
        row.id === item.id
          ? {
              ...row,
              quantity: Math.round(next * 1000) / 1000,
              status:
                input.collection === "products"
                  ? next < row.minimum
                    ? "Low Stock"
                    : "In Stock"
                  : row.status,
              warehouse: input.type === "Stock Transfer" ? movement.warehouse : row.warehouse,
            }
          : row,
      ),
      "stock-movements": [movement, ...movements],
    },
  };
}

export function adjustmentMovement(
  item: RecordRow,
  collection: string,
  previous: number,
  next: number,
  sequence: number,
): RecordRow {
  const unit = stockUnit(collection, item);
  return {
    ...item,
    id: `MOV-ADJ-${Date.now()}-${sequence}-${Math.random().toString(36).slice(2, 6)}`,
    category: "Stock Adjustment",
    quantity: Math.round(Math.abs(next - previous) * 1000) / 1000,
    status: "Completed",
    date: colomboDate(),
    notes: `Quantity edited from ${previous} to ${next} ${unit}.`,
    unit,
    sourceModule: collection,
  };
}
