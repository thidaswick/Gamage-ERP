import { useState } from "react";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  CartesianGrid,
  XAxis,
  YAxis,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import { FileBarChart, Download, Printer, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useDemo } from "@/lib/erp/store";
import { monthly } from "@/lib/erp/data";
import { lkr, money, invoiceTotals } from "@/lib/erp/calculations";
import { Notice, ModuleLink, DateFilter, exportCsv, Status } from "./shared";
import { RecordManager } from "./records";
export function FinancePage({
  module = "finance",
  autoNew = false,
}: {
  module?: string;
  autoNew?: boolean;
}) {
  const { data } = useDemo();
  return (
    <>
      <Notice>
        Financial statements are prototype demonstrations, not a production-ready double-entry
        accounting engine.
      </Notice>
      <div className="summary-grid">
        <div className="panel summary-stat">
          <small>Monthly income</small>
          <strong>{lkr(2450000)}</strong>
        </div>
        <div className="panel summary-stat">
          <small>Monthly expenses</small>
          <strong>{lkr((data.records["expenses"] ?? []).reduce((s, r) => s + r.amount, 0))}</strong>
        </div>
        <div className="panel summary-stat">
          <small>Illustrative net profit</small>
          <strong>
            {lkr(2450000 - (data.records["expenses"] ?? []).reduce((s, r) => s + r.amount, 0))}
          </strong>
        </div>
      </div>
      <div className="module-tabs">
        {[
          ["finance", "Overview"],
          ["income", "Income"],
          ["expenses", "Expenses"],
          ["receivables", "Receivables"],
          ["payables", "Payables"],
          ["ledger", "Ledger"],
          ["profit-loss", "Profit & Loss"],
          ["balance-sheet", "Balance Sheet"],
          ["cash-flow", "Cash Flow"],
        ].map(([id, title]) => (
          <ModuleLink module={id ?? "finance"} key={id} className={module === id ? "active" : ""}>
            {title}
          </ModuleLink>
        ))}
      </div>
      {module === "finance" ? (
        <>
          <section className="panel mb-6">
            <div className="panel-header">
              <h2>Monthly Cash Flow</h2>
              <span className="chart-legend">Inflows vs. outflows · LKR</span>
            </div>
            <div className="chart-container">
              <ResponsiveContainer>
                <AreaChart data={monthly}>
                  <CartesianGrid stroke="var(--border)" vertical={false} />
                  <XAxis
                    dataKey="month"
                    tick={{ fontSize: 10, fill: "var(--muted-foreground)" }}
                    axisLine={false}
                  />
                  <YAxis
                    tickFormatter={(v) => `${Number(v) / 1000000}M`}
                    tick={{ fontSize: 10, fill: "var(--muted-foreground)" }}
                    axisLine={false}
                  />
                  <Tooltip
                    formatter={(v: number) => lkr(v)}
                    contentStyle={{ background: "var(--card)", borderColor: "var(--border)" }}
                  />
                  <Area dataKey="revenue" fill="var(--accent)" stroke="var(--chart-revenue)" />
                  <Area dataKey="expenses" fill="transparent" stroke="var(--chart-expense)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </section>
          <RecordManager module="expenses" />
        </>
      ) : ["profit-loss", "balance-sheet", "cash-flow", "ledger"].includes(module) ? (
        <section className="panel form-section">
          <div className="flex justify-between mb-6">
            <h2>
              {module === "profit-loss"
                ? "Profit & Loss Statement"
                : module === "balance-sheet"
                  ? "Balance Sheet"
                  : module === "cash-flow"
                    ? "Cash Flow Statement"
                    : "General Ledger Preview"}
            </h2>
            <Button variant="outline" onClick={() => window.print()}>
              <Printer />
              Print
            </Button>
          </div>
          {(module === "balance-sheet"
            ? [
                ["Current assets", 3200000],
                ["Bank & cash", 1335000],
                ["Accounts receivable", 385000],
                ["Accounts payable", 520000],
                ["Illustrative equity", 4400000],
              ]
            : module === "cash-flow"
              ? [
                  ["Opening cash", 565000],
                  ["Cash inflows", 2450000],
                  ["Cash outflows", 1680000],
                  ["Closing cash", 1335000],
                ]
              : [
                  ["Sales revenue", 2450000],
                  ["Raw materials", 820000],
                  ["Employee salaries", 420000],
                  ["Packaging", 180000],
                  ["Transportation", 95000],
                  ["Electricity", 65000],
                  ["Maintenance", 100000],
                  ["Net profit", 770000],
                ]
          ).map(([label, value]) => (
            <div className="result-line" key={String(label)}>
              <span>{label}</span>
              <strong>{lkr(Number(value))}</strong>
            </div>
          ))}
        </section>
      ) : (
        <RecordManager module={module} autoNew={autoNew} />
      )}
    </>
  );
}
const reportNames = [
  "Daily Sales",
  "Monthly Sales",
  "Customer Outstanding",
  "Supplier Outstanding",
  "Stock Valuation",
  "Inventory Movement",
  "Production",
  "Production Wastage",
  "Expense",
  "Profit and Loss",
  "Tax",
  "Employee",
  "Budget vs Actual",
];
export function ReportsPage({ module = "reports" }: { module?: string }) {
  const { data } = useDemo();
  const [period, setPeriod] = useState("This Month"),
    [report, setReport] = useState<string | null>(null),
    [category, setCategory] = useState("All categories");
  const getRows = (name: string): Record<string, string | number>[] => {
    if (name.includes("Customer"))
      return (data.records["customers"] ?? []).map((r) => ({
        id: r.id,
        name: r.name,
        balance: r.amount,
      }));
    if (name.includes("Supplier"))
      return (data.records["suppliers"] ?? []).map((r) => ({
        id: r.id,
        name: r.name,
        balance: r.amount,
      }));
    if (name.includes("Stock") || name.includes("Inventory"))
      return (data.records["products"] ?? [])
        .filter((r) => category === "All categories" || r.category === category)
        .map((r) => ({
          sku: r.id,
          product: r.name,
          category: r.category,
          quantity: r.quantity,
          value: r.price * r.quantity,
        }));
    if (name.includes("Production"))
      return (data.records["work-orders"] ?? []).map((r) => ({
        id: r.id,
        product: r.name,
        quantity: r.quantity,
        cost: r.amount,
        status: r.status,
      }));
    if (name.includes("Employee"))
      return (data.records["employees"] ?? []).map((r) => ({
        id: r.id,
        name: r.name,
        department: r.category,
        salary: r.amount,
      }));
    if (name.includes("Expense"))
      return (data.records["expenses"] ?? []).map((r) => ({
        id: r.id,
        category: r.category,
        amount: r.amount,
      }));
    if (name.includes("Budget"))
      return monthly.map((r) => ({
        month: r.month,
        budget: r.budget,
        actual: r.expenses,
        variance: r.expenses - r.budget,
        variancePercent: Math.round(((r.expenses - r.budget) / r.budget) * 10000) / 100,
      }));
    if (name.includes("Profit"))
      return monthly.map((r) => ({
        month: r.month,
        revenue: r.revenue,
        expenses: r.expenses,
        profit: r.profit,
      }));
    if (name === "Tax")
      return data.invoices.map((i) => ({
        id: i.id,
        tax: invoiceTotals(i.lines).tax,
        total: invoiceTotals(i.lines).total,
      }));
    return data.invoices
      .filter((i) => period !== "Today" || i.date === "2026-12-05")
      .map((i) => ({
        id: i.id,
        customer: data.records["customers"]?.find((c) => c.id === i.customerId)?.name ?? "",
        date: i.date,
        total: invoiceTotals(i.lines).total,
        status: i.status,
      }));
  };
  const selected =
    module === "reports"
      ? reportNames
      : module === "budget"
        ? ["Budget vs Actual"]
        : module === "sales-reports"
          ? ["Daily Sales", "Monthly Sales", "Customer Outstanding"]
          : module === "inventory-reports"
            ? ["Stock Valuation", "Inventory Movement"]
            : module === "production-reports"
              ? ["Production", "Production Wastage"]
              : ["Expense", "Profit and Loss", "Tax", "Budget vs Actual"];
  return (
    <>
      <div className="flex items-center gap-3 flex-wrap mb-5">
        <DateFilter value={period} onChange={setPeriod} />
        <select
          aria-label="Report category"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        >
          <option>All categories</option>
          <option>Spices</option>
          <option>Rice</option>
          <option>Packaging</option>
        </select>
        <span className="text-xs text-muted-foreground">
          December 2026 · Illustrative business data
        </span>
      </div>
      {module === "budget" && (
        <section className="panel mb-6">
          <div className="panel-header">
            <h2>Budget variance analysis</h2>
          </div>
          <div className="chart-container">
            <ResponsiveContainer>
              <BarChart data={monthly}>
                <CartesianGrid vertical={false} stroke="var(--border)" />
                <XAxis dataKey="month" tick={{ fontSize: 10, fill: "var(--muted-foreground)" }} />
                <YAxis
                  tickFormatter={(v) => `${Number(v) / 1000000}M`}
                  tick={{ fontSize: 10, fill: "var(--muted-foreground)" }}
                />
                <Tooltip
                  formatter={(v: number) => lkr(v)}
                  contentStyle={{ background: "var(--card)", borderColor: "var(--border)" }}
                />
                <Bar dataKey="budget" fill="var(--chart-expense)" />
                <Bar dataKey="expenses" fill="var(--chart-revenue)" />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Month</th>
                  <th>Budget</th>
                  <th>Actual</th>
                  <th>Variance</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {monthly.map((r) => (
                  <tr key={r.month}>
                    <td>{r.month}</td>
                    <td>{lkr(r.budget)}</td>
                    <td>{lkr(r.expenses)}</td>
                    <td>{lkr(r.expenses - r.budget)}</td>
                    <td>
                      <Status value={r.expenses > r.budget ? "Overdue" : "Completed"} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
      <div className="report-grid">
        {selected.map((name) => (
          <article className="panel report-card" key={name}>
            <FileBarChart />
            <h2>{name} Report</h2>
            <p>
              {getRows(name).length} records · {period.toLowerCase()}
            </p>
            <div className="flex justify-between gap-2">
              <Button variant="outline" size="sm" onClick={() => setReport(name)}>
                View report
                <ArrowUpRight />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Export ${name}`}
                title="Export CSV"
                onClick={() => exportCsv(name.toLowerCase().replaceAll(" ", "-"), getRows(name))}
              >
                <Download />
              </Button>
            </div>
          </article>
        ))}
      </div>
      <Dialog open={Boolean(report)} onOpenChange={() => setReport(null)}>
        <DialogContent className="max-w-4xl">
          <DialogTitle>{report} Report</DialogTitle>
          <DialogDescription>Gamage Spices · {period} · Prototype demonstration</DialogDescription>
          {report && (
            <div className="modal-body table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    {Object.keys(getRows(report)[0] ?? {}).map((k) => (
                      <th key={k}>{k.toUpperCase()}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {getRows(report).map((r, i) => (
                    <tr key={i}>
                      {Object.values(r).map((v, j) => (
                        <td key={j}>{typeof v === "number" ? money(v) : v}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div className="form-buttons no-print">
            <Button variant="outline" onClick={() => report && exportCsv(report, getRows(report))}>
              <Download />
              CSV
            </Button>
            <Button onClick={() => window.print()}>
              <Printer />
              Print report
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
