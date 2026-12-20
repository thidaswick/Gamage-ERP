import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight, ChevronDown, CalendarDays, Download, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import { useDemo } from "@/lib/erp/store";
export function BrandLogo() {
  return (
    <svg className="brand-logo" viewBox="0 0 40 46" fill="none" aria-label="Gamage Spices emblem">
      <path d="M20 2 36 10v20L20 43 4 30V10Z" stroke="currentColor" strokeWidth="1.4" />
      <path
        d="M20 32V13m0 12C8 25 11 14 11 14s11 0 9 11Zm0-4c0-9 9-10 9-10s3 10-9 10Z"
        stroke="currentColor"
        strokeWidth="1.4"
      />
      <path d="m14 31 6 5 6-5" stroke="currentColor" />
    </svg>
  );
}
export function ProductArt({ rice = false }: { rice?: boolean }) {
  return (
    <svg
      className="product-art"
      viewBox="0 0 50 65"
      role="img"
      aria-label={rice ? "Illustrative Gamage rice bag" : "Illustrative Gamage pepper pouch"}
    >
      <path
        d="M8 3h34l-2 13 5 42-5 5H10l-5-5 5-42Z"
        fill={rice ? "var(--gold)" : "var(--primary)"}
        stroke="var(--border)"
      />
      <path d="M10 6h30M9 59h32" stroke="var(--gold)" strokeWidth="2" />
      <rect x="11" y="20" width="28" height="28" rx="1" fill="var(--primary-foreground)" />
      <path d="m25 25-5 4 5 4 5-4Z" fill="var(--secondary)" />
      <text x="25" y="38" textAnchor="middle" fontSize="5" fontWeight="bold" fill="var(--primary)">
        GAMAGE
      </text>
      <text x="25" y="44" textAnchor="middle" fontSize="3.4" fill="var(--primary)">
        {rice ? "CEYLON RICE" : "BLACK PEPPER"}
      </text>
    </svg>
  );
}
export function Status({ value }: { value: string }) {
  const { t } = useDemo();
  const variant = /Overdue|Fail|Cancelled|Archived|Low Stock|Rejected/.test(value)
    ? "danger"
    : /Pending|Partially|Planned|Ordered|Inspection/.test(value)
      ? "warning"
      : /Draft/.test(value)
        ? "neutral"
        : "";
  return <span className={`badge ${variant}`}>{t(value)}</span>;
}
export function ModuleLink({
  module,
  children,
  className = "",
  action,
}: {
  module: string;
  children: ReactNode;
  className?: string;
  action?: string;
}) {
  return module === "dashboard" ? (
    <Link to="/" className={className}>
      {children}
    </Link>
  ) : (
    <Link to="/$module" params={{ module }} search={action ? { action } : {}} className={className}>
      {children}
    </Link>
  );
}
export function ViewAll({ module }: { module: string }) {
  const { t } = useDemo();
  return (
    <ModuleLink module={module} className="text-link">
      {t("View all")}
      <ArrowUpRight />
    </ModuleLink>
  );
}
export function DateFilter({
  value,
  onChange,
  range,
  onRangeChange,
}: {
  value: string;
  onChange: (v: string) => void;
  range?: { start: string; end: string };
  onRangeChange?: (range: { start: string; end: string }) => void;
}) {
  const { t } = useDemo();
  return (
    <div className="date-controls">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" className="period-button">
            <CalendarDays />
            {t(value)}
            <ChevronDown />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {[
            "Today",
            "This Week",
            "This Month",
            "This Quarter",
            "This Year",
            "Custom Date Range",
          ].map((v) => (
            <DropdownMenuItem key={v} onClick={() => onChange(v)}>
              {t(v)}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      {value === "Custom Date Range" && (
        <>
          <input
            type="date"
            aria-label="Start date"
            value={range?.start ?? ""}
            onChange={(event) =>
              onRangeChange?.({ start: event.target.value, end: range?.end ?? "" })
            }
          />
          <input
            type="date"
            aria-label="End date"
            value={range?.end ?? ""}
            onChange={(event) =>
              onRangeChange?.({ start: range?.start ?? "", end: event.target.value })
            }
          />
        </>
      )}
    </div>
  );
}
export function Notice({ children, warning = false }: { children: ReactNode; warning?: boolean }) {
  return (
    <div className={`notice ${warning ? "warning" : ""}`}>
      <Info />
      {children}
    </div>
  );
}
export function Field({
  label,
  children,
  full = false,
}: {
  label: string;
  children: ReactNode;
  full?: boolean;
}) {
  const { t } = useDemo();
  return (
    <label className={`field ${full ? "full" : ""}`}>
      {t(label)}
      {children}
    </label>
  );
}
export function exportCsv(name: string, rows: Record<string, string | number>[]) {
  if (!rows.length) return;
  const keys = Object.keys(rows[0] ?? {});
  const text = [keys, ...rows.map((row) => keys.map((key) => row[key] ?? ""))]
    .map((values) => values.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(","))
    .join("\r\n");
  const url = URL.createObjectURL(new Blob(["\uFEFF" + text], { type: "text/csv;charset=utf-8;" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `gamage-${name}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}
export function ExportButton({
  name,
  rows,
}: {
  name: string;
  rows: Record<string, string | number>[];
}) {
  const { t } = useDemo();
  return (
    <Button variant="outline" onClick={() => exportCsv(name, rows)}>
      <Download />
      {t("Export")}
    </Button>
  );
}
