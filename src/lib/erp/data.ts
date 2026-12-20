import type { AgriculturalPurchase, PurchaseRules } from "./purchases";

export type RecordRow = {
  id: string;
  name: string;
  category: string;
  email: string;
  contact: string;
  amount: number;
  quantity: number;
  status: string;
  date: string;
  notes: string;
  price: number;
  minimum: number;
  warehouse: string;
  batch: string;
  expiry: string;
  address: string;
  documentName: string;
  paymentTerms?: string;
  creditLimit?: number;
  partyType?: string;
  unit?: string;
  supplierId?: string;
  purchaseId?: string;
  paymentSource?: "initial" | "later";
  sourceModule?: string;
};
export type InvoiceLine = {
  productId: string;
  quantity: number;
  price: number;
  discount: number;
  tax: number;
};
export type Invoice = {
  id: string;
  customerId: string;
  date: string;
  due: string;
  status: string;
  lines: InvoiceLine[];
  paid: number;
  method: string;
  notes: string;
};
export type DemoData = {
  records: Record<string, RecordRow[]>;
  invoices: Invoice[];
  activities: string[];
  company: string;
  allocation: { amount: number; percentages: number[] };
  taxRate: number;
  purchases: AgriculturalPurchase[];
  purchaseRules: PurchaseRules;
};
export const roles = [
  "Administrator",
  "Owner / Management",
  "Accountant",
  "Field Officer",
  "Warehouse Officer",
  "Production Officer",
  "Export Officer",
];
export const groups = [
  { name: "Overview", items: [["dashboard", "Executive Dashboard"]] },
  {
    name: "Customers & Suppliers",
    items: [
      ["customers", "Customers"],
      ["suppliers", "Suppliers"],
    ],
  },
  {
    name: "Sales & Invoicing",
    items: [
      ["invoices", "Invoices"],
      ["quotations", "Quotations"],
      ["sales-orders", "Sales Orders"],
      ["customer-payments", "Customer Payments"],
      ["sales-returns", "Sales Returns"],
    ],
  },
  {
    name: "Pepper Purchasing & Processing",
    items: [
      ["pepper-purchases", "Pepper Purchasing"],
      ["purchase-orders", "Purchase Orders"],
      ["goods-received", "Goods Received Notes"],
      ["supplier-bills", "Supplier Bills"],
      ["supplier-payments", "Supplier Payments"],
    ],
  },
  {
    name: "Paddy & Rice Management",
    items: [["paddy-purchases", "Paddy Purchasing"]],
  },
  {
    name: "Inventory Management",
    items: [
      ["inventory", "Stock Overview"],
      ["products", "Products"],
      ["raw-materials", "Batch Inventory"],
      ["categories", "Product Categories"],
      ["packaging", "Packaging Materials"],
      ["finished-products", "Finished Products"],
      ["stock-movements", "Stock Movements"],
      ["warehouses", "Warehouses"],
      ["stock-adjustments", "Stock Adjustments"],
      ["batch-tracking", "Batch & Expiry Tracking"],
    ],
  },
  {
    name: "Mobile Field Operations",
    items: [["field-operations", "Field Operations"]],
  },
  {
    name: "Finance & Expenses",
    items: [
      ["finance", "Financial Overview"],
      ["income", "Income"],
      ["expenses", "Expenses"],
      ["receivables", "Accounts Receivable"],
      ["payables", "Accounts Payable"],
      ["allocations", "Payment Allocations"],
      ["tax", "Tax Management"],
      ["ledger", "General Ledger"],
      ["bank-accounts", "Bank & Cash Accounts"],
      ["profit-loss", "Profit & Loss"],
      ["balance-sheet", "Balance Sheet"],
      ["cash-flow", "Cash Flow"],
    ],
  },
  {
    name: "Employees & Work Orders",
    items: [
      ["employees", "Employees"],
      ["work-orders", "Work Orders"],
      ["attendance", "Attendance"],
      ["leave", "Leave Management"],
      ["payroll", "Payroll"],
      ["production-planning", "Production Planning"],
      ["bill-of-materials", "Bill of Materials"],
      ["production-costing", "Production Costing"],
      ["wastage", "Wastage Tracking"],
      ["quality-control", "Quality Control"],
    ],
  },
  {
    name: "Reports & Analytics",
    items: [
      ["reports", "Business Reports"],
      ["sales-reports", "Sales Reports"],
      ["inventory-reports", "Inventory Reports"],
      ["production-reports", "Production Reports"],
      ["financial-reports", "Financial Reports"],
      ["budget", "Budget vs Actual"],
    ],
  },
  {
    name: "Phase 2 Preview",
    items: [
      ["pepper-processing", "Pepper Processing"],
      ["batch-blending", "Batch Blending"],
      ["paddy-processing", "Rice Production"],
      ["estate-management", "Estate Management"],
      ["export-management", "Export Management"],
      ["cash-float", "Cash Float Management"],
      ["payments-cheques", "Payments & Cheques"],
      ["packaging-loans", "Packaging & Loaned Bags"],
      ["gamage-ai", "AI Inventory Assistant"],
    ],
  },
  {
    name: "Settings & Administration",
    items: [
      ["users", "User Management"],
      ["permissions", "Roles & Permissions"],
      ["audit", "Audit Logs"],
      ["integrations", "Integrations"],
      ["settings", "Company Settings"],
      ["about", "About System"],
    ],
  },
];
export const modules = Object.fromEntries(
  groups.flatMap((g) =>
    g.items.map(([id, title]) => [id ?? "", { title: title ?? "", group: g.name }]),
  ),
);
export const previewModules = new Set([
  "pepper-processing",
  "batch-blending",
  "paddy-processing",
  "estate-management",
  "export-management",
  "cash-float",
  "payments-cheques",
  "packaging-loans",
  "gamage-ai",
]);

export function canSeeFinancials(role: string) {
  return ![
    "Field Officer",
    "Warehouse Officer",
    "Production Officer",
    "Production Manager",
    "Inventory Manager",
  ].includes(role);
}

export function permitted(role: string, group: string) {
  if (["Administrator", "Owner / Management", "Super Admin", "Business Owner"].includes(role))
    return true;
  const all = groups.map((item) => item.name);
  const operational = [
    "Overview",
    "Customers & Suppliers",
    "Pepper Purchasing & Processing",
    "Paddy & Rice Management",
    "Inventory Management",
    "Mobile Field Operations",
  ];
  const permissions: Record<string, string[]> = {
    Accountant: [
      "Overview",
      "Customers & Suppliers",
      "Sales & Invoicing",
      "Pepper Purchasing & Processing",
      "Paddy & Rice Management",
      "Finance & Expenses",
      "Reports & Analytics",
    ],
    "Field Officer": operational,
    "Warehouse Officer": operational,
    "Production Officer": [...operational, "Employees & Work Orders", "Reports & Analytics"],
    "Export Officer": [
      "Overview",
      "Customers & Suppliers",
      "Sales & Invoicing",
      "Inventory Management",
      "Reports & Analytics",
      "Phase 2 Preview",
    ],
    "Sales Officer": [
      "Overview",
      "Sales & Invoicing",
      "Customers & Suppliers",
      "Inventory Management",
    ],
    "Inventory Manager": operational,
    "Production Manager": [...operational, "Employees & Work Orders"],
    "HR Officer": ["Overview", "Employees & Work Orders", "Human Resources"],
  };
  if (role === "Accountant" && ["Finance", "Analytics", "Sales", "Purchasing"].includes(group))
    return true;
  if (role === "Super Admin" && group === "Administration") return true;
  return permissions[role]?.includes(group) ?? false;
}
export function initialData(): DemoData {
  const records: Record<string, RecordRow[]> = {};
  for (const key of Object.keys(modules)) records[key] = [];

  return {
    records,
    company: "Gamage Spices",
    taxRate: 5,
    purchaseRules: {
      defaultStalkDeduction: 10,
      defaultMoistureDeduction: 0,
      paddyVarieties: ["Samba", "Rathu Kakulu", "Sudu Kakulu", "Kiri Samba"],
    },
    purchases: [],
    allocation: { amount: 0, percentages: [60, 25, 10, 5] },
    activities: [],
    invoices: [],
  };
}
