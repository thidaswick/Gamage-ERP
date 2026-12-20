import { useNavigate } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { useDemo } from "@/lib/erp/store";
import { modules, permitted, previewModules } from "@/lib/erp/data";
import { PurchaseWorkspace } from "./purchases";
import { FieldOperations } from "./field-operations";
import { Phase2Preview } from "./preview";
import { GamageAI } from "./ai-assistant";
import { RecordManager } from "./records";
import { Invoices } from "./invoices";
import { AllocationPage, TaxPage, WorkOrders } from "./calculators";
import { FinancePage, ReportsPage } from "./finance-reports";
import { SettingsPage } from "./settings";
import { UserManagement } from "./users";
import { Notice } from "./shared";
const descriptions: Record<string, string> = {
  customers: "Build lasting relationships with your customers.",
  suppliers: "Manage your supplier network and outstanding balances.",
  products: "Your spice and rice catalog, organized and up to date.",
  inventory: "Track every item, from raw materials to finished products.",
  invoices: "Manage customer invoices and keep payments on track.",
  "purchase-orders": "From purchase order to receipt, every step connected.",
  "work-orders": "Plan, produce and package with confidence.",
  finance: "Stay on top of your business finances.",
  allocations: "Configure transparent payment allocation rules.",
  tax: "Flexible tax configuration for your product categories.",
  employees: "Your people, departments and payroll in one place.",
  reports: "Turn business data into clear, actionable insights.",
  settings: "Manage your company profile, purchase rules and workspace preferences.",
  "pepper-purchases":
    "Purchase raw, threshed and dry pepper with transparent weight and payment calculations.",
  "paddy-purchases": "Record paddy purchases by variety with configurable approved deductions.",
  "field-operations":
    "Touch-friendly supplier search and agricultural purchase entry for field teams.",
  "gamage-ai": "Simulated read-only inventory answers in English and Sinhala.",
  about: "Prototype scope, delivery phases and independent developer information.",
};
export function ModulePage({ module, action }: { module: string; action?: string }) {
  const { t, role } = useDemo();
  const navigate = useNavigate();
  const definition = modules[module];
  if (!definition) return null;
  if (!permitted(role, definition.group))
    return (
      <>
        <h1>Not available for your role</h1>
        <div className="mt-5">
          <Notice>
            Your account role, {role}, does not have access to {definition.title}.
          </Notice>
          <Button onClick={() => void navigate({ to: "/" })}>Back to Dashboard</Button>
        </div>
      </>
    );
  const autoNew = action === "new";
  let content;
  if (module === "pepper-purchases")
    content = <PurchaseWorkspace kind="pepper" autoNew={autoNew} />;
  else if (module === "paddy-purchases")
    content = <PurchaseWorkspace kind="paddy" autoNew={autoNew} />;
  else if (module === "field-operations") content = <FieldOperations />;
  else if (module === "gamage-ai") content = <GamageAI fullPage />;
  else if (previewModules.has(module)) content = <Phase2Preview module={module} />;
  else if (module === "invoices") content = <Invoices autoNew={autoNew} />;
  else if (module === "allocations") content = <AllocationPage />;
  else if (module === "tax") content = <TaxPage />;
  else if (module === "work-orders") content = <WorkOrders autoNew={autoNew} />;
  else if (
    [
      "finance",
      "income",
      "expenses",
      "receivables",
      "payables",
      "ledger",
      "bank-accounts",
      "profit-loss",
      "balance-sheet",
      "cash-flow",
    ].includes(module)
  )
    content = <FinancePage module={module} autoNew={autoNew} />;
  else if (definition.group === "Reports & Analytics") content = <ReportsPage module={module} />;
  else if (module === "users") content = <UserManagement />;
  else if (["settings", "integrations", "permissions", "audit", "about"].includes(module))
    content = <SettingsPage module={module} />;
  else content = <RecordManager module={module} autoNew={autoNew} />;
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>{t(definition.title)}</h1>
          <p>
            {t(descriptions[module] ?? `${definition.group} · Gamage Spices business workspace`)}
          </p>
        </div>
        <span className={`badge ${previewModules.has(module) ? "warning" : "neutral"}`}>
          {previewModules.has(module) ? t("Phase 2 preview") : t("Demo workspace")}
        </span>
      </div>
      {content}
    </>
  );
}
