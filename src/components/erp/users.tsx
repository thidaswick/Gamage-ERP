import { useEffect, useState } from "react";
import { Pencil, Plus, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { roles } from "@/lib/erp/data";
import {
  AUTH_EVENT,
  addUser,
  canManageAccounts,
  currentAccount,
  listAccounts,
  updateUser,
  type AccountStatus,
  type PublicAccount,
} from "@/lib/erp/auth";
import { useDemo } from "@/lib/erp/store";
import { Field, Status } from "./shared";
import { toast } from "sonner";

export function UserManagement() {
  const { t } = useDemo();
  const [accounts, setAccounts] = useState<PublicAccount[]>([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<PublicAccount | null>(null);
  const [busy, setBusy] = useState(false);
  const allowed = canManageAccounts();

  useEffect(() => {
    const refresh = () => setAccounts(listAccounts());
    refresh();
    window.addEventListener(AUTH_EVENT, refresh);
    return () => window.removeEventListener(AUTH_EVENT, refresh);
  }, []);

  if (!allowed)
    return (
      <section className="panel form-section">
        <h2>User Management</h2>
        <p>Only an Administrator or Owner / Management account can manage users.</p>
      </section>
    );

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const name = String(form.get("name") ?? "");
    const role = String(form.get("role") ?? "");
    const password = String(form.get("password") ?? "");
    setBusy(true);
    try {
      if (editing) {
        await updateUser(editing.id, {
          name,
          role,
          status: String(form.get("status") ?? "Active") as AccountStatus,
          ...(password ? { password } : {}),
        });
        toast.success("User account updated");
      } else {
        await addUser({
          name,
          email: String(form.get("email") ?? ""),
          password,
          role,
        });
        toast.success("User account created");
      }
      setOpen(false);
      setEditing(null);
      setAccounts(listAccounts());
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "The user account could not be saved.");
    } finally {
      setBusy(false);
    }
  }

  const signedIn = currentAccount();

  return (
    <>
      <section className="panel">
        <div className="panel-header">
          <div>
            <h2>
              <Users size={18} className="inline mr-2" />
              User accounts
            </h2>
            <p>
              Each account signs in with its own email and uses the access assigned to its role.
            </p>
          </div>
          <Button
            onClick={() => {
              setEditing(null);
              setOpen(true);
            }}
          >
            <Plus />
            Add user
          </Button>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Email</th>
                <th>Role</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {accounts.map((account) => (
                <tr key={account.id}>
                  <td>
                    <strong>{account.name}</strong>
                    <small className="block text-muted-foreground">
                      {account.id}
                      {signedIn?.id === account.id ? " · Signed in" : ""}
                    </small>
                  </td>
                  <td>{account.email}</td>
                  <td>{t(account.role)}</td>
                  <td>
                    <Status value={account.status} />
                  </td>
                  <td>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Edit ${account.name}`}
                      onClick={() => {
                        setEditing(account);
                        setOpen(true);
                      }}
                    >
                      <Pencil />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <Dialog
        open={open}
        onOpenChange={(value) => {
          setOpen(value);
          if (!value) setEditing(null);
        }}
      >
        <DialogContent>
          <DialogTitle>{editing ? "Edit user" : "Add user"}</DialogTitle>
          <DialogDescription>
            Assign the role that controls which parts of Gamage ERP this user can open.
          </DialogDescription>
          <form onSubmit={save} className="form-section" key={editing?.id ?? "new"}>
            <div className="form-grid">
              <Field label="Name">
                <input name="name" required defaultValue={editing?.name ?? ""} />
              </Field>
              <Field label="Email address">
                <input
                  name="email"
                  type="email"
                  required
                  defaultValue={editing?.email ?? ""}
                  readOnly={Boolean(editing)}
                />
              </Field>
              <Field label="Role">
                <select name="role" defaultValue={editing?.role ?? "Field Officer"} required>
                  {roles.map((role) => (
                    <option key={role} value={role}>
                      {t(role)}
                    </option>
                  ))}
                </select>
              </Field>
              {editing && (
                <Field label="Status">
                  <select name="status" defaultValue={editing.status}>
                    <option value="Active">Active</option>
                    <option value="Disabled">Disabled</option>
                  </select>
                </Field>
              )}
              <Field label={editing ? "New password" : "Password"}>
                <input
                  name="password"
                  type="password"
                  autoComplete="new-password"
                  minLength={6}
                  required={!editing}
                  placeholder={editing ? "Leave blank to keep the current password" : ""}
                />
              </Field>
            </div>
            <div className="form-buttons">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={busy}>
                Save user
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
