import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { initialData, type DemoData, type RecordRow, roles } from "./data";
import { isPlaceholderPayment } from "./payments";
import { si } from "./i18n";
import { toast } from "sonner";
const KEY = "gamage-erp-demo-v1";

function withUnit(rows: RecordRow[], unit: string) {
  return rows.map((row) => (row.unit ? row : { ...row, unit }));
}

export function migrateStoredData(stored: DemoData): DemoData {
  const fresh = initialData();
  const records = { ...fresh.records, ...stored.records };
  const purchases = Array.isArray(stored.purchases) ? stored.purchases : fresh.purchases;
  let payments = (records["supplier-payments"] ?? []).filter((row) => !isPlaceholderPayment(row));
  let movements = records["stock-movements"] ?? [];

  const seedPurchase = purchases.find(
    (item) => item.id === "PP-2026-0001" && item.status === "Confirmed",
  );
  const seedPayment = fresh.records["supplier-payments"]?.find(
    (row) => row.id === "PAY-PP-2026-0001",
  );
  if (
    seedPurchase &&
    seedPayment &&
    !payments.some((row) => row.id === seedPayment.id || row.purchaseId === seedPurchase.id)
  ) {
    payments = [seedPayment, ...payments];
  }
  const seedMovement = fresh.records["stock-movements"]?.find(
    (row) => row.id === "MOV-PP-2026-0001",
  );
  const seedBatch = (records["raw-materials"] ?? []).some((row) => row.id === "BATCH-PP-2026-0001");
  if (
    seedPurchase &&
    seedBatch &&
    seedMovement &&
    !movements.some((row) => row.id === seedMovement.id)
  ) {
    movements = [...movements, seedMovement];
  }

  return {
    ...fresh,
    ...stored,
    purchases,
    purchaseRules: stored.purchaseRules ?? fresh.purchaseRules,
    records: {
      ...records,
      products: withUnit(records["products"] ?? [], "units"),
      "raw-materials": withUnit(records["raw-materials"] ?? [], "KG"),
      packaging: withUnit(records["packaging"] ?? [], "packages"),
      "supplier-payments": payments,
      "stock-movements": movements,
    },
  };
}
type Store = {
  data: DemoData;
  ready: boolean;
  update: (fn: (data: DemoData) => DemoData, message?: string) => void;
  reset: () => void;
  language: string;
  setLanguage: (v: string) => void;
  dark: boolean;
  setDark: (v: boolean) => void;
  role: string;
  setRole: (v: string) => void;
  t: (text: string) => string;
};
const Context = createContext<Store | null>(null);
export function DemoProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<DemoData>(initialData),
    [ready, setReady] = useState(false),
    [language, setLanguage] = useState("en"),
    [dark, setDark] = useState(false),
    [role, setRole] = useState("Owner / Management");
  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const value = JSON.parse(raw) as {
          data: DemoData;
          language: string;
          dark: boolean;
          role: string;
        };
        if (value.data?.records?.["products"] && Array.isArray(value.data.invoices)) {
          setData(migrateStoredData(value.data));
          setLanguage(value.language === "si" ? "si" : "en");
          setDark(Boolean(value.dark));
          setRole(roles.includes(value.role) ? value.role : "Owner / Management");
        }
      }
    } catch {
      toast.error("Stored demo could not be loaded. Using fresh records.");
    }
    setReady(true);
  }, []);
  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(KEY, JSON.stringify({ data, language, dark, role }));
    } catch {
      toast.error("Your browser could not save demo changes.");
    }
    document.documentElement.classList.toggle("dark", dark);
    document.documentElement.lang = language === "si" ? "si" : "en";
  }, [data, language, dark, role, ready]);
  const t = (text: string) => (language === "si" ? (si[text] ?? text) : text);
  const update = (fn: (d: DemoData) => DemoData, message = "Record saved") => {
    setData((current) => {
      const next = fn(current);
      return { ...next, activities: [message, ...next.activities].slice(0, 20) };
    });
    toast.success(t(message));
  };
  const reset = () => {
    setData(initialData());
    toast.success("Demo data reset");
  };
  return (
    <Context.Provider
      value={{
        data,
        ready,
        update,
        reset,
        language,
        setLanguage,
        dark,
        setDark,
        role,
        setRole,
        t,
      }}
    >
      {children}
    </Context.Provider>
  );
}
export function useDemo() {
  const value = useContext(Context);
  if (!value) throw new Error("Demo provider missing");
  return value;
}
