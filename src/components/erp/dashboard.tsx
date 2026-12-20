import { useState } from "react";
import {
  AreaChart,
  Area,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
} from "recharts";
import {
  Plus,
  TrendingUp,
  TrendingDown,
  Wallet,
  Receipt,
  ChartNoAxesCombined,
  Boxes,
  Users,
  Truck,
  Factory,
  TriangleAlert,
  UserPlus,
  ShoppingCart,
  ArrowRight,
  Clock,
  CheckCircle2,
  MoreHorizontal,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "@tanstack/react-router";
import { useDemo } from "@/lib/erp/store";
import { canSeeFinancials, modules, permitted } from "@/lib/erp/data";
import { dashboardFinancials, inRange, periodRange } from "@/lib/erp/dashboard";
import { lowStockProducts, stockUnit } from "@/lib/erp/inventory";
import { colomboDate } from "@/lib/erp/search";
import { money, lkr, invoiceTotals } from "@/lib/erp/calculations";
import { DateFilter, Status, ViewAll, ProductArt, ModuleLink } from "./shared";
function Kpi({
  label,
  value,
  change,
  icon: Icon,
  gold = false,
  currency = true,
  negative = false,
}: {
  label: string;
  value: number;
  change: string;
  icon: LucideIcon;
  gold?: boolean;
  currency?: boolean;
  negative?: boolean;
}) {
  const { t } = useDemo();
  return (
    <div className="kpi">
      <div className="kpi-label">
        <span>{t(label)}</span>
        <div className={`kpi-icon ${gold ? "gold" : ""}`}>
          <Icon />
        </div>
      </div>
      <div className="kpi-value">
        {currency && <small>LKR</small>}
        {money(value)}
      </div>
      <div className="kpi-bottom">
        <span className={`trend ${negative ? "negative" : ""}`}>
          {negative ? <TrendingDown /> : <TrendingUp />}
          {t(change)}
        </span>
        <span>
          {currency && label.includes("Outstanding")
            ? t("Current balance")
            : t("Selected period / current stock")}
        </span>
      </div>
      <svg className="kpi-spark" viewBox="0 0 80 26" fill="none" aria-hidden="true">
        <path
          d={
            negative
              ? "M1 3 13 7 25 6 35 15 47 10 60 18 77 23"
              : "M1 24 12 19 23 22 35 12 48 14 60 7 77 2"
          }
          stroke="currentColor"
          strokeWidth="1.7"
        />
      </svg>
    </div>
  );
}
export function Dashboard() {
  const { data, t, role } = useDemo();
  const financial = canSeeFinancials(role);
  const navigate = useNavigate();
  const [period, setPeriod] = useState("This Month");
  const [customRange, setCustomRange] = useState({ start: "", end: "" });
  const range = periodRange(period, customRange);
  const financials = dashboardFinancials(data, range);
  const year = colomboDate().slice(0, 4);
  const monthNames = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];
  const monthly = monthNames.map((month, index) => {
    const key = `${year}-${String(index + 1).padStart(2, "0")}`;
    const totals = dashboardFinancials(data, { start: `${key}-01`, end: `${key}-31` });
    return { month, revenue: totals.revenue, expenses: totals.expenses, profit: totals.profit };
  });
  const selected = monthly.filter((_, index) => {
    const month = `${year}-${String(index + 1).padStart(2, "0")}`;
    return `${month}-31` >= range.start && `${month}-01` <= range.end;
  });
  const [chartTab, setChartTab] = useState("revenue");
  const quick = [
    ["Create Invoice", "invoices", Receipt],
    ["Register Customer", "customers", UserPlus],
    ["Register Supplier", "suppliers", Truck],
    ["New Pepper Purchase", "pepper-purchases", ShoppingCart],
    ["New Paddy Purchase", "paddy-purchases", ShoppingCart],
    ["Create Purchase Order", "purchase-orders", ShoppingCart],
    ["Create Work Order", "work-orders", Factory],
    ["Add Expense", "expenses", Plus],
  ] as const;
  const low = lowStockProducts(data);
  const products = data.records["products"] ?? [];
  const categorySales = new Map<string, number>();
  const productSales = new Map<string, number>();
  for (const invoice of financials.invoices) {
    for (const line of invoice.lines) {
      const product = products.find((item) => item.id === line.productId);
      const category = product?.category ?? "Other";
      const lineTotal = invoiceTotals([line]).total;
      categorySales.set(category, (categorySales.get(category) ?? 0) + lineTotal);
      productSales.set(line.productId, (productSales.get(line.productId) ?? 0) + line.quantity);
    }
  }
  const categoryTotal = [...categorySales.values()].reduce((sum, value) => sum + value, 0);
  const categoryColors = [
    "var(--chart-revenue)",
    "var(--chart-expense)",
    "var(--chart-fourth)",
    "var(--chart-third)",
  ];
  const categoryClasses = ["dot-spices", "dot-rice", "dot-packaging", "dot-other"];
  const categoryBreakdown = [...categorySales.entries()].map(([name, value], index) => ({
    name,
    value: categoryTotal > 0 ? Math.round((value / categoryTotal) * 1000) / 10 : 0,
    color: categoryColors[index % categoryColors.length] ?? "var(--chart-revenue)",
    className: categoryClasses[index % categoryClasses.length] ?? "dot-other",
  }));
  const topProducts = [...productSales.entries()]
    .map(([id, quantity]) => ({ product: products.find((item) => item.id === id), quantity }))
    .filter((entry) => entry.product)
    .sort((a, b) => b.quantity - a.quantity)
    .slice(0, 4);
  const today = colomboDate();
  const expiryLimit = new Date(`${today}T12:00:00Z`);
  expiryLimit.setUTCDate(expiryLimit.getUTCDate() + 30);
  const expiryEnd = expiryLimit.toISOString().slice(0, 10);
  const expiring = products
    .filter(
      (item) => item.status !== "Archived" && item.expiry >= today && item.expiry <= expiryEnd,
    )
    .sort((a, b) => a.expiry.localeCompare(b.expiry));
  const raw = data.records["raw-materials"] ?? [];
  const pepperStock = raw
    .filter((item) => ["Pepper", "Spices"].includes(item.category))
    .reduce((sum, item) => sum + item.quantity, 0);
  const paddyStock = raw
    .filter((item) => ["Paddy", "Rice"].includes(item.category))
    .reduce((sum, item) => sum + item.quantity, 0);
  const riceStock = (data.records["products"] ?? [])
    .filter((item) => item.category === "Rice")
    .reduce((sum, item) => sum + item.quantity, 0);
  const supplierOutstanding = (data.records["suppliers"] ?? []).reduce(
    (sum, item) => sum + item.amount,
    0,
  );
  const customerOutstanding = data.invoices.reduce(
    (sum, invoice) => sum + invoiceTotals(invoice.lines, invoice.paid).outstanding,
    0,
  );
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>{t("Executive Dashboard")}</h1>
          <p>{t("A clear view of your business, all in one place.")}</p>
        </div>
        <div className="heading-actions">
          <DateFilter
            value={period}
            onChange={setPeriod}
            range={customRange}
            onRangeChange={setCustomRange}
          />
          {permitted(role, modules["invoices"]?.group ?? "") && (
            <Button
              onClick={() =>
                void navigate({
                  to: "/$module",
                  params: { module: "invoices" },
                  search: { action: "new" },
                })
              }
            >
              <Plus />
              {t("Create Invoice")}
            </Button>
          )}
        </div>
      </div>
      <div className="kpi-grid">
        {financial && (
          <>
            <Kpi
              label="Total Revenue"
              value={financials.revenue}
              change="From recorded invoices"
              icon={Wallet}
            />
            <Kpi
              label="Total Expenses"
              value={financials.expenses}
              change="Recorded expenses and purchases"
              icon={Receipt}
              gold
              negative
            />
            <Kpi
              label="Estimated Net Profit"
              value={financials.profit}
              change="Revenue minus expenses"
              icon={ChartNoAxesCombined}
            />
            <Kpi
              label="Customer Outstanding"
              value={customerOutstanding}
              change="Open invoices"
              icon={Users}
              negative
            />
            <Kpi
              label="Supplier Outstanding"
              value={supplierOutstanding}
              change="Open supplier balances"
              icon={Truck}
              gold
              negative
            />
          </>
        )}
        <Kpi
          label="Pepper Stock (KG)"
          value={pepperStock}
          change="Physical batch stock"
          icon={Boxes}
          currency={false}
        />
        <Kpi
          label="Paddy & Raw Rice Stock (KG)"
          value={paddyStock}
          change="Physical batch stock"
          icon={Boxes}
          gold
          currency={false}
        />
        <Kpi
          label="Rice Stock (Units)"
          value={riceStock}
          change="Finished product units"
          icon={Factory}
          currency={false}
        />
        <Kpi
          label="Low Stock Products"
          value={low.length}
          change="Attention required"
          icon={TriangleAlert}
          gold
          currency={false}
          negative
        />
      </div>
      <div className="quick-actions">
        <h3>{t("Quick Actions")}</h3>
        {quick
          .filter(([, module]) => permitted(role, modules[module]?.group ?? ""))
          .map(([label, module, Icon]) => (
            <Button
              key={module}
              variant="outline"
              onClick={() =>
                void navigate({ to: "/$module", params: { module }, search: { action: "new" } })
              }
            >
              <Icon />
              {t(label)}
            </Button>
          ))}
      </div>
      {financial && (
        <div className="chart-row">
          <section className="panel">
            <div className="panel-header">
              <div>
                <h2>{t(chartTab === "revenue" ? "Revenue vs Expenses" : "Profit Trend")}</h2>
                <p>
                  {t("Recorded invoices and expenses")} · {year}
                </p>
              </div>
              <div className="chart-legend">
                <span>
                  <i className="legend-dot" />
                  Revenue
                </span>
                <span>
                  <i className="legend-dot expense" />
                  Expenses
                </span>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Toggle profit trend"
                  title="Toggle profit trend"
                  onClick={() => setChartTab(chartTab === "revenue" ? "profit" : "revenue")}
                >
                  <MoreHorizontal />
                </Button>
              </div>
            </div>
            <div className="chart-container">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={selected} margin={{ top: 10, right: 18, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--chart-revenue)" stopOpacity={0.16} />
                      <stop offset="100%" stopColor="var(--chart-revenue)" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="expenseFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--chart-expense)" stopOpacity={0.13} />
                      <stop offset="100%" stopColor="var(--chart-expense)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 4" />
                  <XAxis
                    dataKey="month"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "var(--muted-foreground)", fontSize: 10 }}
                    dy={9}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "var(--muted-foreground)", fontSize: 9 }}
                    tickFormatter={(v) => `${Number(v) / 1000000}M`}
                    width={52}
                  />
                  <Tooltip
                    formatter={(v: number) => lkr(v)}
                    contentStyle={{
                      background: "var(--card)",
                      border: "1px solid var(--border)",
                      borderRadius: 6,
                      fontSize: 11,
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey={chartTab === "revenue" ? "revenue" : "profit"}
                    name={t(chartTab === "revenue" ? "Revenue" : "Net Profit")}
                    stroke="var(--chart-revenue)"
                    strokeWidth={2.4}
                    fill="url(#revenueFill)"
                    activeDot={{ r: 5 }}
                  />
                  {chartTab === "revenue" && (
                    <Area
                      type="monotone"
                      dataKey="expenses"
                      name={t("Expenses")}
                      stroke="var(--chart-expense)"
                      strokeWidth={2}
                      fill="url(#expenseFill)"
                    />
                  )}
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </section>
          <section className="panel">
            <div className="panel-header">
              <div>
                <h2>{t("Sales by Category")}</h2>
                <p>{t("Revenue contribution this month")}</p>
              </div>
              <ViewAll module="sales-reports" />
            </div>
            <div className="donut-wrap">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryBreakdown}
                    innerRadius={65}
                    outerRadius={82}
                    paddingAngle={3}
                    dataKey="value"
                    stroke="none"
                    startAngle={90}
                    endAngle={-270}
                  >
                    {categoryBreakdown.map((c) => (
                      <Cell key={c.name} fill={c.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(v: number) => `${v}%`}
                    contentStyle={{
                      background: "var(--card)",
                      border: "1px solid var(--border)",
                      fontSize: 11,
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="donut-center">
                <strong>{money(financials.revenue)}</strong>
                <small>{t("Total sales · LKR")}</small>
              </div>
            </div>
            <div className="category-legend">
              {categoryBreakdown.map((c) => (
                <div key={c.name}>
                  <i className={`legend-dot ${c.className}`} />
                  {t(c.name)}
                  <strong>{c.value}%</strong>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
      <div className="lower-row">
        {permitted(role, modules["invoices"]?.group ?? "") && (
          <section className="panel">
            <div className="panel-header">
              <div>
                <h2>{t("Recent Invoices")}</h2>
                <p>{t("Your latest customer transactions")}</p>
              </div>
              <ViewAll module="invoices" />
            </div>
            <div className="table-wrap mt-3">
              <table className="data-table">
                <thead>
                  <tr>
                    {["Invoice", "Customer", "Amount", "Status"].map((h) => (
                      <th key={h}>{t(h)}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data.invoices
                    .filter((inv) => inRange(inv.date, range))
                    .slice(0, 5)
                    .map((inv) => (
                      <tr key={inv.id}>
                        <td>
                          <ModuleLink module="invoices" className="text-primary font-medium">
                            {inv.id}
                          </ModuleLink>
                          <small>
                            {new Date(`${inv.date}T12:00:00`).toLocaleDateString("en-GB", {
                              day: "2-digit",
                              month: "short",
                              year: "numeric",
                            })}
                          </small>
                        </td>
                        <td>
                          {data.records["customers"]?.find((c) => c.id === inv.customerId)?.name ??
                            "Customer"}
                        </td>
                        <td className="font-semibold">{money(invoiceTotals(inv.lines).total)}</td>
                        <td>
                          <Status value={inv.status} />
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
        <section className="panel">
          <div className="panel-header">
            <div>
              <h2>{t("Low Stock Alerts")}</h2>
              <p>{t("Products that need your attention")}</p>
            </div>
            <span className="badge danger">
              {low.length} {t("items")}
            </span>
          </div>
          <div className="low-list">
            {low.length === 0 && (
              <div className="empty-state">{t("No products are below minimum stock.")}</div>
            )}
            {low.map((p) => (
              <div className="low-item" key={p.id}>
                <ProductArt rice={p.category === "Rice"} />
                <div>
                  <strong>{p.name}</strong>
                  <small>
                    {t("Minimum stock")}: {p.minimum} {t(stockUnit("products", p))}
                  </small>
                </div>
                <div className="stock-number">
                  <strong>
                    {p.quantity} {t(stockUnit("products", p))} {t("left")}
                  </strong>
                  <small>{t("Low Stock")}</small>
                </div>
              </div>
            ))}
          </div>
          <ModuleLink module="inventory" className="alert-footer">
            <TriangleAlert size={13} />
            {t("Reorder soon to keep your operations running")}
            <ArrowRight size={12} className="ml-auto" />
          </ModuleLink>
        </section>
      </div>
      <div className="bottom-row">
        {permitted(role, modules["work-orders"]?.group ?? "") && (
          <section className="panel">
            <div className="panel-header">
              <h2>{t("Active Work Orders")}</h2>
              <ViewAll module="work-orders" />
            </div>
            {(data.records["work-orders"] ?? [])
              .filter((w) => w.status !== "Completed")
              .slice(0, 3)
              .map((w, i) => (
                <div className="workflow-item" key={w.id}>
                  <div>
                    <strong>{w.name}</strong>
                    <small>
                      {w.id} · {w.quantity} {t("units")}
                      <div className="progress-track">
                        <progress value={[65, 15, 90][i] ?? 50} max="100" />
                      </div>
                    </small>
                  </div>
                  <Status value={w.status} />
                </div>
              ))}
          </section>
        )}
        {permitted(role, modules["supplier-payments"]?.group ?? "") && (
          <section className="panel">
            <div className="panel-header">
              <h2>{t("Pending Supplier Payments")}</h2>
              <ViewAll module="supplier-payments" />
            </div>
            {(data.records["suppliers"] ?? [])
              .filter((s) => s.status !== "Archived" && s.amount > 0)
              .slice(0, 3)
              .map((s) => (
                <div className="workflow-item" key={s.id}>
                  <div>
                    <strong>{s.name}</strong>
                    <small>
                      {s.id} · {s.paymentTerms ? t(s.paymentTerms) : t("Outstanding balance")}
                    </small>
                  </div>
                  <strong>{money(s.amount)}</strong>
                </div>
              ))}
          </section>
        )}
        <section className="panel">
          <div className="panel-header">
            <h2>{t("Recent Activities")}</h2>
            <Clock size={14} className="text-muted-foreground" />
          </div>
          {data.activities.slice(0, 3).map((a, i) => (
            <div className="activity" key={i}>
              <CheckCircle2 />
              <div>
                {t(a)}
                <small>{t("Recorded activity")}</small>
              </div>
            </div>
          ))}
        </section>
      </div>
      <div className="bottom-row">
        {financial && permitted(role, modules["expenses"]?.group ?? "") && (
          <section className="panel">
            <div className="panel-header">
              <h2>{t("Monthly Expenses")}</h2>
              <ViewAll module="expenses" />
            </div>
            <div className="chart-container">
              <ResponsiveContainer>
                <BarChart data={monthly}>
                  <CartesianGrid vertical={false} stroke="var(--border)" />
                  <XAxis
                    dataKey="month"
                    tick={{ fontSize: 9, fill: "var(--muted-foreground)" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tickFormatter={(v) => `${Number(v) / 1000000}M`}
                    tick={{ fontSize: 9, fill: "var(--muted-foreground)" }}
                    axisLine={false}
                    tickLine={false}
                    width={42}
                  />
                  <Tooltip
                    formatter={(v: number) => lkr(v)}
                    contentStyle={{ background: "var(--card)", borderColor: "var(--border)" }}
                  />
                  <Bar dataKey="expenses" fill="var(--chart-revenue)" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>
        )}
        {financial && (
          <section className="panel">
            <div className="panel-header">
              <h2>{t("Top Selling Products")}</h2>
              <ViewAll module="products" />
            </div>
            {topProducts.length === 0 && (
              <div className="empty-state">{t("No invoiced sales in the selected period.")}</div>
            )}
            {topProducts.map(
              ({ product, quantity }) =>
                product && (
                  <div className="workflow-item" key={product.id}>
                    <div>
                      <strong>{product.name}</strong>
                      <small>
                        {quantity} {t(stockUnit("products", product))} {t("sold")}
                      </small>
                    </div>
                    <strong>{money(product.price * quantity)}</strong>
                  </div>
                ),
            )}
          </section>
        )}
        <section className="panel">
          <div className="panel-header">
            <h2>{t("Upcoming Expirations")}</h2>
            <ViewAll module="batch-tracking" />
          </div>
          {expiring.slice(0, 3).map((item) => (
            <div className="workflow-item" key={item.id}>
              <div>
                <strong>{item.name}</strong>
                <small>
                  {t("Batch or lot number")} {item.batch} · {item.quantity}{" "}
                  {t(stockUnit("products", item))}
                </small>
              </div>
              <span className="badge warning">{item.expiry}</span>
            </div>
          ))}
          <div className="p-5 text-xs text-muted-foreground">
            {expiring.length} {t("batches expire within 30 days.")}
          </div>
        </section>
      </div>
    </>
  );
}
