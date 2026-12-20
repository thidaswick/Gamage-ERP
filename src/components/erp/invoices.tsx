import { useState, useEffect } from "react";
import {
  Plus,
  Trash2,
  Printer,
  Copy,
  Eye,
  Search,
  Banknote,
  Pencil,
  ChevronLeft,
  FileText,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useDemo } from "@/lib/erp/store";
import { type Invoice, type InvoiceLine } from "@/lib/erp/data";
import { invoiceTotals, lkr, money } from "@/lib/erp/calculations";
import { colomboDate } from "@/lib/erp/search";
import { Status, Field, ExportButton, BrandLogo } from "./shared";
import { toast } from "sonner";
function nextInvoiceId(invoices: Invoice[]) {
  const year = colomboDate().slice(0, 4);
  const pattern = new RegExp(`^INV-${year}-(\\d+)$`);
  const highest = invoices.reduce((max, invoice) => {
    const match = pattern.exec(invoice.id);
    return match ? Math.max(max, Number(match[1])) : max;
  }, 0);
  return `INV-${year}-${String(highest + 1).padStart(3, "0")}`;
}

export function Invoices({ autoNew = false }: { autoNew?: boolean }) {
  const { data, update, t } = useDemo();
  const [editing, setEditing] = useState(false),
    [id, setId] = useState<string | null>(null),
    [lines, setLines] = useState<InvoiceLine[]>([
      { productId: "", quantity: 1, price: 0, discount: 0, tax: 0 },
    ]),
    [paid, setPaid] = useState(0),
    [preview, setPreview] = useState<Invoice | null>(null),
    [payment, setPayment] = useState<Invoice | null>(null),
    [search, setSearch] = useState(""),
    [status, setStatus] = useState("All statuses");
  useEffect(() => {
    setEditing(autoNew);
  }, [autoNew]);
  const total = invoiceTotals(lines, paid);
  const products = data.records["products"] ?? [],
    customers = data.records["customers"] ?? [];
  function patchLine(index: number, patch: Partial<InvoiceLine>) {
    setLines((current) => current.map((line, i) => (i === index ? { ...line, ...patch } : line)));
  }
  function start(inv?: Invoice) {
    setId(inv?.id ?? null);
    setLines(
      inv?.lines ?? [
        {
          productId: products[0]?.id ?? "",
          quantity: 1,
          price: products[0]?.price ?? 0,
          discount: 0,
          tax: 0,
        },
      ],
    );
    setPaid(inv?.paid ?? 0);
    setEditing(true);
  }
  function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const desired = String(form.get("intent") ?? "Unpaid");
    const customerId = String(form.get("customer"));
    if (!lines.length || lines.some((line) => !line.productId || line.quantity <= 0)) {
      toast.error("Add a product and a valid quantity");
      return;
    }
    if (paid > total.total) {
      toast.error("Paid amount cannot exceed invoice total");
      return;
    }
    const inv: Invoice = {
      id: id ?? nextInvoiceId(data.invoices),
      customerId,
      date: String(form.get("date")),
      due: String(form.get("due")),
      lines,
      paid,
      method: String(form.get("method")),
      notes: String(form.get("notes")),
      status:
        desired === "Draft"
          ? "Draft"
          : paid >= total.total
            ? "Paid"
            : paid > 0
              ? "Partially Paid"
              : "Unpaid",
    };
    const old = id ? data.invoices.find((i) => i.id === id) : null;
    const delta =
      inv.status === "Draft"
        ? 0
        : invoiceTotals(lines, paid).outstanding -
          (old && old.status !== "Draft" ? invoiceTotals(old.lines, old.paid).outstanding : 0);
    update(
      (d) => ({
        ...d,
        invoices: id ? d.invoices.map((i) => (i.id === id ? inv : i)) : [inv, ...d.invoices],
        records: {
          ...d.records,
          customers: (d.records["customers"] ?? []).map((c) =>
            c.id === customerId ? { ...c, amount: c.amount + delta } : c,
          ),
        },
      }),
      `Invoice ${inv.id} saved`,
    );
    setEditing(false);
    setPreview(inv);
  }
  const filtered = data.invoices.filter(
    (inv) =>
      (inv.id + " " + customers.find((c) => c.id === inv.customerId)?.name)
        .toLowerCase()
        .includes(search.toLowerCase()) &&
      (status === "All statuses" || inv.status === status),
  );
  return (
    <>
      {editing ? (
        <>
          <Button variant="ghost" onClick={() => setEditing(false)} className="mb-4">
            <ChevronLeft />
            Back to invoices
          </Button>
          <form onSubmit={save} className="panel invoice-editor">
            <div className="panel-header px-0 pt-0 pb-6">
              <div>
                <h2>{id ? "Edit invoice" : "New invoice"}</h2>
                <p>{id ?? "Invoice number generated on save"}</p>
              </div>
              <FileText className="text-primary" />
            </div>
            <div className="form-grid mb-6">
              <Field label="Customer">
                <select
                  name="customer"
                  required
                  defaultValue={
                    id ? data.invoices.find((i) => i.id === id)?.customerId : customers[0]?.id
                  }
                >
                  {customers.map((c) => (
                    <option value={c.id} key={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Payment terms">
                <select name="terms">
                  <option>Net 14 days</option>
                  <option>Net 30 days</option>
                  <option>Due on receipt</option>
                </select>
              </Field>
              <Field label="Invoice date">
                <input
                  type="date"
                  name="date"
                  required
                  defaultValue={id ? data.invoices.find((i) => i.id === id)?.date : colomboDate()}
                />
              </Field>
              <Field label="Due date">
                <input
                  type="date"
                  name="due"
                  required
                  defaultValue={id ? data.invoices.find((i) => i.id === id)?.due : colomboDate()}
                />
              </Field>
            </div>
            <div className="table-wrap">
              <table className="data-table invoice-lines">
                <thead>
                  <tr>
                    {["Product", "Quantity", "Unit price", "Discount %", "Tax %", "Total", ""].map(
                      (h) => (
                        <th key={h}>{t(h)}</th>
                      ),
                    )}
                  </tr>
                </thead>
                <tbody>
                  {lines.map((line, index) => (
                    <tr key={index}>
                      <td>
                        <select
                          className="product-select"
                          aria-label={`Product ${index + 1}`}
                          value={line.productId}
                          onChange={(e) => {
                            const p = products.find((v) => v.id === e.target.value);
                            patchLine(index, { productId: e.target.value, price: p?.price ?? 0 });
                          }}
                        >
                          {products.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <input
                          aria-label={`Quantity ${index + 1}`}
                          type="number"
                          min="1"
                          step="1"
                          required
                          value={line.quantity}
                          onChange={(e) => patchLine(index, { quantity: Number(e.target.value) })}
                        />
                      </td>
                      <td>
                        <input
                          aria-label={`Unit price ${index + 1}`}
                          type="number"
                          min="0"
                          step="0.01"
                          required
                          value={line.price}
                          onChange={(e) => patchLine(index, { price: Number(e.target.value) })}
                        />
                      </td>
                      <td>
                        <input
                          aria-label={`Discount ${index + 1}`}
                          type="number"
                          min="0"
                          max="100"
                          value={line.discount}
                          onChange={(e) => patchLine(index, { discount: Number(e.target.value) })}
                        />
                      </td>
                      <td>
                        <select
                          aria-label={`Tax ${index + 1}`}
                          value={line.tax}
                          onChange={(e) => patchLine(index, { tax: Number(e.target.value) })}
                        >
                          <option value="0">Exempt 0%</option>
                          <option value={data.taxRate}>Demo {data.taxRate}%</option>
                        </select>
                      </td>
                      <td>{money(invoiceTotals([line]).total)}</td>
                      <td>
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          aria-label={`Remove line ${index + 1}`}
                          disabled={lines.length === 1}
                          onClick={() => setLines(lines.filter((_, i) => i !== index))}
                        >
                          <Trash2 />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Button
              type="button"
              variant="outline"
              className="mt-4"
              onClick={() =>
                setLines([
                  ...lines,
                  {
                    productId: products[0]?.id ?? "",
                    quantity: 1,
                    price: products[0]?.price ?? 0,
                    discount: 0,
                    tax: 0,
                  },
                ])
              }
            >
              <Plus />
              Add line item
            </Button>
            <div className="invoice-bottom">
              <div className="form-grid">
                <Field label="Payment method">
                  <select
                    name="method"
                    defaultValue={id ? data.invoices.find((i) => i.id === id)?.method : "Credit"}
                  >
                    {["Cash", "Bank Transfer", "Credit", "Cheque", "Multiple"].map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </select>
                </Field>
                <Field label="Paid amount (LKR)">
                  <input
                    type="number"
                    min="0"
                    max={total.total}
                    step="0.01"
                    value={paid}
                    onChange={(e) => setPaid(Number(e.target.value))}
                  />
                </Field>
                <Field label="Additional notes" full>
                  <textarea
                    name="notes"
                    rows={3}
                    defaultValue={id ? data.invoices.find((i) => i.id === id)?.notes : ""}
                  />
                </Field>
              </div>
              <div>
                {[
                  ["Subtotal", total.subtotal],
                  ["Discount", total.discount],
                  ["Tax (illustrative)", total.tax],
                  ["Grand total", total.total],
                  ["Outstanding", total.outstanding],
                ].map(([label, value]) => (
                  <div
                    className={`result-line ${label === "Grand total" ? "total" : ""}`}
                    key={String(label)}
                  >
                    <span>{label}</span>
                    <strong>{lkr(Number(value))}</strong>
                  </div>
                ))}
              </div>
            </div>
            <div className="form-buttons">
              <Button
                type="submit"
                variant="outline"
                name="intent"
                value="Draft"
                onClick={(e) => {
                  const form = e.currentTarget.form;
                  if (form) {
                    let input = form.querySelector<HTMLInputElement>('input[name="intent"]');
                    if (!input) {
                      input = document.createElement("input");
                      input.type = "hidden";
                      input.name = "intent";
                      form.appendChild(input);
                    }
                    input.value = "Draft";
                  }
                }}
              >
                Save draft
              </Button>
              <Button
                type="submit"
                name="intent"
                value="Unpaid"
                onClick={(e) => {
                  const input =
                    e.currentTarget.form?.querySelector<HTMLInputElement>('input[name="intent"]');
                  if (input) input.value = "Unpaid";
                }}
              >
                Save invoice
              </Button>
            </div>
          </form>
        </>
      ) : (
        <>
          <div className="summary-grid">
            <div className="panel summary-stat">
              <small>Total invoiced</small>
              <strong>
                {lkr(data.invoices.reduce((a, i) => a + invoiceTotals(i.lines).total, 0))}
              </strong>
            </div>
            <div className="panel summary-stat">
              <small>Payments received</small>
              <strong>{lkr(data.invoices.reduce((a, i) => a + i.paid, 0))}</strong>
            </div>
            <div className="panel summary-stat">
              <small>Outstanding</small>
              <strong>
                {lkr(
                  data.invoices.reduce((a, i) => a + invoiceTotals(i.lines, i.paid).outstanding, 0),
                )}
              </strong>
            </div>
          </div>
          <section className="panel">
            <div className="toolbar">
              <div className="table-search">
                <Search />
                <input
                  aria-label="Search invoices"
                  placeholder="Search invoices or customers…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <div className="toolbar-right">
                <select
                  aria-label="Invoice status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                >
                  {[
                    "All statuses",
                    "Draft",
                    "Unpaid",
                    "Partially Paid",
                    "Paid",
                    "Overdue",
                    "Cancelled",
                  ].map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
                <ExportButton
                  name="invoices"
                  rows={filtered.map((inv) => ({
                    id: inv.id,
                    customer: customers.find((c) => c.id === inv.customerId)?.name ?? "",
                    date: inv.date,
                    total: invoiceTotals(inv.lines).total,
                    paid: inv.paid,
                    status: inv.status,
                  }))}
                />
                <Button onClick={() => start()}>
                  <Plus />
                  {t("Create Invoice")}
                </Button>
              </div>
            </div>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    {["Invoice", "Customer", "Date", "Amount", "Paid", "Status", "Actions"].map(
                      (h) => (
                        <th key={h}>{t(h)}</th>
                      ),
                    )}
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((inv) => (
                    <tr key={inv.id}>
                      <td className="text-primary font-semibold">{inv.id}</td>
                      <td>{customers.find((c) => c.id === inv.customerId)?.name}</td>
                      <td>{inv.date}</td>
                      <td>{lkr(invoiceTotals(inv.lines).total)}</td>
                      <td>{money(inv.paid)}</td>
                      <td>
                        <Status value={inv.status} />
                      </td>
                      <td>
                        <div className="flex gap-1">
                          <Button
                            size="icon"
                            variant="ghost"
                            aria-label={`View ${inv.id}`}
                            title="View invoice"
                            onClick={() => setPreview(inv)}
                          >
                            <Eye />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            aria-label={`Payment ${inv.id}`}
                            title="Record payment"
                            disabled={inv.status === "Paid" || inv.status === "Draft"}
                            onClick={() => setPayment(inv)}
                          >
                            <Banknote />
                          </Button>
                          {inv.status === "Draft" && (
                            <Button
                              size="icon"
                              variant="ghost"
                              title="Edit draft"
                              onClick={() => start(inv)}
                            >
                              <Pencil />
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!filtered.length && <div className="empty-state">No invoices found.</div>}
            </div>
          </section>
        </>
      )}
      <Dialog open={Boolean(preview)} onOpenChange={() => setPreview(null)}>
        <DialogContent className="max-w-3xl">
          <DialogTitle className="no-print">Invoice preview</DialogTitle>
          <DialogDescription className="no-print">
            A4 invoice · Print or save as PDF using your browser.
          </DialogDescription>
          {preview && (
            <>
              <div className="modal-body">
                <InvoicePrint invoice={preview} />
              </div>
              <div className="form-buttons no-print">
                <Button
                  variant="outline"
                  onClick={() => {
                    setPreview(null);
                    start({ ...preview, id: "", paid: 0, status: "Draft" });
                    setId(null);
                  }}
                >
                  <Copy />
                  Duplicate
                </Button>
                <Button onClick={() => window.print()}>
                  <Printer />
                  Print / Save PDF
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
      <Dialog open={Boolean(payment)} onOpenChange={() => setPayment(null)}>
        <DialogContent>
          <DialogTitle>Record invoice payment</DialogTitle>
          <DialogDescription>
            {payment?.id} · Outstanding{" "}
            {lkr(payment ? invoiceTotals(payment.lines, payment.paid).outstanding : 0)}
          </DialogDescription>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!payment) return;
              const form = new FormData(e.currentTarget);
              const amount = Number(form.get("amount"));
              const due = invoiceTotals(payment.lines, payment.paid).outstanding;
              if (amount > due) {
                toast.error("Payment exceeds outstanding balance");
                return;
              }
              update(
                (d) => ({
                  ...d,
                  invoices: d.invoices.map((i) =>
                    i.id === payment.id
                      ? {
                          ...i,
                          paid: i.paid + amount,
                          method: String(form.get("method")),
                          status: amount === due ? "Paid" : "Partially Paid",
                        }
                      : i,
                  ),
                  records: {
                    ...d.records,
                    customers: (d.records["customers"] ?? []).map((c) =>
                      c.id === payment.customerId ? { ...c, amount: c.amount - amount } : c,
                    ),
                  },
                }),
                "Invoice payment recorded",
              );
              setPayment(null);
            }}
          >
            <Field label="Amount (LKR)">
              <input
                type="number"
                name="amount"
                min="0.01"
                step="0.01"
                max={payment ? invoiceTotals(payment.lines, payment.paid).outstanding : 0}
                required
              />
            </Field>
            <Field label="Payment method">
              <select name="method">
                <option>Cash</option>
                <option>Bank Transfer</option>
                <option>Cheque</option>
              </select>
            </Field>
            <div className="form-buttons">
              <Button type="submit">Record payment</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
export function InvoicePrint({ invoice }: { invoice: Invoice }) {
  const { data } = useDemo();
  const customer = data.records["customers"]?.find((c) => c.id === invoice.customerId);
  const totals = invoiceTotals(invoice.lines, invoice.paid);
  return (
    <div className="invoice-preview">
      <div className="invoice-preview-header">
        <div>
          <div className="flex items-center gap-3">
            <BrandLogo />
            <h2>{data.company}</h2>
          </div>
          <small>GPRW · Spice & Rice Processing</small>
          <small>Matara, Sri Lanka · Fictional demo address</small>
        </div>
        <div className="text-right">
          <h2>INVOICE</h2>
          <small>{invoice.id}</small>
          <Status value={invoice.status} />
        </div>
      </div>
      <div className="invoice-address">
        <div>
          Bill to
          <br />
          <strong>{customer?.name}</strong>
          <br />
          {customer?.email}
          <br />
          {customer?.contact}
        </div>
        <div>
          Invoice date: {invoice.date}
          <br />
          Due date: {invoice.due}
          <br />
          Payment: {invoice.method}
        </div>
      </div>
      <table className="data-table">
        <thead>
          <tr>
            <th>Product</th>
            <th>Qty</th>
            <th>Unit price</th>
            <th>Total (LKR)</th>
          </tr>
        </thead>
        <tbody>
          {invoice.lines.map((line, i) => (
            <tr key={i}>
              <td>{data.records["products"]?.find((p) => p.id === line.productId)?.name}</td>
              <td>{line.quantity}</td>
              <td>{money(line.price)}</td>
              <td>{money(invoiceTotals([line]).total)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="ml-auto max-w-xs mt-5">
        {[
          ["Subtotal", totals.subtotal],
          ["Discount", totals.discount],
          ["Tax", totals.tax],
          ["Grand total", totals.total],
          ["Paid", invoice.paid],
          ["Outstanding", totals.outstanding],
        ].map(([label, value]) => (
          <div
            className={`result-line ${label === "Grand total" ? "total" : ""}`}
            key={String(label)}
          >
            <span>{label}</span>
            <strong>{lkr(Number(value))}</strong>
          </div>
        ))}
      </div>
      <p className="text-xs text-muted-foreground mt-8">
        {invoice.notes || "Thank you for your business."}
      </p>
      <p className="text-xs text-muted-foreground mt-4">
        Illustrative invoice · Not a legal tax document.
      </p>
    </div>
  );
}
