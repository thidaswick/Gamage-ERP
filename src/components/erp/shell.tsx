import { useEffect, useState, type ReactNode } from "react";
import { useRouterState, Link, useNavigate } from "@tanstack/react-router";
import {
  LayoutDashboard,
  Users,
  FileText,
  ShoppingCart,
  Truck,
  Package,
  Boxes,
  Factory,
  Wallet,
  PieChart,
  Settings,
  UserRound,
  Search,
  Bell,
  ChevronDown,
  ChevronRight,
  PanelLeftClose,
  PanelLeftOpen,
  CircleHelp,
  LogOut,
  Moon,
  Sun,
  Globe,
  Receipt,
  Banknote,
  ClipboardList,
  ShieldCheck,
  SlidersHorizontal,
  X,
  Leaf,
  Check,
  Sprout,
  Wheat,
  Smartphone,
  Ship,
  Landmark,
  HandCoins,
  BriefcaseBusiness,
  Bot,
  Info,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useDemo } from "@/lib/erp/store";
import { AUTH_EVENT, currentAccount, signOut } from "@/lib/erp/auth";
import { groups, modules, permitted } from "@/lib/erp/data";
import { matchesSearch } from "@/lib/erp/search";
import { BrandLogo, ModuleLink } from "./shared";
import { AIFloatingButton } from "./ai-assistant";
const icons: Record<string, LucideIcon> = {
  dashboard: LayoutDashboard,
  customers: Users,
  invoices: FileText,
  suppliers: Truck,
  "purchase-orders": ShoppingCart,
  products: Package,
  inventory: Boxes,
  "work-orders": Factory,
  finance: Wallet,
  allocations: PieChart,
  tax: Receipt,
  employees: UserRound,
  reports: PieChart,
  settings: Settings,
  "customer-payments": Banknote,
  "goods-received": ClipboardList,
  "quality-control": ShieldCheck,
  integrations: SlidersHorizontal,
  "pepper-purchases": Sprout,
  "paddy-purchases": Wheat,
  "pepper-processing": Factory,
  "batch-blending": Boxes,
  "paddy-processing": Wheat,
  "field-operations": Smartphone,
  "estate-management": Leaf,
  "export-management": Ship,
  "cash-float": HandCoins,
  "payments-cheques": Landmark,
  "packaging-loans": Package,
  "gamage-ai": Bot,
  about: Info,
};
const primary: Record<string, string[]> = {
  Overview: ["dashboard"],
  "Customers & Suppliers": ["customers", "suppliers"],
  "Sales & Invoicing": ["invoices", "customer-payments"],
  "Pepper Purchasing & Processing": ["pepper-purchases", "supplier-payments"],
  "Paddy & Rice Management": ["paddy-purchases"],
  "Inventory Management": ["inventory", "products", "raw-materials"],
  "Mobile Field Operations": ["field-operations"],
  "Finance & Expenses": ["finance", "expenses", "payables"],
  "Employees & Work Orders": ["employees", "work-orders"],
  "Reports & Analytics": ["reports"],
  "Phase 2 Preview": ["export-management", "cash-float", "gamage-ai"],
  "Settings & Administration": ["users", "settings", "permissions", "about"],
};
export function AppShell({ children }: { children: ReactNode }) {
  const { data, t, role, language, setLanguage, dark, setDark } = useDemo();
  const navigate = useNavigate();
  const path = useRouterState({ select: (s) => s.location.pathname });
  const current = path.slice(1) || "dashboard";
  const [collapsed, setCollapsed] = useState(false),
    [mobile, setMobile] = useState(false),
    [expanded, setExpanded] = useState<string[]>([]),
    [search, setSearch] = useState(""),
    [help, setHelp] = useState(false);
  const [accountName, setAccountName] = useState("");
  useEffect(() => {
    const refresh = () => setAccountName(currentAccount()?.name ?? "");
    refresh();
    window.addEventListener(AUTH_EVENT, refresh);
    return () => window.removeEventListener(AUTH_EVENT, refresh);
  }, []);
  const initials =
    accountName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "GS";
  const moduleResults = Object.entries(modules)
    .filter(
      ([id, value]) =>
        permitted(role, value.group) &&
        (matchesSearch(search, [value.title, t(value.title), id]) ||
          (id !== "supplier-payments" &&
            (data.records[id] ?? []).some((r) =>
              matchesSearch(search, [r.name, r.id, r.email, r.batch], r.contact),
            ))),
    )
    .map(([id, value]) => ({ key: `module-${id}`, module: id, label: t(value.title), detail: "" }));
  const recordResults = (["customers", "suppliers"] as const)
    .filter((id) => permitted(role, modules[id]?.group ?? ""))
    .flatMap((id) =>
      (data.records[id] ?? [])
        .filter((row) => matchesSearch(search, [row.name, row.id, row.email], row.contact))
        .map((row) => ({
          key: `${id}-${row.id}`,
          module: id,
          label: row.name,
          detail: `${row.id} · ${row.contact} · ${t(modules[id]?.title ?? id)}`,
        })),
    );
  const purchaseResults = data.purchases
    .filter((purchase) => {
      const module = purchase.kind === "pepper" ? "pepper-purchases" : "paddy-purchases";
      return (
        permitted(role, modules[module]?.group ?? "") &&
        matchesSearch(
          search,
          [purchase.id, purchase.supplierName, purchase.batch, purchase.supplierId],
          purchase.telephone,
        )
      );
    })
    .map((purchase) => ({
      key: `purchase-${purchase.id}`,
      module: purchase.kind === "pepper" ? "pepper-purchases" : "paddy-purchases",
      label: `${purchase.id} · ${purchase.supplierName}`,
      detail: `${purchase.batch} · ${purchase.telephone}`,
    }));
  const filtered = search.trim()
    ? [...recordResults, ...purchaseResults, ...moduleResults]
    : moduleResults;
  const toggle = () => {
    if (window.innerWidth <= 700) setMobile(!mobile);
    else setCollapsed(!collapsed);
  };
  return (
    <div className={`app-shell ${collapsed ? "collapsed" : ""} ${mobile ? "mobile-open" : ""}`}>
      {mobile && <div className="mobile-backdrop" onClick={() => setMobile(false)} />}
      <aside className="erp-sidebar">
        <ModuleLink module="dashboard" className="brand">
          <BrandLogo />
          <div>
            <strong>
              Gamage <span className="font-normal">ERP</span>
            </strong>
            <small>INTELLIGENT BUSINESS MANAGEMENT</small>
          </div>
        </ModuleLink>
        <div className="workspace-label">
          <i />
          GAMAGE SPICES · GPRW
        </div>
        <nav className="sidebar-scroll" aria-label="Main navigation">
          {groups
            .filter((g) => permitted(role, g.name))
            .map((g) => {
              const isExpanded =
                expanded.includes(g.name) ||
                g.items.some(([id]) => id === current && !primary[g.name]?.includes(id ?? ""));
              return (
                <div key={g.name}>
                  <div className="nav-group">{t(g.name)}</div>
                  {g.items
                    .filter(([id]) => isExpanded || primary[g.name]?.includes(id ?? ""))
                    .map(([id, title]) => {
                      if (!id || !title) return null;
                      const Icon =
                        icons[id] ??
                        (g.name === "Inventory"
                          ? Boxes
                          : g.name === "Finance"
                            ? Wallet
                            : ClipboardList);
                      return (
                        <ModuleLink
                          key={id}
                          module={id}
                          className={`nav-link ${current === id ? "active" : ""}`}
                        >
                          <span className="sr-only">{title}</span>
                          <Icon />
                          <span onClick={() => setMobile(false)}>{t(title)}</span>
                          {id === "invoices" && (
                            <span className="nav-count">{data.invoices.length}</span>
                          )}
                          {id === "work-orders" && (
                            <span className="nav-count">
                              {
                                (data.records["work-orders"] ?? []).filter(
                                  (item) => item.status !== "Archived",
                                ).length
                              }
                            </span>
                          )}
                          {g.name === "Phase 2 Preview" && (
                            <span className="nav-preview">{t("Preview")}</span>
                          )}
                        </ModuleLink>
                      );
                    })}
                  {g.items.length > (primary[g.name]?.length ?? 0) && !collapsed && (
                    <Button
                      variant="ghost"
                      className="nav-more"
                      onClick={() =>
                        setExpanded((prev) =>
                          isExpanded ? prev.filter((v) => v !== g.name) : [...prev, g.name],
                        )
                      }
                    >
                      {isExpanded ? t("Less") : t("More")}
                      <ChevronDown className={isExpanded ? "rotate-180" : ""} />
                    </Button>
                  )}
                </div>
              );
            })}
        </nav>
        <div className="sidebar-bottom">
          <Button
            variant="ghost"
            className="nav-link w-full justify-start"
            onClick={() => setHelp(true)}
          >
            <CircleHelp />
            <span>{t("Help & Support")}</span>
            <ChevronRight className="ml-auto" />
          </Button>
          <div className="sidebar-user">
            <div className="avatar">{initials}</div>
            <div>
              <strong>{accountName || "Gamage Spices"}</strong>
              <small>{role}</small>
            </div>
          </div>
        </div>
      </aside>
      <div className="erp-main">
        <header className="topbar">
          <div className="topbar-left">
            <Button
              variant="ghost"
              size="icon"
              title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              aria-label="Toggle sidebar"
              className="header-icon"
              onClick={toggle}
            >
              {collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}
            </Button>
            <div className="breadcrumb">
              <span>{t(modules[current]?.group ?? "Overview")}</span>
              <ChevronRight size={12} />
              <strong>{t(modules[current]?.title ?? "Dashboard")}</strong>
            </div>
          </div>
          <div className="topbar-actions">
            <div className="global-search">
              <Search />
              <input
                aria-label="Global search"
                placeholder={t("Search anything…")}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              {search && (
                <div className="search-results">
                  {filtered.slice(0, 9).map((result) => (
                    <ModuleLink module={result.module} key={result.key}>
                      <span onClick={() => setSearch("")}>
                        {result.label}
                        {result.detail && <small className="block">{result.detail}</small>}
                      </span>
                      <ChevronRight size={14} />
                    </ModuleLink>
                  ))}
                  {!filtered.length && <p className="p-3">{t("No results")}</p>}
                </div>
              )}
            </div>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="language-button">
                  <Globe />
                  {language === "en" ? "EN" : "සිං"}
                  <ChevronDown />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuItem onClick={() => setLanguage("en")}>
                  English {language === "en" && <Check />}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setLanguage("si")}>
                  සිංහල {language === "si" && <Check />}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <Button
              variant="ghost"
              size="icon"
              className="header-icon theme-button"
              title="Switch appearance"
              aria-label="Switch appearance"
              onClick={() => setDark(!dark)}
            >
              {dark ? <Sun /> : <Moon />}
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Notifications"
                  className="header-icon"
                >
                  <Bell />
                  {data.activities.length > 0 && <i className="notification-dot" />}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-80">
                <DropdownMenuLabel>{t("Notifications")}</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {data.activities.slice(0, 4).map((a, i) => (
                  <DropdownMenuItem key={i} className="text-xs py-3 leading-relaxed">
                    {a}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="top-avatar">
                  <div className="avatar">{initials}</div>
                  <ChevronDown />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-60">
                <DropdownMenuLabel>{accountName || "Gamage Spices"}</DropdownMenuLabel>
                <DropdownMenuLabel className="text-muted-foreground font-normal text-xs">
                  {t(role)}
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => setDark(!dark)}>
                  {dark ? <Sun /> : <Moon />}Switch appearance
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => {
                    signOut();
                    void navigate({ to: "/login" });
                  }}
                >
                  <LogOut />
                  {t("Sign out")}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>
        <main className="content">
          {children}
          <footer className="footer">
            <span>© 2026 Gamage Spices · GPRW. All rights reserved.</span>
            <span>
              <i />
              {t("Demo workspace")}
              <span className="mx-1">·</span>
              {t("Illustrative data only")}
              <Leaf size={11} />
            </span>
          </footer>
        </main>
      </div>
      {current !== "gamage-ai" && permitted(role, "Phase 2 Preview") && <AIFloatingButton />}
      <Dialog open={help} onOpenChange={setHelp}>
        <DialogContent>
          <DialogTitle>Gamage ERP · Help & Support</DialogTitle>
          <DialogDescription>
            This workspace is a local interactive demonstration. Business records, integration
            actions, tax and accounting reports are illustrative. You can restore the original
            records in Company Settings.
          </DialogDescription>
          {permitted(role, "Settings & Administration") && (
            <Button asChild>
              <Link to="/$module" params={{ module: "settings" }} onClick={() => setHelp(false)}>
                Open Company Settings
                <ChevronRight />
              </Link>
            </Button>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
