import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { initialData, type DemoData, type RecordRow } from "./data";
import { AUTH_EVENT, currentAccount } from "./auth";
import { isPlaceholderPayment } from "./payments";
import { si } from "./i18n";
import { toast } from "sonner";
const KEY = "gamage-erp-clean-v1";

function withUnit(rows: RecordRow[], unit: string) {
  return rows.map((row) => (row.unit ? row : { ...row, unit }));
}

export function migrateStoredData(stored: DemoData): DemoData {
  const fresh = initialData();
  const records = { ...fresh.records, ...stored.records };
  const purchases = Array.isArray(stored.purchases) ? stored.purchases : fresh.purchases;
  const payments = (records["supplier-payments"] ?? []).filter((row) => !isPlaceholderPayment(row));
  const movements = records["stock-movements"] ?? [];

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
  t: (text: string) => string;
};
const Context = createContext<Store | null>(null);
export function DemoProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<DemoData>(initialData),
    [ready, setReady] = useState(false),
    [language, setLanguage] = useState("en"),
    [dark, setDark] = useState(false),
    [role, setRole] = useState(() => currentAccount()?.role ?? "Field Officer");
  useEffect(() => {
    const syncRole = () => {
      const account = currentAccount();
      if (account) setRole(account.role);
    };
    syncRole();
    window.addEventListener(AUTH_EVENT, syncRole);
    window.addEventListener("storage", syncRole);
    return () => {
      window.removeEventListener(AUTH_EVENT, syncRole);
      window.removeEventListener("storage", syncRole);
    };
  }, []);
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
      localStorage.setItem(KEY, JSON.stringify({ data, language, dark }));
    } catch {
      toast.error("Your browser could not save demo changes.");
    }
    document.documentElement.classList.toggle("dark", dark);
    document.documentElement.lang = language === "si" ? "si" : "en";
  }, [data, language, dark, ready]);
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
    toast.success("All records cleared");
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
