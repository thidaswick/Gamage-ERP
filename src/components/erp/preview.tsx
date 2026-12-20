import { CalendarClock, CheckCircle2, Construction } from "lucide-react";
import { Notice } from "./shared";

const previewDetails: Record<string, { summary: string; capabilities: string[] }> = {
  "pepper-processing": {
    summary:
      "Batch traceability from purchase through threshing, drying, cleaning, grading and packaging.",
    capabilities: [
      "Processing timeline and weight reconciliation",
      "Separate light-berry and waste outputs",
      "Density grades, barcodes and processing expenses",
    ],
  },
  "batch-blending": {
    summary:
      "Blend available pepper batches while preserving source costs, grades and traceability.",
    capabilities: [
      "Weighted average cost",
      "Source stock deduction confirmation",
      "Re-drying and authorized adjustments",
    ],
  },
  "paddy-processing": {
    summary: "Raw and parboiled rice production with milling yield and by-product reconciliation.",
    capabilities: [
      "Drying and optional parboiling",
      "Rice, broken rice, bran and husk outputs",
      "Yield and processing wastage reports",
    ],
  },
  "estate-management": {
    summary: "Company-owned estate harvests, labour, maintenance and estate-wise profitability.",
    capabilities: [
      "Estate and worker registration",
      "Harvest and production yields",
      "Configurable estate expense categories",
    ],
  },
  "export-management": {
    summary: "Export orders, batch allocation, documents, packing, shipments and payments.",
    capabilities: [
      "Stock reservation before dispatch",
      "Commercial invoice and packing list previews",
      "Partial shipments and barcode controls",
    ],
  },
  "cash-float": {
    summary: "Daily field cash allocations, linked expenses and supervisor reconciliation.",
    capabilities: [
      "Expected and actual closing cash",
      "Shortage or surplus approval",
      "Duplicate-expense safeguards",
    ],
  },
  "payments-cheques": {
    summary: "Received and issued cheque tracking, separate from cleared payments.",
    capabilities: [
      "Post-dated cheque reminders",
      "Deposit and clearance status",
      "Returned or dishonoured cheque history",
    ],
  },
  "packaging-loans": {
    summary: "Configurable packaging sizes and supplier-wise loaned bag balances.",
    capabilities: [
      "Purchased, used and damaged bags",
      "Loaned and returned bag history",
      "Available packaging stock",
    ],
  },
};

export function Phase2Preview({ module }: { module: string }) {
  const detail = previewDetails[module] ?? {
    summary: "This extended ERP workflow is planned for Phase 2.",
    capabilities: [
      "Integration-ready interface",
      "Role-aware access",
      "Fictional demonstration data",
    ],
  };
  return (
    <>
      <Notice warning>
        Phase 2 preview only. This screen does not post financial transactions, reserve stock or
        create stock movements.
      </Notice>
      <section className="panel preview-hero">
        <div className="preview-icon">
          <Construction />
        </div>
        <span className="badge warning">Planned for January 2027</span>
        <h2>{detail.summary}</h2>
        <p>
          The Phase 1 purchasing, inventory and payment workflows are available now. This preview
          defines the next implementation scope without implying that the workflow is operational.
        </p>
        <div className="preview-capabilities">
          {detail.capabilities.map((capability) => (
            <div key={capability}>
              <CheckCircle2 />
              {capability}
            </div>
          ))}
        </div>
        <div className="preview-schedule">
          <CalendarClock /> Subject to final scope agreement, testing and client acceptance.
        </div>
      </section>
    </>
  );
}
