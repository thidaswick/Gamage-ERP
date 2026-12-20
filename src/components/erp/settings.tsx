import { useState } from "react";
import {
  Save,
  RotateCcw,
  RefreshCw,
  CheckCircle2,
  Download,
  Link2,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useDemo } from "@/lib/erp/store";
import { roles, groups, permitted } from "@/lib/erp/data";
import { Field, Notice, Status, exportCsv } from "./shared";
import { toast } from "sonner";
export function SettingsPage({ module = "settings" }: { module?: string }) {
  const { data, update, reset, language, setLanguage, dark, setDark } = useDemo();
  const [confirm, setConfirm] = useState(false),
    [connected, setConnected] = useState(false),
    [sync, setSync] = useState<string[]>([]);
  const integration = (
    <section className="panel form-section">
      <div className="flex items-center justify-between">
        <h2>Zoho Books</h2>
        <Status value={connected ? "Connected (Demo)" : "Not Connected"} />
      </div>
      <div className="integration-logo">
        {"ZOHO".split("").map((c, i) => (
          <span key={i}>{c}</span>
        ))}
      </div>
      <Notice>
        Demo integration only. No real Zoho account is connected and no external data is
        transferred.
      </Notice>
      <Button
        variant={connected ? "outline" : "default"}
        onClick={() => {
          setConnected(!connected);
          toast.success(connected ? "Demo disconnected" : "Demo connection established");
        }}
      >
        <Link2 />
        {connected ? "Disconnect demo" : "Connect Zoho Books (Demo)"}
      </Button>
      <p className="text-xs text-muted-foreground my-5">
        Last demonstration sync: {sync.length ? "Just now" : "Never"}
      </p>
      <div className="grid grid-cols-2 gap-3">
        {["Customers", "Suppliers", "Products", "Invoices"].map((name) => (
          <Button
            key={name}
            variant="outline"
            disabled={!connected}
            onClick={() => {
              setSync((v) => [`Demo ${name} import preview · No records changed`, ...v]);
              toast.success(`${name} import preview completed (demo)`);
            }}
          >
            <Download />
            Import {name}
          </Button>
        ))}
      </div>
      <h3 className="mt-6 mb-3">Synchronization History</h3>
      {sync.length ? (
        sync.map((s, i) => (
          <div className="result-line text-xs" key={i}>
            <span>{s}</span>
            <CheckCircle2 size={15} />
          </div>
        ))
      ) : (
        <p className="text-xs text-muted-foreground">No synchronization activity.</p>
      )}
    </section>
  );
  if (module === "integrations") return integration;
  if (module === "permissions")
    return (
      <>
        <Notice>
          Each signed-in account uses the access assigned to its role. These permissions are applied
          in this browser and are not server-side security.
        </Notice>
        <section className="panel">
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Role</th>
                  {groups.map((g) => (
                    <th key={g.name}>{g.name}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {roles.map((r) => (
                  <tr key={r}>
                    <td>{r}</td>
                    {groups.map((g) => (
                      <td key={g.name}>
                        {permitted(r, g.name) ? (
                          <CheckCircle2 className="text-positive" size={16} />
                        ) : (
                          "—"
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </>
    );
  if (module === "audit")
    return (
      <section className="panel form-section">
        <h2>Audit activity</h2>
        {data.activities.map((a, i) => (
          <div className="result-line" key={i}>
            <span>{a}</span>
            <span className="text-xs text-muted-foreground">Local workspace</span>
          </div>
        ))}
        {!data.activities.length && <div className="empty-state">No activity recorded yet.</div>}
      </section>
    );
  if (module === "about")
    return (
      <div className="settings-layout">
        <section className="panel form-section">
          <span className="badge neutral">Integration-ready frontend prototype</span>
          <h2 className="mt-4">About Gamage ERP</h2>
          <p className="about-copy">
            An agricultural business workspace for Gamage Spices · GPRW, covering Phase 1
            purchasing, supplier payments, batch inventory, field entry and operational dashboards.
          </p>
          <Notice>
            Fictional local demo data only. Authentication, backend enforcement, external SMS,
            production accounting and Phase 2 posting workflows require later integration.
          </Notice>
          <div className="result-line">
            <span>Phase 1 target</span>
            <strong>December 24, 2026</strong>
          </div>
          <div className="result-line">
            <span>Phase 2 proposed scope</span>
            <strong>January 2027</strong>
          </div>
          <p className="about-copy">
            Delivery remains subject to testing, client acceptance and final scope agreement.
          </p>
        </section>
        <section className="panel form-section developer-card">
          <span className="badge neutral">Developed by</span>
          <h2>THIDAS WICKRAMASINGHE</h2>
          <p>
            Full-Stack Developer
            <br />
            Independent Freelance Software Developer
          </p>
          <div className="developer-links">
            <a href="tel:+94777958497">+94 77 795 8497</a>
            <a href="mailto:thidaswickramasinghe8@gmail.com">thidaswickramasinghe8@gmail.com</a>
            <a href="https://thidaswick.vercel.app/" target="_blank" rel="noreferrer">
              thidaswick.vercel.app
            </a>
          </div>
        </section>
      </div>
    );
  return (
    <div className="settings-layout">
      <section className="panel form-section">
        <h2>Company profile</h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            update((d) => ({ ...d, company: String(f.get("company")) }), "Company settings saved");
          }}
        >
          <div className="form-grid">
            <Field label="Company name">
              <input name="company" defaultValue={data.company} required />
            </Field>
            <Field label="Brand initials">
              <input defaultValue="GPRW" />
            </Field>
            <Field label="Email">
              <input type="email" defaultValue="" />
            </Field>
            <Field label="Contact">
              <input defaultValue="" />
            </Field>
            <Field label="Business address" full>
              <textarea defaultValue="" />
            </Field>
            <Field label="Currency">
              <select>
                <option>LKR · Sri Lankan Rupee</option>
              </select>
            </Field>
            <Field label="Invoice numbering">
              <input defaultValue="INV-2026-###" />
            </Field>
            <Field label="Language">
              <select value={language} onChange={(e) => setLanguage(e.target.value)}>
                <option value="en">English</option>
                <option value="si">සිංහල</option>
              </select>
            </Field>
            <Field label="Appearance">
              <select
                value={dark ? "dark" : "light"}
                onChange={(e) => setDark(e.target.value === "dark")}
              >
                <option value="light">Light</option>
                <option value="dark">Dark</option>
              </select>
            </Field>
          </div>
          <div className="form-buttons">
            <Button type="submit">
              <Save />
              Save changes
            </Button>
          </div>
        </form>
        <div className="border-t mt-7 pt-6">
          <h2 className="mb-3">Agricultural purchase rules</h2>
          <Notice warning>
            Illustrative defaults only. Confirm deduction rules with the client before production
            use.
          </Notice>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              const form = new FormData(event.currentTarget);
              const varieties = String(form.get("varieties") ?? "")
                .split(",")
                .map((item) => item.trim())
                .filter(Boolean);
              update(
                (current) => ({
                  ...current,
                  purchaseRules: {
                    defaultStalkDeduction: Number(form.get("stalk")),
                    defaultMoistureDeduction: Number(form.get("moisture")),
                    paddyVarieties: varieties.length
                      ? [...new Set(varieties)]
                      : current.purchaseRules.paddyVarieties,
                  },
                }),
                "Purchase rules and paddy varieties saved",
              );
            }}
          >
            <div className="form-grid">
              <Field label="Default stalk deduction %">
                <input
                  name="stalk"
                  type="number"
                  min="0"
                  max="100"
                  step="0.01"
                  defaultValue={data.purchaseRules.defaultStalkDeduction}
                  required
                />
              </Field>
              <Field label="Default approved moisture deduction %">
                <input
                  name="moisture"
                  type="number"
                  min="0"
                  max="100"
                  step="0.01"
                  defaultValue={data.purchaseRules.defaultMoistureDeduction}
                  required
                />
              </Field>
              <Field label="Configurable paddy varieties" full>
                <textarea
                  name="varieties"
                  defaultValue={data.purchaseRules.paddyVarieties.join(", ")}
                  rows={2}
                />
                <small>
                  Comma-separated; add new varieties without changing the purchase form.
                </small>
              </Field>
            </div>
            <div className="form-buttons">
              <Button type="submit">
                <Save /> Save purchase rules
              </Button>
            </div>
          </form>
        </div>
        <div className="border-t mt-7 pt-6">
          <h2 className="mb-3">Records & backup</h2>
          <p className="text-xs text-muted-foreground mb-4">
            Clear all records saved in this browser or export a copy of your product data.
          </p>
          <div className="flex gap-3 flex-wrap">
            <Button
              variant="outline"
              onClick={() => exportCsv("product-backup", data.records["products"] ?? [])}
            >
              <Download />
              Export products
            </Button>
            <Button variant="destructive" onClick={() => setConfirm(true)}>
              <RotateCcw />
              Clear all records
            </Button>
          </div>
        </div>
      </section>
      {integration}
      <Dialog open={confirm} onOpenChange={setConfirm}>
        <DialogContent>
          <DialogTitle>Clear all records?</DialogTitle>
          <DialogDescription>
            This removes all business records saved in this browser. This action cannot be undone.
          </DialogDescription>
          <div className="form-buttons">
            <Button variant="outline" onClick={() => setConfirm(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                reset();
                setConfirm(false);
              }}
            >
              Clear all records
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
