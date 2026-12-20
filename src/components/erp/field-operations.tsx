import { useState } from "react";
import { ArrowLeft, CloudOff, MapPin, Plus, Search, Smartphone, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useDemo } from "@/lib/erp/store";
import {
  mockPurchaseService,
  type AgriculturalPurchase,
  type PurchaseKind,
} from "@/lib/erp/purchases";
import { lkr } from "@/lib/erp/calculations";
import { matchesSearch } from "@/lib/erp/search";
import { duplicateBatch } from "@/lib/erp/purchases";
import { toast } from "sonner";
import { ModuleLink, Notice, Status } from "./shared";
import { PurchaseForm } from "./purchases";

export function FieldOperations() {
  const { data, ready, update, t } = useDemo();
  const [kind, setKind] = useState<PurchaseKind>("pepper");
  const [entering, setEntering] = useState(false);
  const [query, setQuery] = useState("");
  const matches = [...(data.records["suppliers"] ?? []), ...(data.records["customers"] ?? [])]
    .filter((person) => person.status !== "Archived")
    .filter((person) =>
      matchesSearch(query, [person.name, person.id, person.contact], person.contact),
    );
  const people = matches.slice(0, 6);

  function save(purchase: AgriculturalPurchase, confirm: boolean) {
    if (duplicateBatch(purchase, data.purchases)) {
      toast.error(t("This batch or lot number is already used by another purchase."));
      return;
    }
    try {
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
        ? `${purchase.id} saved to the demo workspace`
        : `${purchase.id} saved as an unposted draft`,
    );
    setEntering(false);
  }

  if (entering)
    return (
      <div className="field-entry">
        <PurchaseForm
          key={`${kind}-${ready ? "loaded" : "loading"}`}
          kind={kind}
          onSave={save}
          onCancel={() => setEntering(false)}
          fieldMode
        />
      </div>
    );

  return (
    <>
      <Notice warning>
        {t(
          "Offline synchronization is a Phase 2 preview. These forms save directly to this browser's demo workspace; no offline draft is represented as a completed transaction.",
        )}
      </Notice>
      <section className="field-hero panel">
        <Smartphone />
        <div>
          <h2>{t("Field purchase entry")}</h2>
          <p>
            {t(
              "Large touch-friendly controls for purchasing teams on Android, tablets and laptops.",
            )}
          </p>
        </div>
        <span className="badge neutral">
          <MapPin /> {t("Manual location entry")}
        </span>
      </section>
      <div className="field-action-grid">
        <Button
          onClick={() => {
            setKind("pepper");
            setEntering(true);
          }}
        >
          <Plus /> {t("Record Pepper Purchase")}
        </Button>
        <Button
          onClick={() => {
            setKind("paddy");
            setEntering(true);
          }}
        >
          <Plus /> {t("Record Paddy Purchase")}
        </Button>
        <ModuleLink module="suppliers" action="new" className="field-link">
          <UserPlus /> {t("Register Supplier")}
        </ModuleLink>
        <ModuleLink module="customers" action="new" className="field-link">
          <UserPlus /> {t("Register Customer")}
        </ModuleLink>
      </div>
      <div className="field-grid">
        <section className="panel">
          <div className="panel-header">
            <div>
              <h2>{t("Find a supplier or customer")}</h2>
              <p>{t("Search by name, telephone number or reference code")}</p>
            </div>
          </div>
          <div className="table-search field-search">
            <Search />
            <input
              aria-label={t("Search field contacts")}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t("Name, phone or reference…")}
            />
          </div>
          {people.map((person) => (
            <div className="workflow-item" key={person.id}>
              <div>
                <strong>{person.name}</strong>
                <small>
                  {person.id} · {person.contact} ·{" "}
                  {person.id.startsWith("SUP-") ? t("Suppliers") : t("Customers")}
                </small>
              </div>
              <Status value={person.status} />
            </div>
          ))}
          {!people.length && <div className="empty-state">{t("No matching field contacts.")}</div>}
          {matches.length > people.length && (
            <p className="px-5 pb-4 text-xs text-muted-foreground">
              {t("Showing")} {people.length} / {matches.length}.{" "}
              {t("Refine the search to see other matches.")}
            </p>
          )}
        </section>
        <section className="panel">
          <div className="panel-header">
            <div>
              <h2>{t("My assigned transactions")}</h2>
              <p>{t("Recent demo purchases entered by Manju")}</p>
            </div>
          </div>
          {data.purchases
            .filter((purchase) => purchase.createdBy === "Manju Kasthurisinghe")
            .slice(0, 6)
            .map((purchase) => (
              <div className="workflow-item" key={purchase.id}>
                <div>
                  <strong>
                    {purchase.id} · {purchase.supplierName}
                  </strong>
                  <small>
                    {purchase.purchaseType} · {purchase.location}
                  </small>
                </div>
                <div>
                  <strong>{lkr(purchase.pricePerKg)} / KG</strong>
                  <Status value={purchase.status} />
                </div>
              </div>
            ))}
          {!data.purchases.length && (
            <div className="empty-state">{t("No assigned purchases yet.")}</div>
          )}
        </section>
      </div>
      <section className="panel offline-preview">
        <CloudOff />
        <div>
          <h2>{t("Offline draft synchronization preview")}</h2>
          <p>
            {t(
              "Local Draft → Pending Synchronization → Syncing → Successfully Saved / Synchronization Failed",
            )}
          </p>
          <small>
            {t(
              "IndexedDB drafts, duplicate-submission protection and manual retry will be connected and tested in Phase 2.",
            )}
          </small>
        </div>
        <span className="badge warning">{t("Not operational")}</span>
      </section>
      <div className="form-buttons">
        <Button variant="outline" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>
          <ArrowLeft /> {t("Back to field actions")}
        </Button>
      </div>
    </>
  );
}
