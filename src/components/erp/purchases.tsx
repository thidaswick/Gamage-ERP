import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  FileText,
  MessageSquareText,
  Plus,
  Printer,
  Search,
  Sprout,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useDemo } from "@/lib/erp/store";
import { lkr, money } from "@/lib/erp/calculations";
import {
  calculatePurchase,
  duplicateBatch,
  mockPurchaseService,
  type AgriculturalPurchase,
  type PurchaseKind,
  type PurchaseRules,
} from "@/lib/erp/purchases";
import { allocatedLaterPayments, purchaseOutstanding } from "@/lib/erp/payments";
import { colomboDateTime, matchesSearch } from "@/lib/erp/search";
import { BrandLogo, ExportButton, Field, Notice, Status } from "./shared";

const pepperTypes = ["Raw Pepper with Stalks", "Threshed Raw Pepper", "Dry Pepper"];
const stalkPresets = [5, 10, 12, 15, 17];

function blankPurchase(
  kind: PurchaseKind,
  supplierId: string,
  supplierName: string,
  telephone: string,
  rules: PurchaseRules,
  reference: string,
): AgriculturalPurchase {
  return {
    id: reference,
    kind,
    supplierId,
    supplierName,
    telephone,
    location: "",
    dateTime: colomboDateTime(),
    batch: `BTH-${reference}`,
    purchaseType: kind === "pepper" ? pepperTypes[0]! : (rules.paddyVarieties[0] ?? "Samba"),
    grossWeight: 0,
    bags: 0,
    tarePerBag: 0,
    measuredMoisture: 0,
    stalkDeduction: rules.defaultStalkDeduction,
    moistureDeduction: rules.defaultMoistureDeduction,
    impurityDeduction: 0,
    pricePerKg: 0,
    paymentMethod: "Cash",
    advancePayment: 0,
    paidAmount: 0,
    notes: "",
    documentName: "",
    status: "Draft",
    createdBy: "Manju Kasthurisinghe",
  };
}

type PurchaseFormProps = {
  kind: PurchaseKind;
  initial?: AgriculturalPurchase;
  onSave: (purchase: AgriculturalPurchase, confirm: boolean) => void;
  onCancel?: () => void;
  fieldMode?: boolean;
};

export function PurchaseForm({
  kind,
  initial,
  onSave,
  onCancel,
  fieldMode = false,
}: PurchaseFormProps) {
  const { data, t } = useDemo();
  const allSuppliers = data.records["suppliers"] ?? [];
  const suppliers = allSuppliers.filter(
    (supplier) => supplier.status !== "Archived" || supplier.id === initial?.supplierId,
  );
  const first = suppliers[0];
  const locked = initial?.status === "Confirmed";
  const [customStalk, setCustomStalk] = useState(
    initial ? !stalkPresets.includes(initial.stalkDeduction) : false,
  );
  const [purchase, setPurchase] = useState<AgriculturalPurchase>(
    initial ??
      blankPurchase(
        kind,
        first?.id ?? "",
        first?.name ?? "",
        first?.contact ?? "",
        data.purchaseRules,
        mockPurchaseService.nextReference(kind, data.purchases),
      ),
  );
  const [showErrors, setShowErrors] = useState(false);
  const calculation = calculatePurchase(purchase);
  const usesStalks = kind === "pepper" && purchase.purchaseType === "Raw Pepper with Stalks";
  const stalkChoice =
    customStalk || !stalkPresets.includes(purchase.stalkDeduction)
      ? "custom"
      : String(purchase.stalkDeduction);
  const batchTaken = duplicateBatch(purchase, data.purchases);
  const laterPaid = initial ? allocatedLaterPayments(data, purchase.id) : 0;

  function patch<K extends keyof AgriculturalPurchase>(key: K, value: AgriculturalPurchase[K]) {
    setPurchase((current) => ({ ...current, [key]: value }));
  }

  function chooseSupplier(id: string) {
    const supplier = suppliers.find((item) => item.id === id);
    setPurchase((current) => ({
      ...current,
      supplierId: id,
      supplierName: supplier?.name ?? "",
      telephone: supplier?.contact ?? "",
    }));
  }

  function save(confirm: boolean) {
    if (locked) {
      toast.error(t("A confirmed purchase cannot be changed back to a draft."));
      return;
    }
    if (batchTaken) {
      setShowErrors(true);
      toast.error(t("This batch or lot number is already used by another purchase."));
      return;
    }
    const supplier = allSuppliers.find((item) => item.id === purchase.supplierId);
    if (supplier?.status === "Archived") {
      setShowErrors(true);
      toast.error(t("Select an active supplier."));
      return;
    }
    const missing =
      !purchase.supplierId ||
      !purchase.location.trim() ||
      !purchase.batch.trim() ||
      !purchase.dateTime;
    if (missing || calculation.errors.length) {
      setShowErrors(true);
      toast.error(
        t(
          missing
            ? "Complete supplier, location, date and batch details"
            : (calculation.errors[0] ?? ""),
        ),
      );
      return;
    }
    onSave({ ...purchase, status: confirm ? "Confirmed" : "Draft" }, confirm);
  }

  return (
    <form
      className={`purchase-layout ${fieldMode ? "field-purchase" : ""}`}
      onSubmit={(event) => {
        event.preventDefault();
        save(false);
      }}
    >
      <fieldset className="panel form-section purchase-form">
        <div className="purchase-form-heading">
          <div>
            <span className="badge neutral">{purchase.id}</span>
            <h2>{t(kind === "pepper" ? "Pepper purchase details" : "Paddy purchase details")}</h2>
          </div>
          <Sprout />
        </div>
        <Notice>
          {t(
            "Deduction percentages are configurable demo rules pending client confirmation. Measured moisture never automatically becomes the approved deduction.",
          )}
        </Notice>
        <h3>{t("Supplier & traceability")}</h3>
        <div className="form-grid">
          <Field label="Supplier">
            <select
              aria-label={t("Supplier")}
              value={purchase.supplierId}
              onChange={(event) => chooseSupplier(event.target.value)}
              required
              disabled={locked}
            >
              {!purchase.supplierId && <option value="">{t("Select a supplier")}</option>}
              {suppliers.map((supplier) => (
                <option value={supplier.id} key={supplier.id}>
                  {supplier.name} · {supplier.id}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Supplier telephone number">
            <input
              value={purchase.telephone}
              onChange={(event) => patch("telephone", event.target.value)}
              required
            />
          </Field>
          <Field label="Purchase location">
            <input
              value={purchase.location}
              onChange={(event) => patch("location", event.target.value)}
              placeholder={t("Farm, village or purchasing centre")}
              required
            />
          </Field>
          <Field label="Date and time">
            <input
              type="datetime-local"
              value={purchase.dateTime}
              onChange={(event) => patch("dateTime", event.target.value)}
              required
            />
          </Field>
          <Field label="Batch or lot number">
            <input
              value={purchase.batch}
              onChange={(event) => patch("batch", event.target.value)}
              required
            />
          </Field>
          <Field label={kind === "pepper" ? "Purchase type" : "Paddy variety"}>
            <select
              value={purchase.purchaseType}
              onChange={(event) => patch("purchaseType", event.target.value)}
            >
              {[
                ...new Set([
                  ...(kind === "pepper" ? pepperTypes : data.purchaseRules.paddyVarieties),
                  purchase.purchaseType,
                ]),
              ].map((type) => (
                <option key={type} value={type}>
                  {t(type)}
                </option>
              ))}
            </select>
          </Field>
        </div>

        <h3>{t("Weights & approved deductions")}</h3>
        <div className="form-grid three-columns">
          <Field label="Gross weight (KG)">
            <input
              type="number"
              min="0"
              step="0.001"
              value={purchase.grossWeight}
              onChange={(event) => patch("grossWeight", Number(event.target.value))}
              required
            />
          </Field>
          <Field label="Number of bags">
            <input
              type="number"
              min="0"
              step="1"
              value={purchase.bags}
              onChange={(event) => patch("bags", Number(event.target.value))}
              required
            />
          </Field>
          <Field label="Tare weight per bag (KG)">
            <input
              type="number"
              min="0"
              step="0.001"
              value={purchase.tarePerBag}
              onChange={(event) => patch("tarePerBag", Number(event.target.value))}
              required
            />
          </Field>
          <Field label="Measured moisture %">
            <input
              type="number"
              min="0"
              max="100"
              step="0.01"
              value={purchase.measuredMoisture}
              onChange={(event) => patch("measuredMoisture", Number(event.target.value))}
            />
          </Field>
          {usesStalks ? (
            <>
              <Field label="Stalk deduction preset">
                <select
                  value={stalkChoice}
                  onChange={(event) => {
                    if (event.target.value !== "custom") {
                      setCustomStalk(false);
                      patch("stalkDeduction", Number(event.target.value));
                    } else {
                      setCustomStalk(true);
                    }
                  }}
                >
                  {stalkPresets.map((preset) => (
                    <option value={preset} key={preset}>
                      {preset}%
                    </option>
                  ))}
                  <option value="custom">{t("Custom percentage")}</option>
                </select>
              </Field>
              <Field label="Approved stalk deduction %">
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.01"
                  value={purchase.stalkDeduction}
                  onChange={(event) => patch("stalkDeduction", Number(event.target.value))}
                />
              </Field>
            </>
          ) : (
            <Field label="Approved moisture deduction %">
              <input
                type="number"
                min="0"
                max="100"
                step="0.01"
                value={purchase.moistureDeduction}
                onChange={(event) => patch("moistureDeduction", Number(event.target.value))}
              />
            </Field>
          )}
          <Field label="Impurity deduction %">
            <input
              type="number"
              min="0"
              max="100"
              step="0.01"
              value={purchase.impurityDeduction}
              onChange={(event) => patch("impurityDeduction", Number(event.target.value))}
            />
          </Field>
          <Field label="Price per KG (LKR)">
            <input
              type="number"
              min="0"
              step="0.01"
              value={purchase.pricePerKg}
              onChange={(event) => patch("pricePerKg", Number(event.target.value))}
              required
            />
          </Field>
        </div>

        <h3>{t("Payment & supporting information")}</h3>
        <div className="form-grid three-columns">
          <Field label="Payment method">
            <select
              value={purchase.paymentMethod}
              onChange={(event) => patch("paymentMethod", event.target.value)}
            >
              {["Cash", "Bank Transfer", "Cheque", "Credit"].map((method) => (
                <option key={method} value={method}>
                  {t(method)}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Advance payment (LKR)">
            <input
              type="number"
              min="0"
              step="0.01"
              value={purchase.advancePayment}
              onChange={(event) => patch("advancePayment", Number(event.target.value))}
            />
          </Field>
          <Field label="Paid amount (LKR)">
            <input
              type="number"
              min="0"
              step="0.01"
              value={purchase.paidAmount}
              onChange={(event) => patch("paidAmount", Number(event.target.value))}
            />
          </Field>
          <Field label="Supporting photograph or document">
            <input
              type="file"
              accept="image/*,.pdf"
              onChange={(event) => patch("documentName", event.target.files?.[0]?.name ?? "")}
            />
          </Field>
          <Field label="Notes" full>
            <textarea
              rows={3}
              value={purchase.notes}
              onChange={(event) => patch("notes", event.target.value)}
            />
          </Field>
        </div>
        {purchase.documentName && (
          <small className="document-name">
            <FileText /> {t("Demo attachment name")}: {purchase.documentName}.{" "}
            {t("File storage is not connected.")}
          </small>
        )}
        {batchTaken && (
          <Notice warning>
            {t("This batch or lot number is already used by another purchase.")}
          </Notice>
        )}
        {showErrors && calculation.errors.length > 0 && (
          <Notice warning>{calculation.errors.map((error) => t(error)).join(" ")}</Notice>
        )}
        {locked && <Notice>{t("A confirmed purchase cannot be changed back to a draft.")}</Notice>}
        <div className="form-buttons sticky-actions">
          {onCancel && (
            <Button type="button" variant="outline" onClick={onCancel} disabled={false}>
              <ArrowLeft /> {t("Back")}
            </Button>
          )}
          <Button type="submit" variant="outline" disabled={locked}>
            {t("Save Draft")}
          </Button>
          <Button type="button" onClick={() => save(true)} disabled={locked}>
            <CheckCircle2 /> {t("Confirm Purchase")}
          </Button>
        </div>
      </fieldset>

      <aside className="panel calc-results purchase-breakdown">
        <span className="badge neutral">{t("Live calculation")}</span>
        <h2>{t("Weight & payment breakdown")}</h2>
        <div className="result-line">
          <span>{t("Gross weight")}</span>
          <strong>{money(purchase.grossWeight)} KG</strong>
        </div>
        <div className="result-line">
          <span>
            {t("Total tare")} · {purchase.bags} {t("bags")}
          </span>
          <strong>− {money(calculation.totalTareWeight)} KG</strong>
        </div>
        <div className="result-line physical">
          <span>{t("Physical inventory weight")}</span>
          <strong>{money(calculation.physicalWeight)} KG</strong>
        </div>
        <div className="result-line">
          <span>{t("Measured moisture %")}</span>
          <strong>{money(purchase.measuredMoisture)}%</strong>
        </div>
        {usesStalks ? (
          <div className="result-line">
            <span>
              {t("Stalk deduction")} · {purchase.stalkDeduction}%
            </span>
            <strong>− {money(calculation.stalkDeductionWeight)} KG</strong>
          </div>
        ) : (
          <div className="result-line">
            <span>
              {t("Approved moisture deduction")} · {purchase.moistureDeduction}%
            </span>
            <strong>− {money(calculation.moistureDeductionWeight)} KG</strong>
          </div>
        )}
        <div className="result-line">
          <span>
            {t("Impurity deduction")} · {purchase.impurityDeduction}%
          </span>
          <strong>− {money(calculation.impurityDeductionWeight)} KG</strong>
        </div>
        <div className="result-line total">
          <span>{t("Final payable weight")}</span>
          <strong>{money(calculation.payableWeight)} KG</strong>
        </div>
        <div className="result-line">
          <span>{t("Price per KG")}</span>
          <strong>{lkr(purchase.pricePerKg)}</strong>
        </div>
        <div className="result-line total">
          <span>{t("Total purchase amount")}</span>
          <strong>{lkr(calculation.totalPurchaseAmount)}</strong>
        </div>
        <div className="result-line">
          <span>{t("Advance payment (LKR)")}</span>
          <strong>{lkr(purchase.advancePayment)}</strong>
        </div>
        <div className="result-line">
          <span>{t("Paid amount (LKR)")}</span>
          <strong>{lkr(purchase.paidAmount)}</strong>
        </div>
        {laterPaid > 0 && (
          <div className="result-line">
            <span>{t("Later allocated payments")}</span>
            <strong>{lkr(laterPaid)}</strong>
          </div>
        )}
        <div className="result-line outstanding">
          <span>{t("Outstanding amount")}</span>
          <strong>{lkr(Math.max(0, calculation.outstanding - laterPaid))}</strong>
        </div>
        <p className="calculation-note">
          {t(
            "Physical weight enters batch inventory. Quality deductions affect only the payable weight and purchase value.",
          )}
        </p>
      </aside>
    </form>
  );
}

export function PurchaseWorkspace({
  kind,
  autoNew = false,
}: {
  kind: PurchaseKind;
  autoNew?: boolean;
}) {
  const { data, ready, update, t } = useDemo();
  const [editing, setEditing] = useState<AgriculturalPurchase | null>(null);
  const [formOpen, setFormOpen] = useState(autoNew);
  const [query, setQuery] = useState("");
  const [receipt, setReceipt] = useState<AgriculturalPurchase | null>(null);
  useEffect(() => {
    if (autoNew) setFormOpen(true);
  }, [autoNew]);
  const purchases = useMemo(
    () => data.purchases.filter((purchase) => purchase.kind === kind),
    [data.purchases, kind],
  );
  const filtered = purchases.filter((purchase) =>
    matchesSearch(
      query,
      [
        purchase.id,
        purchase.supplierName,
        purchase.batch,
        purchase.purchaseType,
        purchase.location,
      ],
      purchase.telephone,
    ),
  );

  function save(purchase: AgriculturalPurchase, confirm: boolean) {
    try {
      if (duplicateBatch(purchase, data.purchases))
        throw new Error("This batch or lot number is already used by another purchase.");
      if (confirm) mockPurchaseService.confirm(data, purchase);
    } catch (error) {
      toast.error(t(error instanceof Error ? error.message : "Purchase could not be saved"));
      return;
    }
    update(
      (current) =>
        confirm
          ? mockPurchaseService.confirm(current, purchase)
          : mockPurchaseService.saveDraft(current, purchase),
      confirm
        ? `${purchase.id} confirmed; batch stock and supplier balance updated`
        : `${purchase.id} saved as a draft without stock changes`,
    );
    setFormOpen(false);
    setEditing(null);
    if (confirm) setReceipt({ ...purchase, status: "Confirmed" });
  }

  if (formOpen) {
    const initial = editing ?? undefined;
    return (
      <PurchaseForm
        key={initial?.id ?? `new-${kind}-${ready ? "loaded" : "loading"}`}
        kind={kind}
        {...(initial ? { initial } : {})}
        onSave={save}
        onCancel={() => {
          setFormOpen(false);
          setEditing(null);
        }}
      />
    );
  }

  const confirmed = purchases.filter((purchase) => purchase.status === "Confirmed");
  const totals = confirmed.reduce(
    (sum, purchase) => {
      const calculation = calculatePurchase(purchase);
      return {
        amount: sum.amount + calculation.totalPurchaseAmount,
        outstanding: sum.outstanding + purchaseOutstanding(data, purchase),
      };
    },
    { amount: 0, outstanding: 0 },
  );

  return (
    <>
      <Notice>
        {t(
          "Drafts are not financial or inventory transactions. Confirmation creates one batch receipt, one stock movement and the related supplier balance.",
        )}
      </Notice>
      <div className="summary-grid">
        <div className="panel summary-stat">
          <small>{t("Confirmed purchases")}</small>
          <strong>{confirmed.length}</strong>
        </div>
        <div className="panel summary-stat">
          <small>{t("Purchase value")}</small>
          <strong>{lkr(totals.amount)}</strong>
        </div>
        <div className="panel summary-stat">
          <small>{t("Outstanding")}</small>
          <strong>{lkr(totals.outstanding)}</strong>
        </div>
      </div>
      <section className="panel">
        <div className="toolbar">
          <div className="table-search">
            <Search />
            <input
              aria-label={t("Search purchases")}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t("Reference, supplier, phone or batch…")}
            />
          </div>
          <div className="toolbar-right">
            <ExportButton
              name={`${kind}-purchases`}
              rows={filtered.map((purchase) => ({
                ...purchase,
                physicalWeight: calculatePurchase(purchase).physicalWeight,
                payableWeight: calculatePurchase(purchase).payableWeight,
                totalAmount: calculatePurchase(purchase).totalPurchaseAmount,
                outstanding: purchaseOutstanding(data, purchase),
              }))}
            />
            <Button onClick={() => setFormOpen(true)}>
              <Plus /> {t(kind === "pepper" ? "New Pepper Purchase" : "New Paddy Purchase")}
            </Button>
          </div>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                {[
                  "Purchase reference",
                  "Supplier",
                  "Type / variety",
                  "Physical KG",
                  "Payable KG",
                  "Total",
                  "Outstanding",
                  "Status",
                  "Actions",
                ].map((heading) => (
                  <th key={heading}>{t(heading)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((purchase) => {
                const calculation = calculatePurchase(purchase);
                return (
                  <tr key={purchase.id}>
                    <td>
                      <strong>{purchase.id}</strong>
                      <small>
                        {purchase.batch} · {purchase.dateTime.replace("T", " ")}
                      </small>
                    </td>
                    <td>
                      {purchase.supplierName}
                      <small>{purchase.telephone}</small>
                    </td>
                    <td>{t(purchase.purchaseType)}</td>
                    <td>{money(calculation.physicalWeight)}</td>
                    <td>{money(calculation.payableWeight)}</td>
                    <td>{lkr(calculation.totalPurchaseAmount)}</td>
                    <td>{lkr(purchaseOutstanding(data, purchase))}</td>
                    <td>
                      <Status value={purchase.status} />
                    </td>
                    <td>
                      <div className="row-actions">
                        {purchase.status === "Draft" && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setEditing(purchase);
                              setFormOpen(true);
                            }}
                          >
                            {t("Review & confirm")} <ChevronRight />
                          </Button>
                        )}
                        <Button size="sm" variant="ghost" onClick={() => setReceipt(purchase)}>
                          <FileText /> {t("Receipt")}
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!filtered.length && (
            <div className="empty-state">{t("No purchases match your search.")}</div>
          )}
        </div>
      </section>
      <PurchaseReceipt purchase={receipt} onClose={() => setReceipt(null)} />
    </>
  );
}

function PurchaseReceipt({
  purchase,
  onClose,
}: {
  purchase: AgriculturalPurchase | null;
  onClose: () => void;
}) {
  const { data, t } = useDemo();
  if (!purchase) return null;
  const calculation = calculatePurchase(purchase);
  const usesStalks =
    purchase.kind === "pepper" && purchase.purchaseType === "Raw Pepper with Stalks";
  const laterPaid = purchase.status === "Confirmed" ? allocatedLaterPayments(data, purchase.id) : 0;
  return (
    <Dialog open={Boolean(purchase)} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl purchase-receipt">
        <DialogTitle>
          {t("Purchase receipt")} · {purchase.id}
        </DialogTitle>
        <DialogDescription>
          {t(
            purchase.status === "Draft"
              ? "Draft preview — not a completed transaction"
              : "Confirmed demo purchase receipt",
          )}
        </DialogDescription>
        <div className="invoice-preview modal-body">
          <div className="invoice-preview-header">
            <div>
              <h2>Gamage Spices</h2>
              <small>GPRW · {t("Agricultural purchase receipt")}</small>
            </div>
            <BrandLogo />
          </div>
          {purchase.status === "Draft" && (
            <p>
              <span className="badge neutral">{t("Draft")}</span>
            </p>
          )}
          <div className="invoice-address">
            <div>
              <strong>{purchase.supplierName}</strong>
              <br />
              {purchase.telephone}
              <br />
              {purchase.location}
            </div>
            <div>
              <strong>{purchase.id}</strong>
              <br />
              {t("Batch or lot number")}: {purchase.batch}
              <br />
              {purchase.dateTime.replace("T", " ")}
            </div>
          </div>
          <div className="result-line">
            <span>{t("Type / variety")}</span>
            <strong>{t(purchase.purchaseType)}</strong>
          </div>
          <div className="result-line">
            <span>{t("Gross weight")}</span>
            <strong>{money(purchase.grossWeight)} KG</strong>
          </div>
          <div className="result-line">
            <span>{t("Number of bags")}</span>
            <strong>{purchase.bags}</strong>
          </div>
          <div className="result-line">
            <span>{t("Tare weight per bag (KG)")}</span>
            <strong>{money(purchase.tarePerBag)} KG</strong>
          </div>
          <div className="result-line">
            <span>{t("Total tare")}</span>
            <strong>{money(calculation.totalTareWeight)} KG</strong>
          </div>
          <div className="result-line">
            <span>{t("Physical inventory weight")}</span>
            <strong>{money(calculation.physicalWeight)} KG</strong>
          </div>
          <div className="result-line">
            <span>{t("Measured moisture %")}</span>
            <strong>{money(purchase.measuredMoisture)}%</strong>
          </div>
          {usesStalks ? (
            <div className="result-line">
              <span>
                {t("Stalk deduction")} · {purchase.stalkDeduction}%
              </span>
              <strong>− {money(calculation.stalkDeductionWeight)} KG</strong>
            </div>
          ) : (
            <div className="result-line">
              <span>
                {t("Approved moisture deduction")} · {purchase.moistureDeduction}%
              </span>
              <strong>− {money(calculation.moistureDeductionWeight)} KG</strong>
            </div>
          )}
          <div className="result-line">
            <span>
              {t("Impurity deduction")} · {purchase.impurityDeduction}%
            </span>
            <strong>− {money(calculation.impurityDeductionWeight)} KG</strong>
          </div>
          <div className="result-line">
            <span>{t("Final payable weight")}</span>
            <strong>{money(calculation.payableWeight)} KG</strong>
          </div>
          <div className="result-line">
            <span>{t("Price per KG")}</span>
            <strong>{lkr(purchase.pricePerKg)}</strong>
          </div>
          <div className="result-line total">
            <span>{t("Total purchase")}</span>
            <strong>{lkr(calculation.totalPurchaseAmount)}</strong>
          </div>
          <div className="result-line">
            <span>{t("Advance payment (LKR)")}</span>
            <strong>{lkr(purchase.advancePayment)}</strong>
          </div>
          <div className="result-line">
            <span>
              {t("Paid amount (LKR)")} · {t(purchase.paymentMethod)}
            </span>
            <strong>{lkr(purchase.paidAmount)}</strong>
          </div>
          {laterPaid > 0 && (
            <div className="result-line">
              <span>{t("Later allocated payments")}</span>
              <strong>{lkr(laterPaid)}</strong>
            </div>
          )}
          <div className="result-line">
            <span>{t("Outstanding")}</span>
            <strong>{lkr(purchaseOutstanding(data, purchase))}</strong>
          </div>
          {purchase.documentName && (
            <div className="result-line">
              <span>{t("Supporting photograph or document")}</span>
              <strong>{purchase.documentName}</strong>
            </div>
          )}
          {purchase.notes && (
            <div className="result-line">
              <span>{t("Notes")}</span>
              <strong>{purchase.notes}</strong>
            </div>
          )}
          <p className="receipt-footnote">
            {t(
              "Illustrative frontend prototype. This is not a fiscal receipt or proof of SMS delivery.",
            )}
          </p>
        </div>
        <div className="form-buttons no-print">
          <Button
            variant="outline"
            onClick={() =>
              toast.info(
                t(
                  "SMS sending is not connected. Use this manual action after an SMS provider is integrated.",
                ),
              )
            }
          >
            <MessageSquareText /> {t("Send SMS")}
          </Button>
          <Button onClick={() => window.print()}>
            <Printer /> {t("Print Receipt")}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
