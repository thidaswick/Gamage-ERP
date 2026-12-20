import { useState, useEffect } from "react";
import {
  Plus,
  Search,
  LayoutGrid,
  List,
  ArrowUpDown,
  MoreHorizontal,
  Eye,
  Pencil,
  Archive,
  ChevronLeft,
  ChevronRight,
  Truck,
  ArrowLeftRight,
  Banknote,
  Download,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import { useDemo } from "@/lib/erp/store";
import { type RecordRow, modules } from "@/lib/erp/data";
import { lkr, money, invoiceTotals } from "@/lib/erp/calculations";
import { calculatePurchase } from "@/lib/erp/purchases";
import {
  paymentBelongsToSupplier,
  purchaseOutstanding,
  recordSupplierPayment,
  supplierPayments,
} from "@/lib/erp/payments";
import {
  adjustmentMovement,
  applyStockMovement,
  movementUnit,
  stockCollections,
  stockUnit,
  type StockCollection,
} from "@/lib/erp/inventory";
import { colomboDate, matchesSearch, nextSequentialId, phonesMatch } from "@/lib/erp/search";
import { ExportButton, Field, Status, ProductArt, Notice, exportCsv } from "./shared";
import { toast } from "sonner";

const detailLabels: Record<string, string> = {
  category: "Category",
  email: "Email",
  contact: "Telephone",
  amount: "Balance",
  quantity: "Quantity",
  status: "Status",
  date: "Date",
  price: "Price",
  minimum: "Minimum stock",
  warehouse: "Warehouse",
  batch: "Batch or lot number",
  expiry: "Expiry",
  address: "Address",
  documentName: "Supporting document",
  paymentTerms: "Payment terms",
  creditLimit: "Credit limit",
  partyType: "Party type",
  unit: "Unit",
  supplierId: "Supplier",
  purchaseId: "Purchase",
  paymentSource: "Payment source",
  sourceModule: "Source module",
};
export function RecordManager({ module, autoNew = false }: { module: string; autoNew?: boolean }) {
  const { data, update, t } = useDemo();
  const [query, setQuery] = useState(""),
    [category, setCategory] = useState("All categories"),
    [status, setStatus] = useState("All statuses"),
    [page, setPage] = useState(1),
    [sort, setSort] = useState(false),
    [grid, setGrid] = useState(false),
    [edit, setEdit] = useState<RecordRow | null>(null),
    [open, setOpen] = useState(false),
    [view, setView] = useState<RecordRow | null>(null),
    [archive, setArchive] = useState<RecordRow | null>(null),
    [stock, setStock] = useState(false),
    [payment, setPayment] = useState<RecordRow | null>(null),
    [receipt, setReceipt] = useState<RecordRow | null>(null);
  const aliases: Record<string, string> = {
    inventory: "products",
    "finished-products": "products",
    "batch-tracking": "products",
    receivables: "customers",
    payables: "suppliers",
    "customer-payments": "customers",
    attendance: "employees",
    payroll: "employees",
    "production-planning": "work-orders",
    "production-costing": "work-orders",
    wastage: "work-orders",
    "supplier-bills": "purchase-orders",
    "goods-received": "purchase-orders",
    "sales-orders": "quotations",
    "stock-adjustments": "stock-movements",
  };
  const key = aliases[module] ?? module;
  const rows = key === "supplier-payments" ? supplierPayments(data) : (data.records[key] ?? []);
  const isProduct = key === "products",
    isPerson = key === "customers" || key === "suppliers" || key === "employees",
    isStock =
      module === "inventory" ||
      module === "stock-movements" ||
      module === "stock-adjustments" ||
      module === "raw-materials" ||
      module === "packaging",
    isPurchase = key === "purchase-orders";
  const isInventoryQuantity = ["products", "raw-materials", "packaging"].includes(key);
  const isMovementHistory = key === "stock-movements";
  const isPaymentLedger = key === "supplier-payments";
  const [paymentSupplierId, setPaymentSupplierId] = useState("");
  const [paymentPurchaseId, setPaymentPurchaseId] = useState("");
  const [documentName, setDocumentName] = useState("");
  const stockItems = stockCollections.flatMap((collection) =>
    (data.records[collection] ?? [])
      .filter((item) => item.status !== "Archived")
      .map((item) => ({ collection, item })),
  );
  useEffect(() => {
    setOpen(autoNew && !isMovementHistory && !isPaymentLedger);
    setEdit(null);
    setDocumentName("");
  }, [autoNew, module, isMovementHistory, isPaymentLedger]);
  const filtered = rows
    .filter(
      (r) =>
        matchesSearch(
          query,
          [r.name, r.id, r.email, r.contact, r.batch, r.category, r.supplierId, r.purchaseId],
          r.contact,
        ) &&
        (category === "All categories" || r.category === category) &&
        (status === "All statuses" ? r.status !== "Archived" : r.status === status),
    )
    .sort((a, b) => (sort ? b.name.localeCompare(a.name) : a.name.localeCompare(b.name)));
  const visible = filtered.slice((page - 1) * 6, page * 6);
  const prefix =
    key === "products"
      ? "GPRW"
      : key === "customers"
        ? "CUS"
        : key === "suppliers"
          ? "SUP"
          : key === "employees"
            ? "EMP"
            : key === "purchase-orders"
              ? "PO"
              : key === "work-orders"
                ? "WO"
                : key.slice(0, 3).toUpperCase();
  function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const number = (name: string) => Number(form.get(name) ?? 0);
    const text = (name: string) => String(form.get(name) ?? "");
    const uploaded = form.get("documentName");
    const fileName = uploaded instanceof File && uploaded.name ? uploaded.name : "";
    const id =
      edit?.id ??
      (isPerson
        ? nextSequentialId(
            prefix,
            rows.map((row) => row.id),
          )
        : `${prefix}-${String(Date.now()).slice(-6)}`);
    const record: RecordRow = {
      ...edit,
      id,
      name: text("name").trim(),
      category: text("category"),
      email: form.has("email") ? text("email") : (edit?.email ?? ""),
      contact: form.has("contact") ? text("contact") : (edit?.contact ?? ""),
      amount: number("amount"),
      quantity: form.has("quantity") ? number("quantity") : (edit?.quantity ?? 0),
      status: text("status") || "Active",
      date: text("date") || colomboDate(),
      notes: text("notes"),
      price: form.has("price") ? number("price") : number("amount"),
      minimum: form.has("minimum") ? number("minimum") : (edit?.minimum ?? 50),
      warehouse: form.has("warehouse") ? text("warehouse") : (edit?.warehouse ?? "Main Warehouse"),
      batch: form.has("batch") ? text("batch") : (edit?.batch ?? "BTH-2026-NEW"),
      expiry: form.has("expiry") ? text("expiry") : (edit?.expiry ?? "2027-06-30"),
      address: form.has("address") ? text("address") : (edit?.address ?? ""),
      documentName: fileName || edit?.documentName || "",
      ...(isPerson
        ? {
            paymentTerms: text("terms"),
            creditLimit: number("limit"),
            partyType: text("type"),
          }
        : {}),
      ...(isInventoryQuantity ? { unit: stockUnit(key, edit ?? {}) } : {}),
    };
    if (!record.name) {
      toast.error(t("Enter a name"));
      return;
    }
    if (
      !Number.isFinite(record.quantity) ||
      record.quantity < 0 ||
      !Number.isFinite(record.amount) ||
      record.amount < 0
    ) {
      toast.error(t("Quantity and amount cannot be negative."));
      return;
    }
    if (
      isPerson &&
      record.creditLimit !== undefined &&
      (!Number.isFinite(record.creditLimit) || record.creditLimit < 0)
    ) {
      toast.error(t("Credit limit cannot be negative."));
      return;
    }
    const duplicate =
      isPerson &&
      rows.some(
        (row) =>
          row.id !== edit?.id &&
          (row.name.trim().toLowerCase() === record.name.trim().toLowerCase() ||
            (record.contact.trim() !== "" && phonesMatch(row.contact, record.contact))),
      );
    if (duplicate) {
      toast.error(t("A record with this name or telephone number already exists"));
      return;
    }
    if (isMovementHistory) {
      toast.error(t("Stock movement history cannot be edited."));
      return;
    }
    const quantityChanged = Boolean(
      edit && isInventoryQuantity && edit.quantity !== record.quantity,
    );
    update((d) => ({
      ...d,
      records: {
        ...d.records,
        [key]: edit
          ? (d.records[key] ?? []).map((r) => (r.id === edit.id ? record : r))
          : [record, ...(d.records[key] ?? [])],
        ...((quantityChanged && edit) || (!edit && isInventoryQuantity && record.quantity > 0)
          ? {
              "stock-movements": [
                {
                  ...adjustmentMovement(
                    record,
                    key,
                    edit?.quantity ?? 0,
                    record.quantity,
                    (d.records["stock-movements"] ?? []).length + 1,
                  ),
                  ...(!edit
                    ? {
                        category: "Stock In",
                        notes: `Opening quantity ${record.quantity} ${stockUnit(key, record)} for new stock record ${record.id}.`,
                      }
                    : {}),
                },
                ...(d.records["stock-movements"] ?? []),
              ],
            }
          : {}),
      },
    }));
    setOpen(false);
    setEdit(null);
  }
  function moveStock(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const [collection, ...idParts] = String(form.get("product")).split(":");
    const itemId = idParts.join(":");
    if (!stockCollections.includes(collection as StockCollection)) {
      toast.error(t("Select a stock item."));
      return;
    }
    try {
      const input = {
        collection: collection as StockCollection,
        itemId,
        type: String(form.get("type")),
        quantity: Number(form.get("quantity")),
        warehouse: String(form.get("warehouse")),
        notes: String(form.get("notes") ?? ""),
      };
      applyStockMovement(data, input);
      update((d) => applyStockMovement(d, input), "Stock movement recorded");
      setStock(false);
    } catch (error) {
      toast.error(t(error instanceof Error ? error.message : "Stock movement could not be saved"));
    }
  }
  const headings = isProduct
    ? ["Product", "Category", "Price", "Quantity", "Status"]
    : isPerson
      ? ["Name", "Category", "Contact", "Amount", "Status"]
      : ["Name", "Category", "Quantity", "Amount", "Status"];
  return (
    <>
      <div className="summary-grid">
        <div className="panel summary-stat">
          <small>
            {t("Total")} {t(modules[module]?.title ?? "Records")}
          </small>
          <strong>{rows.filter((r) => r.status !== "Archived").length}</strong>
        </div>
        <div className="panel summary-stat">
          <small>
            {t(isProduct ? "Inventory value" : isPerson ? "Total balance" : "Total value")}
          </small>
          <strong>
            {lkr(rows.reduce((a, r) => a + (isProduct ? r.price * r.quantity : r.amount), 0))}
          </strong>
        </div>
        <div className="panel summary-stat">
          <small>{t(isProduct ? "Low stock items" : "Active records")}</small>
          <strong>
            {
              rows.filter((r) =>
                isProduct
                  ? r.quantity < r.minimum
                  : r.status === "Active" || r.status === "In Progress",
              ).length
            }
          </strong>
        </div>
      </div>
      {["payroll", "ledger", "balance-sheet", "profit-loss", "cash-flow"].includes(module) && (
        <Notice>
          Prototype accounting demonstration. Payroll and statutory rates must be validated before
          production use.
        </Notice>
      )}
      <section className="panel">
        <div className="toolbar">
          <div className="table-search">
            <Search />
            <input
              aria-label="Search records"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder={isPerson ? t("Name, phone or reference…") : t("Search records…")}
            />
          </div>
          <div className="toolbar-right">
            <select
              aria-label="Filter category"
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setPage(1);
              }}
            >
              <option value="All categories">{t("All categories")}</option>
              {[...new Set(rows.map((r) => r.category))].map((c) => (
                <option key={c} value={c}>
                  {t(c)}
                </option>
              ))}
            </select>
            <select
              aria-label="Filter status"
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
            >
              <option value="All statuses">{t("All statuses")}</option>
              {[...new Set(rows.map((r) => r.status))].map((c) => (
                <option key={c} value={c}>
                  {t(c)}
                </option>
              ))}
            </select>
            {isProduct && (
              <Button
                variant="ghost"
                size="icon"
                title="Switch product view"
                aria-label="Switch product view"
                onClick={() => setGrid(!grid)}
              >
                {grid ? <List /> : <LayoutGrid />}
              </Button>
            )}
            <ExportButton name={module} rows={filtered} />
          </div>
        </div>
        <div className="flex gap-2 px-5 pb-4 flex-wrap no-print">
          {isPaymentLedger ? (
            <Button
              onClick={() => {
                const supplier = (data.records["suppliers"] ?? []).find(
                  (item) => item.status !== "Archived",
                );
                setPaymentSupplierId(supplier?.id ?? "");
                setPaymentPurchaseId("");
                setPayment(supplier ?? null);
              }}
            >
              <Banknote />
              {t("Record payment")}
            </Button>
          ) : (
            !isMovementHistory && (
              <Button
                onClick={() => {
                  setEdit(null);
                  setDocumentName("");
                  setOpen(true);
                }}
              >
                <Plus />
                {key === "customers"
                  ? t("Register Customer")
                  : key === "suppliers"
                    ? t("Register Supplier")
                    : t("New record")}
              </Button>
            )
          )}
          {isStock && (
            <Button variant="outline" onClick={() => setStock(true)}>
              <ArrowLeftRight />
              {t("Stock movement")}
            </Button>
          )}
        </div>
        {grid && isProduct ? (
          <div className="product-grid">
            {visible.map((r) => (
              <article className="product-card" key={r.id}>
                <Status value={r.status} />
                <ProductArt rice={r.category === "Rice"} />
                <h3>{r.name}</h3>
                <small>
                  {r.id} · {r.quantity} {t(stockUnit("products", r))}
                </small>
                <div className="product-card-bottom">
                  <strong>{lkr(r.price)}</strong>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`View ${r.name}`}
                    onClick={() => setView(r)}
                  >
                    <Eye />
                  </Button>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  {headings.map((h, i) => (
                    <th key={h}>
                      {i === 0 ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="p-0 h-auto text-xs"
                          onClick={() => setSort(!sort)}
                        >
                          {t(h)}
                          <ArrowUpDown />
                        </Button>
                      ) : (
                        t(h)
                      )}
                    </th>
                  ))}
                  <th>{t("Actions")}</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <div className="flex gap-3 items-center">
                        {isProduct ? (
                          <ProductArt rice={r.category === "Rice"} />
                        ) : isPerson ? (
                          <div className="avatar">
                            {r.name
                              .split(" ")
                              .slice(0, 2)
                              .map((v) => v[0])
                              .join("")}
                          </div>
                        ) : null}
                        <div>
                          <Button
                            variant="link"
                            className="record-name p-0 h-auto text-xs"
                            onClick={() => setView(r)}
                          >
                            {r.name}
                          </Button>
                          <small>
                            {r.id}
                            {isPaymentLedger && r.purchaseId ? ` · ${r.purchaseId}` : ""}
                            {isMovementHistory
                              ? ` · ${r.date}${r.batch ? ` · ${r.batch}` : ""}`
                              : ""}
                          </small>
                        </div>
                      </div>
                    </td>
                    <td>{t(r.category)}</td>
                    <td>
                      {isProduct ? (
                        lkr(r.price)
                      ) : isPerson ? (
                        <>
                          {r.contact}
                          <small>{r.email}</small>
                        </>
                      ) : (
                        <>
                          {r.quantity}{" "}
                          {isInventoryQuantity
                            ? t(stockUnit(key, r))
                            : isMovementHistory
                              ? t(movementUnit(r, data))
                              : ""}
                          {key === "raw-materials" && <small>{r.batch}</small>}
                        </>
                      )}
                    </td>
                    <td>
                      {isProduct ? (
                        <>
                          {r.quantity} {t(stockUnit("products", r))}
                          <small>
                            {t("Min.")} {r.minimum} {t(stockUnit("products", r))}
                          </small>
                        </>
                      ) : (
                        lkr(r.amount)
                      )}
                    </td>
                    <td>
                      <Status value={r.status} />
                    </td>
                    <td>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" aria-label={`Actions for ${r.name}`}>
                            <MoreHorizontal />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => setView(r)}>
                            <Eye />
                            View details
                          </DropdownMenuItem>
                          {!isMovementHistory && !isPaymentLedger && (
                            <DropdownMenuItem
                              onClick={() => {
                                setEdit(r);
                                setDocumentName(r.documentName);
                                setOpen(true);
                              }}
                            >
                              <Pencil />
                              {t("Edit")}
                            </DropdownMenuItem>
                          )}
                          {(key === "customers" || key === "suppliers") && (
                            <DropdownMenuItem
                              onClick={() => {
                                setPaymentSupplierId(r.id);
                                setPaymentPurchaseId("");
                                setPayment(r);
                              }}
                            >
                              <Banknote />
                              Record payment
                            </DropdownMenuItem>
                          )}
                          {isPurchase && (
                            <DropdownMenuItem
                              disabled={r.status === "Received"}
                              onClick={() => setReceipt(r)}
                            >
                              <Truck />
                              Receive goods
                            </DropdownMenuItem>
                          )}
                          {!isMovementHistory && !isPaymentLedger && (
                            <DropdownMenuItem onClick={() => setArchive(r)}>
                              <Archive />
                              {t("Archive")}
                            </DropdownMenuItem>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!visible.length && (
              <div className="empty-state">{t("No records match your filters.")}</div>
            )}
          </div>
        )}
        <div className="table-pagination">
          <span>
            {t("Showing")} {filtered.length ? (page - 1) * 6 + 1 : 0}–
            {Math.min(page * 6, filtered.length)} {t("of")} {filtered.length} {t("records")}
          </span>
          <div>
            <Button
              variant="outline"
              size="icon"
              aria-label="Previous page"
              disabled={page === 1}
              onClick={() => setPage(page - 1)}
            >
              <ChevronLeft />
            </Button>
            <span>
              {t("Page")} {page}
            </span>
            <Button
              variant="outline"
              size="icon"
              aria-label="Next page"
              disabled={page * 6 >= filtered.length}
              onClick={() => setPage(page + 1)}
            >
              <ChevronRight />
            </Button>
          </div>
        </div>
      </section>
      {module === "inventory" && (
        <div className="lower-row mt-5">
          {(["raw-materials", "packaging"] as const).map((collection) => (
            <section className="panel" key={collection}>
              <div className="panel-header">
                <div>
                  <h2>
                    {t(collection === "raw-materials" ? "Batch Inventory" : "Packaging Materials")}
                  </h2>
                  <p>
                    {collection === "raw-materials"
                      ? t("Physical stock in KG, separate from payable purchase weight")
                      : t("Packaging stock in package counts")}
                  </p>
                </div>
              </div>
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>{t("Name")}</th>
                      <th>{t("Batch or lot number")}</th>
                      <th>{t("Quantity")}</th>
                      <th>{t("Status")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(data.records[collection] ?? [])
                      .filter((item) => item.status !== "Archived")
                      .map((item) => (
                        <tr key={item.id}>
                          <td>
                            <strong>{item.name}</strong>
                            <small>{item.id}</small>
                          </td>
                          <td>{item.batch}</td>
                          <td>
                            {money(item.quantity)} {t(stockUnit(collection, item))}
                          </td>
                          <td>
                            <Status value={item.status} />
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </section>
          ))}
        </div>
      )}
      <Dialog
        open={open}
        onOpenChange={(v) => {
          setOpen(v);
          if (!v) setEdit(null);
        }}
      >
        <DialogContent className="max-w-2xl">
          <DialogTitle>
            {edit
              ? `${t("Edit")} ${t(modules[module]?.title ?? "record")}`
              : key === "customers"
                ? t("Register Customer")
                : key === "suppliers"
                  ? t("Register Supplier")
                  : `${t("New")} ${t(modules[module]?.title ?? "record")}`}
          </DialogTitle>
          <DialogDescription>
            {t("Demo record")} · {edit?.id ?? t("ID generated automatically")}
          </DialogDescription>
          <form onSubmit={save} className="modal-body">
            <div className="form-grid">
              <Field label="Name">
                <input name="name" required defaultValue={edit?.name} />
              </Field>
              <Field label={key === "customers" ? "Customer classification" : "Category"}>
                {key === "customers" ? (
                  <select
                    name="category"
                    defaultValue={
                      ["Local", "Export", "Both"].includes(edit?.category ?? "")
                        ? edit?.category
                        : "Local"
                    }
                  >
                    <option value="Local">{t("Local")}</option>
                    <option value="Export">{t("Export")}</option>
                    <option value="Both">{t("Both")}</option>
                  </select>
                ) : (
                  <input
                    name="category"
                    required
                    defaultValue={
                      edit?.category ?? (isProduct ? "Spices" : isPerson ? "Business" : "General")
                    }
                  />
                )}
              </Field>
              {isPerson && (
                <>
                  <Field label="Email">
                    <input name="email" type="email" defaultValue={edit?.email} />
                  </Field>
                  <Field label="Contact">
                    <input name="contact" defaultValue={edit?.contact} required />
                  </Field>
                  <Field
                    label={
                      key === "employees"
                        ? "Designation"
                        : key === "suppliers"
                          ? "Supplier type"
                          : "Customer type"
                    }
                  >
                    <select
                      name="type"
                      defaultValue={
                        edit?.partyType ?? (key === "employees" ? "Permanent" : "Business")
                      }
                    >
                      {(key === "employees"
                        ? ["Permanent", "Contract", "Business", "Individual"]
                        : ["Business", "Individual"]
                      ).map((type) => (
                        <option key={type} value={type}>
                          {t(type)}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Address">
                    <input name="address" defaultValue={edit?.address ?? "Matara, Sri Lanka"} />
                  </Field>
                  <Field label="Supporting document">
                    <input
                      name="documentName"
                      type="file"
                      accept="image/*,.pdf"
                      onChange={(event) =>
                        setDocumentName(event.target.files?.[0]?.name ?? edit?.documentName ?? "")
                      }
                    />
                    {documentName && (
                      <small>
                        {t("Demo attachment name")}: {documentName}.{" "}
                        {t("File storage is not connected.")}
                      </small>
                    )}
                  </Field>
                  <Field label="Payment terms">
                    <select name="terms" defaultValue={edit?.paymentTerms ?? "Net 30"}>
                      {["Net 14", "Net 30", "Cash on delivery"].map((term) => (
                        <option key={term} value={term}>
                          {t(term)}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Credit limit">
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      name="limit"
                      defaultValue={edit?.creditLimit ?? 150000}
                    />
                  </Field>
                </>
              )}
              <Field
                label={
                  isProduct
                    ? "Wholesale price (LKR)"
                    : key === "employees"
                      ? "Basic salary (LKR)"
                      : "Opening balance / Amount (LKR)"
                }
              >
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  name="amount"
                  defaultValue={edit?.amount ?? 0}
                />
              </Field>
              {isProduct && (
                <Field label="Retail price (LKR)">
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    name="price"
                    defaultValue={edit?.price ?? 0}
                  />
                </Field>
              )}
              {!isPerson && (
                <Field label="Quantity">
                  <input
                    name="quantity"
                    type="number"
                    min="0"
                    step="0.001"
                    defaultValue={edit?.quantity ?? 0}
                  />
                </Field>
              )}
              <Field label="Status">
                <select
                  name="status"
                  defaultValue={edit?.status ?? (isPurchase ? "Ordered" : "Active")}
                >
                  {(isPerson
                    ? ["Active", "Archived"]
                    : [
                        "Active",
                        "In Stock",
                        "Low Stock",
                        "Pending",
                        "Ordered",
                        "Planned",
                        "In Progress",
                        "Quality Inspection",
                        "Completed",
                        "Paid",
                        "Pass",
                        "Fail",
                        "Archived",
                      ]
                  )
                    .concat(
                      edit?.status && isPerson && !["Active", "Archived"].includes(edit.status)
                        ? [edit.status]
                        : [],
                    )
                    .map((s) => (
                      <option key={s} value={s}>
                        {t(s)}
                      </option>
                    ))}
                </select>
              </Field>
              <Field label="Date">
                <input type="date" name="date" defaultValue={edit?.date ?? colomboDate()} />
              </Field>
              {isInventoryQuantity && (
                <Field label="Unit">
                  <input value={stockUnit(key, edit ?? {})} readOnly />
                </Field>
              )}
              {key === "raw-materials" && (
                <Field label="Batch or lot number">
                  <input name="batch" defaultValue={edit?.batch} />
                </Field>
              )}
              {isProduct && (
                <>
                  <Field label="Minimum stock">
                    <input
                      name="minimum"
                      type="number"
                      min="0"
                      defaultValue={edit?.minimum ?? 50}
                    />
                  </Field>
                  <Field label="Warehouse">
                    <input name="warehouse" defaultValue={edit?.warehouse ?? "Main Warehouse"} />
                  </Field>
                  <Field label="Batch number">
                    <input name="batch" defaultValue={edit?.batch} />
                  </Field>
                  <Field label="Expiry date">
                    <input name="expiry" type="date" defaultValue={edit?.expiry ?? "2027-06-30"} />
                  </Field>
                </>
              )}
              <Field label="Notes" full>
                <textarea name="notes" defaultValue={edit?.notes} rows={2} />
              </Field>
            </div>
            <div className="form-buttons">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                {t("Cancel")}
              </Button>
              <Button type="submit">{t("Save")}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
      <Dialog open={Boolean(view)} onOpenChange={() => setView(null)}>
        <DialogContent className="max-w-2xl">
          <DialogTitle>{view?.name}</DialogTitle>
          <DialogDescription>
            {view?.id} · {t("Demo record details")}
          </DialogDescription>
          {view && (
            <div className="modal-body">
              <div className="record-detail">
                {Object.entries(view)
                  .filter(
                    ([k, v]) =>
                      !["name", "id", "notes"].includes(k) &&
                      v !== "" &&
                      v !== undefined &&
                      !(
                        isPerson &&
                        [
                          "quantity",
                          "price",
                          "minimum",
                          "warehouse",
                          "batch",
                          "expiry",
                          "unit",
                        ].includes(k)
                      ),
                  )
                  .map(([k, v]) => (
                    <div key={k}>
                      <small>{t(detailLabels[k] ?? k)}</small>
                      {["amount", "price", "creditLimit"].includes(k) && typeof v === "number"
                        ? lkr(v)
                        : t(String(v))}
                    </div>
                  ))}
              </div>
              {key === "suppliers" && (
                <>
                  <h3 className="mt-6 mb-3">{t("Agricultural Purchase History")}</h3>
                  {data.purchases
                    .filter((purchase) => purchase.supplierId === view.id)
                    .map((purchase) => (
                      <div className="result-line" key={purchase.id}>
                        <span>
                          {purchase.id} · {t(purchase.purchaseType)} · {purchase.batch}
                          <Status value={purchase.status} />
                        </span>
                        <strong>
                          {lkr(calculatePurchase(purchase).totalPurchaseAmount)} ·{" "}
                          {t("Outstanding")} {lkr(purchaseOutstanding(data, purchase))}
                        </strong>
                      </div>
                    ))}
                  {!data.purchases.some((purchase) => purchase.supplierId === view.id) && (
                    <p className="text-xs text-muted-foreground">
                      {t("No agricultural purchases for this supplier.")}
                    </p>
                  )}
                  <h3 className="mt-6 mb-3">{t("Payment History")}</h3>
                  {supplierPayments(data)
                    .filter((row) => paymentBelongsToSupplier(row, view))
                    .map((row) => (
                      <div className="result-line" key={row.id}>
                        <span>
                          {row.id} · {row.date}
                          {row.purchaseId ? ` · ${row.purchaseId}` : ""}
                          <Status value={row.status} />
                        </span>
                        <strong>{lkr(row.amount)}</strong>
                      </div>
                    ))}
                  {!supplierPayments(data).some((row) => paymentBelongsToSupplier(row, view)) && (
                    <p className="text-xs text-muted-foreground">
                      {t("No payments recorded for this supplier.")}
                    </p>
                  )}
                  <div className="result-line">
                    <span>{t("Supplier Outstanding")}</span>
                    <strong>{lkr(view.amount)}</strong>
                  </div>
                </>
              )}
              {key === "customers" && (
                <>
                  <h3 className="mt-6 mb-3">{t("Invoice & Payment History")}</h3>
                  {data.invoices
                    .filter((inv) => inv.customerId === view.id)
                    .map((inv) => (
                      <div className="result-line" key={inv.id}>
                        <span>
                          {inv.id}
                          <Status value={inv.status} />
                        </span>
                        <strong>
                          {lkr(invoiceTotals(inv.lines).total)} · {t("Paid")} {lkr(inv.paid)}
                        </strong>
                      </div>
                    ))}
                </>
              )}
              <div className="form-buttons">
                <Button variant="outline" onClick={() => exportCsv("statement", [view])}>
                  <Download />
                  {t("Statement CSV")}
                </Button>
                {!isMovementHistory && !isPaymentLedger && (
                  <Button
                    onClick={() => {
                      setEdit(view);
                      setDocumentName(view.documentName);
                      setView(null);
                      setOpen(true);
                    }}
                  >
                    <Pencil />
                    {t("Edit record")}
                  </Button>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
      <Dialog open={Boolean(archive)} onOpenChange={() => setArchive(null)}>
        <DialogContent>
          <DialogTitle>Archive {archive?.name}?</DialogTitle>
          <DialogDescription>
            The record will remain in your demo history. Filter by Archived to find it.
          </DialogDescription>
          <div className="form-buttons">
            <Button variant="outline" onClick={() => setArchive(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                if (!archive) return;
                update(
                  (d) => ({
                    ...d,
                    records: {
                      ...d.records,
                      [key]: (d.records[key] ?? []).map((r) =>
                        r.id === archive.id ? { ...r, status: "Archived" } : r,
                      ),
                    },
                  }),
                  "Record archived",
                );
                setArchive(null);
              }}
            >
              Archive record
            </Button>
          </div>
        </DialogContent>
      </Dialog>
      <Dialog open={stock} onOpenChange={setStock}>
        <DialogContent>
          <DialogTitle>{t("Record stock movement")}</DialogTitle>
          <DialogDescription>
            {t(
              "Stock quantities update immediately and the movement is added to stock movement history.",
            )}
          </DialogDescription>
          <form onSubmit={moveStock}>
            <div className="form-grid">
              <Field label="Stock item" full>
                <select
                  name="product"
                  defaultValue={`${key === "raw-materials" || key === "packaging" ? key : "products"}:${(data.records[key === "raw-materials" || key === "packaging" ? key : "products"] ?? [])[0]?.id ?? ""}`}
                >
                  {stockCollections.map((collection) => (
                    <optgroup
                      key={collection}
                      label={t(
                        collection === "products"
                          ? "Finished Products"
                          : collection === "raw-materials"
                            ? "Batch Inventory"
                            : "Packaging Materials",
                      )}
                    >
                      {stockItems
                        .filter((entry) => entry.collection === collection)
                        .map(({ item }) => (
                          <option
                            value={`${collection}:${item.id}`}
                            key={`${collection}:${item.id}`}
                          >
                            {item.name} · {item.id}
                            {collection === "raw-materials" ? ` · ${item.batch}` : ""} (
                            {item.quantity} {stockUnit(collection, item)})
                          </option>
                        ))}
                    </optgroup>
                  ))}
                </select>
              </Field>
              <Field label="Movement type">
                <select name="type">
                  {[
                    "Stock In",
                    "Stock Out",
                    "Stock Transfer",
                    "Stock Adjustment",
                    "Damaged Stock",
                    "Returned Stock",
                  ].map((v) => (
                    <option key={v} value={v}>
                      {t(v)}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Quantity">
                <input name="quantity" type="number" min="0" step="0.001" required />
                <small>{t("For Stock Adjustment, enter the new quantity on hand.")}</small>
              </Field>
              <Field label="Destination warehouse" full>
                <select name="warehouse">
                  {(data.records["warehouses"] ?? []).map((w) => (
                    <option key={w.id}>{w.name}</option>
                  ))}
                </select>
              </Field>
              <Field label="Notes" full>
                <textarea name="notes" />
              </Field>
            </div>
            <div className="form-buttons">
              <Button type="submit">{t("Save movement")}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
      <Dialog open={Boolean(payment)} onOpenChange={() => setPayment(null)}>
        <DialogContent>
          <DialogTitle>
            {t("Record payment")} · {payment?.name}
          </DialogTitle>
          <DialogDescription>
            {t("Outstanding balance")}: {lkr(payment?.amount ?? 0)}.{" "}
            {t("Partial and advance payments are supported in the demo.")}
          </DialogDescription>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!payment) return;
              const form = new FormData(e.currentTarget);
              const amount = Number(form.get("amount"));
              const method = String(form.get("method"));
              if (!Number.isFinite(amount) || amount <= 0) {
                toast.error(t("Enter a payment amount greater than zero"));
                return;
              }
              if (key === "suppliers" || isPaymentLedger) {
                const supplierId = paymentSupplierId || payment.id;
                try {
                  const input = {
                    supplierId,
                    amount,
                    method,
                    ...(paymentPurchaseId ? { purchaseId: paymentPurchaseId } : {}),
                    reference: String(form.get("reference") ?? ""),
                  };
                  recordSupplierPayment(data, input);
                  update(
                    (d) => recordSupplierPayment(d, input),
                    method === "Cheque" ? "Cheque recorded pending clearance" : "Payment recorded",
                  );
                  setPayment(null);
                } catch (error) {
                  toast.error(
                    t(error instanceof Error ? error.message : "Payment could not be recorded"),
                  );
                }
                return;
              }
              const pendingCheque = method === "Cheque";
              const transactionKey =
                key === "suppliers" ? "supplier-payments" : "customer-payments";
              update(
                (d) => ({
                  ...d,
                  records: {
                    ...d.records,
                    [key]: (d.records[key] ?? []).map((r) =>
                      r.id === payment.id
                        ? {
                            ...r,
                            amount: pendingCheque ? r.amount : Math.max(0, r.amount - amount),
                          }
                        : r,
                    ),
                    [transactionKey]: [
                      {
                        ...payment,
                        id: `PAY-${Date.now()}`,
                        name: `${payment.name} · ${method}`,
                        category: method,
                        amount,
                        status: pendingCheque ? "Pending" : "Paid",
                        notes: pendingCheque
                          ? "Pending clearance; outstanding balance unchanged."
                          : "Cleared demo payment.",
                      },
                      ...(d.records[transactionKey] ?? []),
                    ],
                  },
                }),
                pendingCheque ? "Cheque recorded pending clearance" : "Payment recorded",
              );
              setPayment(null);
            }}
          >
            {(key === "suppliers" || isPaymentLedger) && (
              <div className="form-grid mb-4">
                <Field label="Supplier">
                  <select
                    value={paymentSupplierId}
                    onChange={(event) => {
                      const supplier = (data.records["suppliers"] ?? []).find(
                        (item) => item.id === event.target.value,
                      );
                      setPaymentSupplierId(event.target.value);
                      setPaymentPurchaseId("");
                      if (supplier) setPayment(supplier);
                    }}
                  >
                    {(data.records["suppliers"] ?? [])
                      .filter(
                        (supplier) =>
                          supplier.status !== "Archived" || supplier.id === paymentSupplierId,
                      )
                      .map((supplier) => (
                        <option key={supplier.id} value={supplier.id}>
                          {supplier.name} · {supplier.id}
                        </option>
                      ))}
                  </select>
                </Field>
                <Field label="Allocate to purchase">
                  <select
                    value={paymentPurchaseId}
                    onChange={(event) => setPaymentPurchaseId(event.target.value)}
                  >
                    <option value="">{t("Supplier balance / opening balance")}</option>
                    {data.purchases
                      .filter(
                        (purchase) =>
                          purchase.supplierId === paymentSupplierId &&
                          purchase.status === "Confirmed" &&
                          purchaseOutstanding(data, purchase) > 0,
                      )
                      .map((purchase) => (
                        <option key={purchase.id} value={purchase.id}>
                          {purchase.id} · {t("Outstanding")}{" "}
                          {lkr(purchaseOutstanding(data, purchase))}
                        </option>
                      ))}
                  </select>
                </Field>
                <Field label="Payment reference">
                  <input name="reference" placeholder={t("Optional; leave blank to generate")} />
                </Field>
              </div>
            )}
            <Field label="Payment amount (LKR)">
              <input name="amount" type="number" min="0.01" step="0.01" required />
            </Field>
            <Field label="Payment method">
              <select name="method">
                {["Cash", "Bank Transfer", "Cheque", "Advance"].map((method) => (
                  <option key={method} value={method}>
                    {t(method)}
                  </option>
                ))}
              </select>
              <small>
                {t(
                  "Cheques stay pending and do not reduce the outstanding balance. Cheque clearance remains a Phase 2 preview.",
                )}
              </small>
            </Field>
            <div className="form-buttons">
              <Button type="submit">{t("Record payment")}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
      <Dialog open={Boolean(receipt)} onOpenChange={() => setReceipt(null)}>
        <DialogContent>
          <DialogTitle>Receive goods · {receipt?.id}</DialogTitle>
          <DialogDescription>
            Accepted goods enter a separate raw-material batch and create a stock movement.
            Purchase-order quantities are recorded in the unit shown on the order.
          </DialogDescription>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!receipt) return;
              const form = new FormData(e.currentTarget);
              const accepted = Number(form.get("accepted")),
                rejected = Number(form.get("rejected"));
              if (accepted + rejected > receipt.quantity) {
                toast.error("Received quantities exceed the order");
                return;
              }
              if (
                !Number.isFinite(accepted) ||
                !Number.isFinite(rejected) ||
                accepted < 0 ||
                rejected < 0
              ) {
                toast.error(t("Quantity and amount cannot be negative."));
                return;
              }
              const stamp = Date.now();
              const packagingReceipt = /packag|pouch/i.test(`${receipt.category} ${receipt.name}`);
              const receiptCollection = packagingReceipt ? "packaging" : "raw-materials";
              const receivedBatch: RecordRow = {
                ...receipt,
                id: `BATCH-GRN-${stamp}`,
                name: receipt.category || receipt.name,
                category: packagingReceipt ? "Packaging" : "Raw Materials",
                quantity: accepted,
                status: "In Stock",
                date: colomboDate(),
                batch: `BTH-GRN-${receipt.id}`,
                unit: packagingReceipt ? "packages" : "KG",
                notes: `Goods received from ${receipt.id}.`,
                sourceModule: receiptCollection,
              };
              const receivedMovement: RecordRow = {
                ...receivedBatch,
                id: `MOV-GRN-${stamp}`,
                category: "Purchase Receipt",
                status: "Completed",
                notes: `Goods receipt ${receipt.id}; batch ${receivedBatch.batch}.`,
              };
              update(
                (d) => ({
                  ...d,
                  records: {
                    ...d.records,
                    "purchase-orders": (d.records["purchase-orders"] ?? []).map((r) =>
                      r.id === receipt.id
                        ? {
                            ...r,
                            status: "Received",
                            notes: `Accepted ${accepted}; rejected ${rejected}`,
                          }
                        : r,
                    ),
                    [receiptCollection]:
                      accepted > 0
                        ? [receivedBatch, ...(d.records[receiptCollection] ?? [])]
                        : (d.records[receiptCollection] ?? []),
                    "stock-movements":
                      accepted > 0
                        ? [receivedMovement, ...(d.records["stock-movements"] ?? [])]
                        : (d.records["stock-movements"] ?? []),
                    "goods-received": [
                      {
                        ...receipt,
                        id: `GRN-${Date.now()}`,
                        quantity: accepted,
                        status: "Completed",
                      },
                      ...(d.records["goods-received"] ?? []),
                    ],
                    "supplier-bills": [
                      { ...receipt, id: `BILL-${Date.now()}`, status: "Unpaid" },
                      ...(d.records["supplier-bills"] ?? []),
                    ],
                  },
                }),
                "Goods received and inventory updated",
              );
              setReceipt(null);
            }}
          >
            <div className="form-grid">
              <Field label="Accepted quantity">
                <input
                  name="accepted"
                  type="number"
                  min="0"
                  max={receipt?.quantity}
                  defaultValue={receipt?.quantity}
                  required
                />
              </Field>
              <Field label="Rejected quantity">
                <input name="rejected" type="number" min="0" defaultValue="0" required />
              </Field>
            </div>
            <div className="form-buttons">
              <Button type="submit">Confirm receipt</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
