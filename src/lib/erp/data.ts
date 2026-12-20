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
function row(
  id: string,
  name: string,
  category: string,
  amount: number,
  status = "Active",
  quantity = 0,
): RecordRow {
  return {
    id,
    name,
    category,
    amount,
    status,
    quantity,
    email: `${name
      .toLowerCase()
      .replace(/[^a-z]/g, "")
      .slice(0, 18)}@example.com`,
    contact: "+94 77 000 0000",
    date: "2026-12-05",
    notes: "",
    price: amount,
    minimum: 50,
    warehouse: "Main Warehouse",
    batch: "BTH-2026-024",
    expiry: "2027-06-30",
    address: "Matara, Sri Lanka",
    documentName: "",
  };
}
export function initialData(): DemoData {
  const products = [
    row("GPRW-BP100", "Ceylon Black Pepper – 100g", "Spices", 280, "In Stock", 840),
    row("GPRW-BP250", "Ceylon Black Pepper – 250g", "Spices", 640, "In Stock", 460),
    row("GPRW-BP500", "Ceylon Black Pepper – 500g", "Spices", 1200, "Low Stock", 32),
    row("GPRW-BP1KG", "Ceylon Black Pepper – 1kg", "Spices", 2300, "In Stock", 125),
    row("GPRW-WR5", "White Raw Rice – 5kg", "Rice", 1450, "In Stock", 280),
    row("GPRW-RR5", "Red Raw Rice – 5kg", "Rice", 1550, "Low Stock", 24),
    row("GPRW-NR10", "Nadu Rice – 10kg", "Rice", 2750, "In Stock", 160),
    row("GPRW-SR5", "Samba Rice – 5kg", "Rice", 1680, "In Stock", 220),
    row("GPRW-KS5", "Keeri Samba Rice – 5kg", "Rice", 1950, "In Stock", 190),
  ];
  const customers = [
    row("CUS-001", "Lanka Super Mart", "Local", 125000),
    row("CUS-002", "Ceylon Food Traders", "Both", 84500),
    row("CUS-003", "Araliya Retail Stores", "Local", 48000),
    row("CUS-004", "Southern Spice Exports", "Export", 92500),
    row("CUS-005", "Green Valley Grocers", "Local", 35000),
    row("CUS-006", "Kandy Fresh Market", "Both", 0),
  ];
  const suppliers = [
    row("SUP-001", "Ruhunu Spice Suppliers", "Spices", 185000),
    row("SUP-002", "Mahaweli Rice Mills", "Rice", 142000),
    row("SUP-003", "Lanka Packaging Co.", "Packaging", 98000),
    row("SUP-004", "Central Agri Traders", "Raw Materials", 95000),
  ];
  const records: Record<string, RecordRow[]> = {
    products,
    customers,
    suppliers,
    employees: [
      row("EMP-001", "Nimal Perera", "Production", 65000),
      row("EMP-002", "Dilini Fernando", "Finance", 85000),
      row("EMP-003", "Kasun Silva", "Sales", 72000),
      row("EMP-004", "Tharushi Jayasinghe", "Human Resources", 78000),
      row("EMP-005", "Amal Wijesinghe", "Inventory", 62000),
    ],
    "work-orders": [
      row("WO-2026-048", "Black Pepper – 500g Packaging", "Spices", 42500, "In Progress", 190),
      row("WO-2026-049", "White Rice – 5kg Processing", "Rice", 78000, "Planned", 240),
      row(
        "WO-2026-047",
        "Black Pepper – 100g Packaging",
        "Spices",
        24000,
        "Quality Inspection",
        500,
      ),
      row("WO-2026-046", "Samba Rice – 5kg Packaging", "Rice", 64000, "Completed", 320),
    ],
    "purchase-orders": [
      row("PO-2026-032", "Ruhunu Spice Suppliers", "Black pepper (kg)", 185000, "Ordered", 100),
      row("PO-2026-031", "Mahaweli Rice Mills", "Raw rice (kg)", 142000, "Received", 1000),
      row("PO-2026-030", "Lanka Packaging Co.", "500g packaging (units)", 98000, "Pending", 2000),
    ],
    "raw-materials": [
      { ...row("RAW-001", "Raw Black Pepper", "Spices", 1450, "In Stock", 450), unit: "KG" },
      { ...row("RAW-002", "Unprocessed White Rice", "Rice", 180, "In Stock", 2500), unit: "KG" },
      {
        ...row("BATCH-PP-2026-0001", "Raw Pepper with Stalks", "Pepper", 123975, "In Stock", 95),
        batch: "BTH-PP-2026-0001",
        date: "2026-12-19",
        unit: "KG",
        notes: "Payable weight 85.5 KG; physical receipt 95 KG. Source PP-2026-0001.",
      },
    ],
    packaging: [
      {
        ...row("PKG-001", "500g Pepper Pouches", "Pouches", 35, "In Stock", 4000),
        unit: "packages",
      },
      { ...row("PKG-002", "5kg Rice Bags", "Bags", 60, "In Stock", 2500), unit: "packages" },
    ],
    "supplier-payments": [
      {
        ...row(
          "PAY-PP-2026-0001",
          "Ruhunu Spice Suppliers · Bank Transfer",
          "Bank Transfer",
          70000,
          "Paid",
        ),
        date: "2026-12-19",
        notes: "Advance and purchase payment for PP-2026-0001.",
        supplierId: "SUP-001",
        purchaseId: "PP-2026-0001",
        paymentSource: "initial",
      },
    ],
    expenses: [
      row("EXP-001", "Raw material purchases", "Raw Materials", 820000, "Paid"),
      row("EXP-002", "December salaries", "Employee Salaries", 420000, "Paid"),
      row("EXP-003", "Packaging supplies", "Packaging", 180000, "Paid"),
      row("EXP-004", "Delivery expenses", "Transportation", 95000, "Paid"),
      row("EXP-005", "Electricity & utilities", "Electricity", 65000, "Paid"),
      row("EXP-006", "Machinery service", "Maintenance", 100000, "Paid"),
    ],
    "stock-movements": [
      row("MOV-001", "Ceylon Black Pepper – 500g", "Stock In", 228000, "Completed", 190),
      row("MOV-002", "White Raw Rice – 5kg", "Stock Out", 58000, "Completed", 40),
      {
        ...row(
          "MOV-PP-2026-0001",
          "Raw Pepper with Stalks",
          "Purchase Receipt",
          123975,
          "Completed",
          95,
        ),
        batch: "BTH-PP-2026-0001",
        date: "2026-12-19",
        unit: "KG",
        notes: "Single receipt movement for PP-2026-0001; batch BTH-PP-2026-0001.",
      },
    ],
    "quality-control": [
      row("QC-001", "Black Pepper / BTH-2026-024", "Grade A", 100, "Pass", 95),
      row("QC-002", "White Raw Rice / BTH-2026-025", "Grade A", 1000, "Pending", 1000),
    ],
    warehouses: [
      row("WH-001", "Main Warehouse", "Matara", 2200000),
      row("WH-002", "Distribution Warehouse", "Colombo", 1000000),
    ],
    leave: [
      row("LV-001", "Kasun Silva", "Annual Leave", 2, "Pending"),
      row("LV-002", "Nimal Perera", "Medical Leave", 1, "Approved"),
    ],
    "bank-accounts": [
      row("ACC-001", "Commercial Bank – Demo Account", "Bank", 1250000),
      row("ACC-002", "Petty Cash", "Cash", 85000),
    ],
    "bill-of-materials": [
      row("BOM-001", "Raw Black Pepper (kg)", "Raw Materials", 145000, "Active", 100),
      row("BOM-002", "500g Pepper Pouches", "Packaging", 6650, "Active", 190),
    ],
  };
  for (const key of Object.keys(modules))
    if (!records[key])
      records[key] = [
        row(
          `${key.toUpperCase().slice(0, 3)}-001`,
          `${modules[key]?.title ?? key} · December 2026`,
          modules[key]?.group ?? "",
          85000,
          "Pending",
        ),
        row(
          `${key.toUpperCase().slice(0, 3)}-002`,
          `${modules[key]?.title ?? key} · November 2026`,
          modules[key]?.group ?? "",
          72000,
          "Completed",
        ),
      ];
  return {
    records,
    company: "Gamage Spices",
    taxRate: 5,
    purchaseRules: {
      defaultStalkDeduction: 10,
      defaultMoistureDeduction: 0,
      paddyVarieties: ["Samba", "Rathu Kakulu", "Sudu Kakulu", "Kiri Samba"],
    },
    purchases: [
      {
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
        notes: "Client-approved UI demonstration record.",
        documentName: "",
        status: "Confirmed",
        createdBy: "Manju Kasthurisinghe",
      },
    ],
    allocation: { amount: 100000, percentages: [60, 25, 10, 5] },
    activities: [
      "New invoice INV-2026-042 created",
      "Work order WO-2026-048 moved to In Progress",
      "190 black pepper packets added to stock",
    ],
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
      {
        id: "INV-2026-041",
        customerId: "CUS-002",
        date: "2026-12-04",
        due: "2026-12-18",
        status: "Unpaid",
        lines: [{ productId: "GPRW-WR5", quantity: 50, price: 1450, discount: 0, tax: 0 }],
        paid: 0,
        method: "Credit",
        notes: "",
      },
      {
        id: "INV-2026-040",
        customerId: "CUS-003",
        date: "2026-12-03",
        due: "2026-12-03",
        status: "Overdue",
        lines: [{ productId: "GPRW-BP250", quantity: 75, price: 640, discount: 0, tax: 0 }],
        paid: 0,
        method: "Credit",
        notes: "",
      },
      {
        id: "INV-2026-039",
        customerId: "CUS-004",
        date: "2026-12-02",
        due: "2026-12-16",
        status: "Partially Paid",
        lines: [{ productId: "GPRW-BP1KG", quantity: 50, price: 2300, discount: 0, tax: 0 }],
        paid: 50000,
        method: "Cheque",
        notes: "",
      },
      {
        id: "INV-2026-038",
        customerId: "CUS-005",
        date: "2026-12-01",
        due: "2026-12-15",
        status: "Paid",
        lines: [{ productId: "GPRW-KS5", quantity: 30, price: 1950, discount: 0, tax: 0 }],
        paid: 58500,
        method: "Cash",
        notes: "",
      },
    ],
  };
}
export const monthly = [
  { month: "Jul", revenue: 1680000, expenses: 1120000, profit: 560000, budget: 1200000 },
  { month: "Aug", revenue: 1950000, expenses: 1450000, profit: 500000, budget: 1400000 },
  { month: "Sep", revenue: 1810000, expenses: 1220000, profit: 590000, budget: 1350000 },
  { month: "Oct", revenue: 2180000, expenses: 1520000, profit: 660000, budget: 1500000 },
  { month: "Nov", revenue: 2240000, expenses: 1490000, profit: 750000, budget: 1600000 },
  { month: "Dec", revenue: 2450000, expenses: 1680000, profit: 770000, budget: 1750000 },
];
