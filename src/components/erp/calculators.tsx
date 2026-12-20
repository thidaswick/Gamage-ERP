import { useState } from "react";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import {
  Save,
  Factory,
  ArrowRight,
  Package,
  Leaf,
  CheckCircle2,
  LayoutGrid,
  List,
  Plus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useDemo } from "@/lib/erp/store";
import { allocations, production, taxPreview, lkr } from "@/lib/erp/calculations";
import { Field, Notice, Status } from "./shared";
import { RecordManager } from "./records";
import { toast } from "sonner";
export function AllocationPage() {
  const { data, update } = useDemo();
  const [amount, setAmount] = useState(data.allocation.amount),
    [percentages, setPercentages] = useState(data.allocation.percentages),
    [basis, setBasis] = useState("Gross"),
    [deduction, setDeduction] = useState(0);
  const basisAmount = basis === "Net" ? Math.max(0, amount - deduction) : amount;
  const result = allocations(basisAmount, percentages);
  const names = ["Supplier", "Company", "Transportation", "Other"];
  const colors = [
    "var(--chart-revenue)",
    "var(--chart-expense)",
    "var(--chart-third)",
    "var(--chart-fourth)",
  ];
  return (
    <>
      <Notice>
        Illustrative allocation template. Actual beneficiary percentages and calculation rules must
        be confirmed with the client.
      </Notice>
      <div className="calc-layout">
        <section className="panel form-section">
          <h2>Allocation template</h2>
          <div className="form-grid">
            <Field label="Allocation name">
              <input defaultValue="Standard supplier settlement" />
            </Field>
            <Field label="Transaction amount (LKR)">
              <input
                aria-label="Transaction amount"
                type="number"
                min="0"
                value={amount}
                onChange={(e) => setAmount(Math.max(0, Number(e.target.value)))}
              />
            </Field>
            <Field label="Calculation basis">
              <select value={basis} onChange={(e) => setBasis(e.target.value)}>
                <option>Gross</option>
                <option>Net</option>
              </select>
            </Field>
            <Field label="Effective date">
              <input type="date" defaultValue="2026-12-05" />
            </Field>
            {basis === "Net" && (
              <Field label="Deductions (LKR)" full>
                <input
                  type="number"
                  min="0"
                  max={amount}
                  value={deduction}
                  onChange={(e) => setDeduction(Number(e.target.value))}
                />
              </Field>
            )}
          </div>
          <h3 className="mt-7 mb-2">Beneficiary allocation</h3>
          {names.map((name, index) => (
            <div className="allocation-line" key={name}>
              <span>
                <i
                  className={`legend-dot ${["dot-spices", "dot-rice", "dot-other", "dot-packaging"][index] ?? ""} mr-2`}
                />
                {name}
              </span>
              <div className="flex items-center gap-2">
                <input
                  aria-label={`${name} percentage`}
                  type="number"
                  min="0"
                  max="100"
                  value={percentages[index] ?? 0}
                  onChange={(e) =>
                    setPercentages(
                      percentages.map((p, i) => (i === index ? Number(e.target.value) : p)),
                    )
                  }
                />
                <span>%</span>
              </div>
              <strong>{lkr(result.amounts[index] ?? 0)}</strong>
            </div>
          ))}
          <div className="result-line">
            <span>Total percentage</span>
            <strong className={result.valid ? "text-positive" : "text-destructive"}>
              {result.totalPercent}%
            </strong>
          </div>
          {!result.valid && (
            <Notice warning>
              Allocation exceeds 100% or contains a negative percentage. Adjust the percentages
              before saving.
            </Notice>
          )}
          <div className="form-buttons">
            <Button
              disabled={!result.valid || amount <= 0}
              onClick={() =>
                update(
                  (d) => ({ ...d, allocation: { amount, percentages } }),
                  "Allocation template saved",
                )
              }
            >
              <Save />
              Save template
            </Button>
          </div>
        </section>
        <section className="panel calc-results">
          <h2>Allocation breakdown</h2>
          <div className="donut-wrap">
            <ResponsiveContainer>
              <PieChart>
                <Pie
                  data={result.amounts.map((value, i) => ({
                    name: names[i] ?? "",
                    value: Math.max(0, value),
                  }))}
                  dataKey="value"
                  innerRadius={65}
                  outerRadius={88}
                  paddingAngle={3}
                  stroke="none"
                >
                  {colors.map((c) => (
                    <Cell key={c} fill={c} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(v: number) => lkr(v)}
                  contentStyle={{ background: "var(--card)", borderColor: "var(--border)" }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="donut-center">
              <strong>{result.totalPercent}%</strong>
              <small>Allocated</small>
            </div>
          </div>
          <div className="result-line">
            <span>{basis} transaction value</span>
            <strong>{lkr(basisAmount)}</strong>
          </div>
          <div className="result-line total">
            <span>Total allocated</span>
            <strong>{lkr(result.total)}</strong>
          </div>
          <div className="result-line">
            <span>Unallocated balance</span>
            <strong>{lkr(result.balance)}</strong>
          </div>
        </section>
      </div>
    </>
  );
}
export function TaxPage() {
  const { data, update } = useDemo();
  const [rate, setRate] = useState(data.taxRate),
    [amount, setAmount] = useState(10000),
    [inclusive, setInclusive] = useState(false);
  const result = taxPreview(amount, rate, inclusive);
  return (
    <>
      <Notice warning>
        Configurable illustrative rates only. Tax treatment varies by product and must be confirmed
        before production use.
      </Notice>
      <div className="calc-layout">
        <section className="panel form-section">
          <h2>Tax configuration</h2>
          <div className="form-grid">
            <Field label="Tax name">
              <input defaultValue="Demonstration sales tax" />
            </Field>
            <Field label="Tax rate (%)">
              <input
                aria-label="Tax rate"
                type="number"
                min="0"
                max="100"
                value={rate}
                onChange={(e) => setRate(Math.min(100, Math.max(0, Number(e.target.value))))}
              />
            </Field>
            <Field label="Product category">
              <select>
                <option>Spices (illustrative)</option>
                <option>Rice (exempt demonstration)</option>
                <option>Packaging</option>
              </select>
            </Field>
            <Field label="Tax registration number">
              <input placeholder="Demo registration" />
            </Field>
            <Field label="Effective date">
              <input type="date" defaultValue="2026-12-05" />
            </Field>
            <Field label="Pricing basis">
              <select
                value={inclusive ? "inclusive" : "exclusive"}
                onChange={(e) => setInclusive(e.target.value === "inclusive")}
              >
                <option value="exclusive">Tax-exclusive</option>
                <option value="inclusive">Tax-inclusive</option>
              </select>
            </Field>
          </div>
          <div className="form-buttons">
            <Button
              onClick={() => update((d) => ({ ...d, taxRate: rate }), "Tax configuration saved")}
            >
              <Save />
              Save configuration
            </Button>
          </div>
        </section>
        <section className="panel calc-results">
          <h2>Tax calculation preview</h2>
          <Field label="Amount (LKR)">
            <input
              aria-label="Taxable amount"
              type="number"
              min="0"
              value={amount}
              onChange={(e) => setAmount(Math.max(0, Number(e.target.value)))}
            />
          </Field>
          <div className="result-line">
            <span>Net amount</span>
            <strong>{lkr(result.net)}</strong>
          </div>
          <div className="result-line">
            <span>Tax ({rate}%)</span>
            <strong>{lkr(result.tax)}</strong>
          </div>
          <div className="result-line total">
            <span>Total amount</span>
            <strong>{lkr(result.total)}</strong>
          </div>
        </section>
      </div>
    </>
  );
}
export function WorkOrders({ autoNew = false }: { autoNew?: boolean }) {
  const { data, update } = useDemo();
  const [view, setView] = useState(autoNew ? "table" : "kanban"),
    [input, setInput] = useState(100),
    [loss, setLoss] = useState(5),
    [pack, setPack] = useState(500),
    [cost, setCost] = useState(42500);
  const result = production(input, loss, pack, cost);
  const statuses = ["Planned", "In Progress", "Quality Inspection", "Completed"];
  return (
    <>
      <div className="flex justify-between items-center mb-5">
        <h2>Production work orders</h2>
        <div className="flex gap-2">
          <Button
            variant={view === "kanban" ? "secondary" : "outline"}
            size="icon"
            aria-label="Kanban view"
            title="Kanban view"
            onClick={() => setView("kanban")}
          >
            <LayoutGrid />
          </Button>
          <Button
            variant={view === "table" ? "secondary" : "outline"}
            size="icon"
            aria-label="Table view"
            title="Table view"
            onClick={() => setView("table")}
          >
            <List />
          </Button>
          <Button onClick={() => setView("table")}>
            <Plus />
            New work order
          </Button>
        </div>
      </div>
      {view === "table" ? (
        <RecordManager module="work-orders" autoNew={autoNew} />
      ) : (
        <div className="kanban">
          {statuses.map((status) => (
            <div className="kanban-column" key={status}>
              <h3>
                {status}
                <span>
                  {(data.records["work-orders"] ?? []).filter((w) => w.status === status).length}
                </span>
              </h3>
              {(data.records["work-orders"] ?? [])
                .filter((w) => w.status === status)
                .map((w) => (
                  <article className="kanban-card" key={w.id}>
                    <small>{w.id}</small>
                    <h3>{w.name}</h3>
                    <small>
                      {w.quantity} expected units · {lkr(w.amount)}
                    </small>
                    <select
                      aria-label={`Status ${w.id}`}
                      value={w.status}
                      onChange={(e) =>
                        update(
                          (d) => ({
                            ...d,
                            records: {
                              ...d.records,
                              "work-orders": (d.records["work-orders"] ?? []).map((r) =>
                                r.id === w.id ? { ...r, status: e.target.value } : r,
                              ),
                            },
                          }),
                          "Work order status updated",
                        )
                      }
                    >
                      {statuses.map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                  </article>
                ))}
            </div>
          ))}
        </div>
      )}
      <h2 className="mt-8 mb-4">Production yield & costing</h2>
      <div className="calc-layout">
        <section className="panel form-section">
          <h2>Black pepper · 500g packaging</h2>
          <div className="production-flow">
            <div>
              <Leaf />
              <strong>{input} kg</strong>
              <small>Raw pepper</small>
            </div>
            <ArrowRight />
            <div>
              <Factory />
              <strong>{result.output} kg</strong>
              <small>Finished output</small>
            </div>
            <ArrowRight />
            <div>
              <Package />
              <strong>{result.packages} packs</strong>
              <small>{pack}g per pack</small>
            </div>
          </div>
          <div className="form-grid">
            <Field label="Raw input (kg)">
              <input
                aria-label="Raw input"
                type="number"
                min="0"
                value={input}
                onChange={(e) => setInput(Math.max(0, Number(e.target.value)))}
              />
            </Field>
            <Field label="Processing loss (kg)">
              <input
                aria-label="Processing loss"
                type="number"
                min="0"
                max={input}
                value={loss}
                onChange={(e) => setLoss(Math.max(0, Number(e.target.value)))}
              />
            </Field>
            <Field label="Package size (g)">
              <input
                aria-label="Package size"
                type="number"
                min="1"
                value={pack}
                onChange={(e) => setPack(Math.max(1, Number(e.target.value)))}
              />
            </Field>
            <Field label="Total production cost (LKR)">
              <input
                aria-label="Production cost"
                type="number"
                min="0"
                value={cost}
                onChange={(e) => setCost(Math.max(0, Number(e.target.value)))}
              />
            </Field>
          </div>
          <div className="form-buttons">
            <Button
              disabled={loss > input || result.packages === 0}
              onClick={() => {
                const raw = data.records["raw-materials"]?.[0];
                if (!raw || raw.quantity < input) {
                  toast.error("Insufficient raw material stock");
                  return;
                }
                update(
                  (d) => ({
                    ...d,
                    records: {
                      ...d.records,
                      "raw-materials": (d.records["raw-materials"] ?? []).map((r, i) =>
                        i === 0 ? { ...r, quantity: r.quantity - input } : r,
                      ),
                      products: (d.records["products"] ?? []).map((p) =>
                        p.id === "GPRW-BP500"
                          ? { ...p, quantity: p.quantity + result.packages, status: "In Stock" }
                          : p,
                      ),
                      "work-orders": [
                        {
                          ...raw,
                          id: `WO-${Date.now().toString().slice(-6)}`,
                          name: "Black Pepper – 500g Packaging",
                          quantity: result.packages,
                          amount: cost,
                          status: "Completed",
                        },
                        ...(d.records["work-orders"] ?? []),
                      ],
                    },
                  }),
                  "Production completed and stock updated",
                );
              }}
            >
              <CheckCircle2 />
              Complete demo batch
            </Button>
          </div>
        </section>
        <section className="panel calc-results">
          <h2>Production summary</h2>
          {[
            ["Finished output", `${result.output} kg`],
            ["Total packages", `${result.packages} units`],
            ["Production yield", `${result.yield.toFixed(1)}%`],
            ["Wastage", `${result.wastage.toFixed(1)}%`],
            ["Cost per unit", lkr(result.unitCost)],
          ].map(([label, value]) => (
            <div className="result-line" key={label}>
              <span>{label}</span>
              <strong>{value}</strong>
            </div>
          ))}
          <div className="mt-5">
            <Notice>
              Sample batch: 100kg input, 5kg loss, 95kg output and 190 × 500g packages. Costs are
              illustrative.
            </Notice>
          </div>
        </section>
      </div>
    </>
  );
}
