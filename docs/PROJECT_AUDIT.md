# Gamage ERP – Existing Codebase Audit

Audit date: 20 December 2026  
Auditor scope: read-only inspection of the repository, the published Lovable frontend, and the client-review SRS draft  
Application changes made: none. Only the four requested documentation files were added.

## 1. Executive summary

The Git repository `Gamage-ERP` does not contain the Lovable application source.

- Local working tree: only `.git` is present.
- Local branch `main`: no commits.
- Remote `https://github.com/thidaswick/Gamage-ERP`: GitHub reports that the repository is empty. It has no branches and no files.
- There is no `package.json`, lock file, source directory, environment file, migration, or test suite in the repository.

The approved visual frontend is available as a published deployment at:

https://snapshot-shape-to-software.lovable.app/

That deployment was inspected through its HTML, production JavaScript bundles, stylesheet, and browser behavior. Source maps are not published, so original TypeScript file names, comments, and project configuration cannot be recovered from the deployment. File references in this audit therefore identify the published bundle in which the behavior was found. They are not original source paths.

The published application is an interactive frontend demonstration. It stores records in browser `localStorage` under `gamage-erp-demo-v1`. The footer says “Demo workspace · Illustrative data only”. Login accepts any valid-looking email and a password of at least six characters and states that no real account is authenticated. No Supabase client, database connection, or application API call was found.

Several Phase 1 screens contain useful calculation and workflow logic that can be reused after the original source is restored. None of the Phase 1 requirements is production-complete, because authentication, shared persistence, server-side authorization, and database transactions are absent.

The Phase 1 target of 24 December 2026 is not realistic for a reliable, secure, database-backed release from the current state. The source must first be recovered, and the remaining backend, integrity, translation, and acceptance work is estimated at approximately 14–20 developer-days. See `docs/PHASE_1_IMPLEMENTATION_PLAN.md`.

## 2. Evidence and limitations

| Evidence | Result |
| --- | --- |
| Local repository contents | Empty except `.git` |
| Git history | No commits |
| GitHub repository contents | Empty |
| Published Lovable application | Available and inspected |
| Published source maps | Not available for the inspected JavaScript assets |
| Original Lovable source files | Not present in this repository |
| SRS reference | `Gamage_Spices_SRS_Document.pdf`, version 1.0, 10 December 2026, marked “Draft for client approval”. Used only to compare stated formulas and open decisions. |

Because original source is unavailable, statements about TypeScript types, hooks, services, build configuration, and tests describe what can be observed from the repository and compiled deployment. They cannot confirm file organization that exists only inside an unexported Lovable project.

Browser checks were performed on the published site for the dashboard, login, pepper purchases, paddy purchases, supplier payments, batch inventory, stock movements, packaging materials, business reports, and user management. No purchase, payment, or reset action was submitted during the audit.

## 3. Current architecture

### 3.1 Technologies identified

| Area | Finding |
| --- | --- |
| UI library | React 19.2.8, identified by the version string embedded in the React bundle |
| Routing | TanStack Router conventions: scroll-restoration key `tsr-scroll-restoration-v1_3`, route error boundary named `tanstack_root_error_component`, and file-route style modules |
| Application framework | Consistent with a TanStack Start deployment: server-rendered HTML plus client hydration, and Seroval serialization code in the bundle. The exact framework version cannot be confirmed without `package.json`. |
| Bundler | Rolldown runtime chunk `rolldown-runtime-hePW80VL.js` |
| Styling | Tailwind CSS utility layer plus application CSS. Fonts: Plus Jakarta Sans and Noto Sans Sinhala from Google Fonts |
| Components | Radix UI primitives are present in the bundle. Icons are Lucide-style SVG components. Toast notifications use Sonner. |
| Charts | Recharts |
| Data fetching | TanStack Query client code is bundled. No business data request to a backend was found. |
| State management | React context provider. No Redux, Zustand, or other external store was identified. |
| Persistence | `localStorage` key `gamage-erp-demo-v1` |
| IndexedDB | Browser API exists, but the application states that IndexedDB drafts will be connected in Phase 2. No application IndexedDB database was observed. |
| Database | No database integration |
| Supabase | No Supabase URL, client initialization, or `@supabase` reference |
| Authentication | Simulated login page |
| Hosting | Lovable published deployment behind Cloudflare. The page includes the Lovable editor badge and Lovable runtime error reporting. |

### 3.2 Package and build configuration

The repository contains no:

- `package.json`
- `package-lock.json`, `bun.lock`, `pnpm-lock.yaml`, or `yarn.lock`
- `vite.config`, `tsconfig`, ESLint configuration, or test configuration
- `.env` or `.env.example`
- Supabase configuration or SQL migrations

Dependency versions other than React 19.2.8 cannot be listed accurately.

### 3.3 Published assets inspected

| Published asset | Contents relevant to the audit |
| --- | --- |
| `/assets/index-BQbZWU9W.js` | Application entry, routes `/`, `/$module`, and `/login`, application shell, sidebar, header, role switcher |
| `/assets/routes-BnejHpZr.js` | Executive dashboard |
| `/assets/login-DHeoYxRP.js` | Demonstration login |
| `/assets/shared-CsMnANyY.js` | Demo state provider, localStorage persistence, seed data, navigation, roles, permission checks, Sinhala dictionary, CSV export |
| `/assets/AreaChart-ByWuFHhu.js` | Purchase calculation, batch creation, purchase confirmation, charts |
| `/assets/calculations-C-t_cSZD.js` | Invoice totals, payment allocation, production yield, tax calculation, currency formatting |
| `/assets/_module-D1UgIfls.js` | Module pages, purchase forms, receipts, field operations, generic records, payments, stock movements, Phase 2 previews, settings |
| `/assets/_module-Dv24flrA.js` | Shared components and simulated inventory assistant |
| `/assets/styles-HXSkEzBy.css` | Branding, light and dark themes, responsive rules, print rules |

### 3.4 Routes

| Route | Behavior |
| --- | --- |
| `/` | Executive dashboard |
| `/login` | Demonstration sign-in |
| `/$module` | Module page selected by the module slug |
| Unknown route | 404 page |

Module slugs are defined by the sidebar configuration in `shared-CsMnANyY.js`. The main groups are:

- Overview: Executive Dashboard
- Customers & Suppliers
- Sales & Invoicing
- Pepper Purchasing & Processing
- Paddy & Rice Management
- Inventory Management
- Mobile Field Operations
- Finance & Expenses
- Employees & Work Orders
- Reports & Analytics
- Phase 2 Preview
- Settings & Administration

The dashboard opened directly at `/` without signing in.

### 3.5 Layout, UI, and design

The shell contains the green sidebar, gold accents, top bar, global search, language menu, theme switch, notifications, profile menu, and footer. The profile displays the fixed name “Manju Kasthurisinghe”.

Branding tokens in the stylesheet include green primary and sidebar colors and a gold accent. Light and dark themes are both defined. Responsive rules exist at widths including 1180, 1050, 900, and 700 pixels. At 700 pixels and below, the sidebar becomes an off-canvas menu. Print styles target A4 and hide navigation and controls marked `no-print`.

The approved design should be retained. The Lovable badge on the published site is a hosting overlay and is not part of the application design.

### 3.6 State, mock data, and storage

The context provider in `shared-CsMnANyY.js` holds:

- generic records grouped by module
- invoices
- pepper and paddy purchases
- purchase rules
- payment allocation
- activity messages
- company name and tax rate
- language, dark mode, and selected demo role

On load, it reads `localStorage`. After loading, it writes the data, language, theme, and role back to `localStorage`. Changes remain in one browser profile. They are not shared between Android and Windows devices.

Seed records are fictional. Examples include customers `CUS-001` to `CUS-006`, suppliers `SUP-001` to `SUP-004`, finished products, raw materials, and confirmed pepper purchase `PP-2026-0001`.

Modules without dedicated seed data receive two generated placeholder rows named with the module title and “December 2026” or “November 2026”.

### 3.7 Authentication and permissions

The login form validates email format and password length in the browser. Submission shows “Opening the demo workspace. No real account is authenticated.” and navigates to `/`. “Demo login” opens the dashboard without credentials. “Forgot password?” says no recovery email is sent.

The profile menu lets the current visitor switch among:

- Administrator
- Owner / Management
- Accountant
- Field Officer
- Warehouse Officer
- Production Officer
- Export Officer

Role selection is saved in `localStorage`. Navigation filtering and direct module checks use the client-side function exported as the role permission check. The Roles & Permissions page says: “Demo navigation permissions only. These controls are not production security or authentication.”

User Management displays generated placeholder records, “User Management · December 2026” and “User Management · November 2026”. It does not manage accounts.

### 3.8 Translation

English is the source language. Sinhala uses a dictionary lookup. If a Sinhala entry is missing, the English text is returned.

The dictionary translates many navigation labels, dashboard labels, and common actions. Purchase-form labels such as “Gross weight”, “Payable”, “Stalk”, “Moisture”, “Confirm Purchase”, and “Print Receipt” are not dictionary keys. Sinhala support is therefore partial.

### 3.9 Environment configuration

No environment configuration exists in the repository or in the inspected application bundles as a Supabase or API configuration. Public frontend configuration cannot provide server-side security by itself.

## 4. Existing functionality

### 4.1 Customers and suppliers

The generic record form supports creating, viewing, editing, and archiving customers and suppliers. Contact fields include name, classification or category, email, telephone, address, opening balance, status, and a supporting-document input.

Duplicate checking rejects another customer, supplier, or employee with the same trimmed name or the same digits-only telephone number.

Payment terms, credit limit, and the “Customer type” selection appear in the form but are not included in the saved record object.

The supporting-document input stores a form value. The purchase form explicitly says file storage is not connected and keeps only the file name.

Supplier details show agricultural purchase history matched by supplier ID, and payment history matched when the payment name starts with the supplier name.

### 4.2 Search

- Customer and supplier lists search name, ID, email, and contact.
- Field Operations searches name, telephone, and ID across suppliers and customers, and displays at most six matches.
- Purchase lists search reference, supplier, batch, and telephone.
- Global header search matches module titles and record names. It does not search telephone numbers.

Telephone matching is substring matching. Differences such as spaces, hyphens, or a `+94` prefix versus a leading `0` are not normalized during search.

### 4.3 Pepper and paddy purchases

Pepper purchase types are:

- Raw Pepper with Stalks
- Threshed Raw Pepper
- Dry Pepper

Paddy varieties default to Samba, Rathu Kakulu, Sudu Kakulu, and Kiri Samba. Company Settings can replace the comma-separated variety list.

The form captures supplier, telephone, location, date and time, batch, weights, bags, tare per bag, measured moisture, deductions, price per kilogram, payment method, advance payment, paid amount, attachment name, and notes.

Drafts can be saved without posting stock. Confirmation creates a batch record, a stock movement, a supplier balance increase, and a payment record when the amount paid is greater than zero.

The receipt dialog shows purchase details and offers browser printing. Its SMS button says SMS sending is not connected.

### 4.4 Purchase calculation

The calculation in `AreaChart-ByWuFHhu.js` works in integer grams and integer cents:

1. Total tare = number of bags × tare per bag.
2. Physical weight = gross weight − total tare.
3. If the purchase is pepper and the type is “Raw Pepper with Stalks”, stalk deduction = physical weight × stalk percentage.
4. Otherwise, approved moisture deduction = physical weight × approved moisture percentage.
5. Impurity deduction = remaining weight after the previous deduction × impurity percentage.
6. Payable weight = remaining weight after impurity deduction.
7. Total purchase amount = payable weight × price per kilogram.
8. Paid amount = advance payment + paid amount.
9. Outstanding = total purchase amount − paid amount, with a minimum of zero.

Measured moisture is stored and is not used as a deduction. The form states that measured moisture never automatically becomes the approved deduction.

Inventory receives the physical weight. The calculation note says quality deductions affect only payable weight and purchase value.

The seeded purchase confirms this arithmetic:

- Gross weight 100 kg
- 10 bags × 0.5 kg tare = 5 kg
- Physical weight 95 kg
- Stalk deduction 10% of 95 kg = 9.5 kg
- Payable weight 85.5 kg
- Price LKR 1,450/kg
- Total LKR 123,975
- Advance LKR 20,000 + paid LKR 50,000 = LKR 70,000
- Outstanding LKR 53,975

### 4.5 Inventory

Stock Overview, Products, Finished Products, and Batch & Expiry Tracking read the finished-product collection. Batch Inventory reads raw-material records.

Purchase confirmation adds a raw-material batch whose quantity is the physical weight.

The manual stock movement dialog lists finished products only. It supports Stock In, Stock Out, Stock Transfer, Stock Adjustment, Damaged Stock, and Returned Stock.

Raw-material quantity can also be changed by editing the generic batch record. That edit does not write a stock movement.

### 4.6 Supplier payments

The Supplier Payments route displays the supplier list rather than a payment ledger. A supplier row action opens “Record payment”.

Non-cheque payments reduce the supplier’s stored balance, with the result limited to zero. Cheque payments are recorded as Pending and leave the balance unchanged.

### 4.7 Dashboard

Some dashboard values come from stored demo records:

- Customer outstanding is the sum of invoice outstanding amounts.
- Supplier outstanding is the sum of supplier `amount` values.
- Pepper stock sums raw-material quantities whose category is Pepper or Spices.
- Paddy stock sums raw-material quantities whose category is Paddy or Rice.
- Rice stock sums finished-product quantities whose category is Rice.
- Low-stock count counts finished products whose quantity is below their minimum.
- Recent invoices come from stored invoices.

Other dashboard content is fixed demonstration data:

- Total revenue starts at LKR 2,450,000.
- The period selector multiplies revenue, expenses, and profit by a fixed fraction instead of filtering records by date.
- Revenue chart, sales-category percentages, top-selling quantities, expiration list, activity timestamps, and supplier due date are illustrative.
- Total expenses is LKR 1,680,000 plus confirmed purchase totals, then scaled by the period selector.
- Estimated net profit is LKR 770,000 minus confirmed purchase totals, then scaled similarly.

## 5. Phase 1 status summary

Detailed requirement mapping is in `docs/REQUIREMENTS_GAP_ANALYSIS.md`.

| # | Requirement | Status |
| --- | --- | --- |
| 1 | Secure authentication and basic user permissions | UI only |
| 2 | Customer registration and management | Mock functionality |
| 3 | Supplier registration and management | Mock functionality |
| 4 | Search by name, telephone number, and reference code | Mock functionality |
| 5 | Pepper purchasing with raw, threshed, and dry types | Mock functionality |
| 6 | Paddy purchasing by configurable variety | Mock functionality |
| 7 | Gross weight and bag tare calculations | Mock functionality |
| 8 | Stalk deductions: 5%, 10%, 12%, 15%, 17%, and custom | Mock functionality |
| 9 | Measured moisture and separately approved moisture deductions | Partially implemented |
| 10 | Impurity deductions where applicable | Partially implemented |
| 11 | Separate physical and payable weights | Mock functionality |
| 12 | Purchase price and total calculations | Mock functionality |
| 13 | Advance, partial, and full supplier payments | Partially implemented |
| 14 | Supplier outstanding balances | Partially implemented |
| 15 | Batch or lot number generation | Partially implemented |
| 16 | Basic inventory management | Partially implemented |
| 17 | Inventory stock movement history | Partially implemented |
| 18 | Printable purchase receipts | Mock functionality |
| 19 | Mobile-friendly field purchase entry | Mock functionality |
| 20 | Executive dashboard using actual records | Partially implemented |
| 21 | English and Sinhala language support | Partially implemented |
| 22 | Android Chrome and Windows Chrome/Edge compatibility | Requires verification |

“Mock functionality” means the behavior operates against browser-local demonstration data. It does not mean the requirement is ready for shared production use.

## 6. Business-logic findings

### 6.1 Dashboard low-stock inconsistency

Confirmed on the published dashboard:

- The “Low Stock Products” KPI displays **2**.
- The “Low Stock Alerts” heading badge displays **2 items**.
- The alert list displays **3** rows:
  1. Ceylon Black Pepper – 500g, 32 left, minimum 50 units
  2. Red Raw Rice – 5kg, 24 left, minimum 50 bags
  3. 500g Packaging Pouches, 45 left, minimum 200 units

Cause in `routes-BnejHpZr.js`:

- The KPI and badge use finished products where `quantity < minimum`. The seed products below minimum are Ceylon Black Pepper – 500g and Red Raw Rice – 5kg.
- The alert list renders `[...lowStockProducts, hardcodedPackagingAlert].slice(0, 3)`.
- The added packaging row is hardcoded as ID `PKG`, quantity 45, and minimum 200.

The Packaging Materials page shows “500g Pepper Pouches”, `PKG-001`, quantity **4000**, status In Stock. The dashboard alert does not represent that stored packaging record.

The simulated AI assistant counts low-stock finished products only, so its low-stock answer follows the count of 2.

### 6.2 Rice inventory units

Rice inventory is represented in two separate collections, and neither record has an explicit unit field.

| Location | Stored records | Displayed interpretation |
| --- | --- | --- |
| Dashboard “Rice Stock (Units)” | Finished products with category Rice | Sum of quantities: 280 + 24 + 160 + 220 + 190 = 874 units |
| Product cards and product tables | Finished products | Quantity followed by “units” |
| Dashboard low-stock alert | Red Raw Rice – 5kg | Minimum described as “50 bags” |
| Dashboard “Paddy Stock (KG)” | Raw materials with category Paddy or Rice | Includes “Unprocessed White Rice”, category Rice, quantity 2,500, displayed as kilograms |
| AI assistant | Both collections | Reports raw physical stock in KG and finished product units separately |

Finished rice is therefore presented as units, while the alert calls the same rice quantity bags. Raw rice stored under raw materials is included in the paddy kilogram total. There is no conversion between package units, bags, and kilograms.

### 6.3 Stalk deduction basis

The draft SRS, PP-02, says stalk weight equals gross weight multiplied by the deduction percentage, and that the pricing basis requires confirmation. Its acceptance example uses 100 kg gross at 12%, producing 88 kg net and LKR 74,800. That example does not include bag tare.

The implementation applies the stalk percentage to physical weight after subtracting bag tare.

With zero tare, the two calculations agree. With nonzero tare, they differ. For the seeded purchase, 10% of gross weight 100 kg is 10 kg, while 10% of physical weight 95 kg is 9.5 kg.

The applicable base must be confirmed by the client before production. This audit does not choose a replacement rule.

### 6.4 Moisture and stalk deductions are mutually exclusive

For “Raw Pepper with Stalks”, the calculation sets moisture deduction weight to zero, and the form hides the approved moisture deduction input.

For threshed pepper, dry pepper, and paddy, the calculation ignores the stalk percentage and applies the approved moisture deduction.

The requirement lists measured moisture and separately approved moisture deductions, and stalk deductions. It does not state whether a raw pepper purchase with stalks may also have an approved moisture deduction. The form warns that deduction percentages are configurable demo rules pending client confirmation.

### 6.5 Duplicate confirmation and draft reversal

Confirmation skips posting when the stored purchase with the same ID already has status Confirmed. The Confirm Purchase button is disabled when the purchase opened for editing is already confirmed.

The Save Draft button remains available on the form and submits status Draft. `saveDraft` replaces the matching purchase and forces its status to Draft. It does not reverse the batch, stock movement, payment, or supplier balance created by an earlier confirmation.

If a confirmed purchase is returned to Draft through that path and confirmed again, the confirmation check sees Draft and posts again. The new batch and movement reuse IDs `BATCH-{purchase id}` and `MOV-{purchase id}`, and the supplier balance is increased again.

The purchase list offers “Review & confirm” only for drafts, so confirmed purchases are not normally reopened from that list. The state transition itself does not prevent reversal and reposting.

### 6.6 Reference and batch numbers

Purchase references use:

`PP-2026-` or `PDY-2026-`, followed by the count of existing purchases of that kind plus one.

The year is fixed at 2026. The number depends on the number of records, so it is not a database sequence and can collide if records are removed or if two browsers generate references independently.

The default batch is `BTH-` followed by the purchase reference. The batch field is editable. No uniqueness check for batch numbers was found.

### 6.7 Outstanding balances

Purchase confirmation adds the purchase outstanding amount to the supplier’s `amount`.

A later supplier payment reduces the supplier’s `amount`. It is not allocated to a purchase.

The purchase list calculates outstanding from the purchase’s own advance and paid fields. Later supplier payments do not change those fields. Purchase outstanding and supplier balance can therefore disagree after a subsequent payment.

The purchase summary “Outstanding” uses the same purchase-level calculation.

Seed supplier balances are independent demonstration amounts. The four seed suppliers total LKR 520,000, matching the dashboard. Ruhunu Spice Suppliers has a seed balance of LKR 185,000, while purchase `PP-2026-0001` shows outstanding LKR 53,975.

Dashboard pending supplier payments show the first three suppliers and the fixed text “Due 12 Dec 2026”.

Supplier payment history matches payments by supplier-name prefix. Suppliers whose names share a prefix can show each other’s payments.

### 6.8 Payment validation and duplicates

Purchase confirmation rejects advance plus paid amount when it exceeds the purchase total.

A later supplier payment must be greater than zero. It does not reject an amount greater than the outstanding balance. The balance is reduced to zero with `Math.max(0, balance - payment)`, while the payment record keeps the full entered amount.

Later payment IDs use `PAY-${Date.now()}`. Payments recorded in the same millisecond can share an ID. There is no idempotency key for repeated submissions.

Purchase confirmation creates payment ID `PAY-{purchase id}` when the paid amount is greater than zero. A cheque selected on the purchase is included in the paid amount and the payment record status is Paid. A cheque recorded later from the supplier payment dialog is Pending and does not reduce the balance. Cheque treatment is inconsistent between these two paths. Clearance rules need client confirmation.

### 6.9 Stock movements and negative stock

Purchase confirmation adds one movement with ID `MOV-{purchase id}` for a newly confirmed purchase.

The seeded confirmed purchase has batch `BATCH-PP-2026-0001` with 95 kg. The seeded stock movement history contains only `MOV-001` and `MOV-002`. Opening Stock Movements showed those two records and movement categories Stock In and Stock Out. The seeded purchase receipt is absent from movement history.

Manual stock-out and damaged-stock entries reject quantities greater than the finished-product quantity. Stock adjustment sets the product quantity to the entered quantity. Stock transfer changes the warehouse name and leaves quantity unchanged; it does not record separate source and destination balances.

Editing a product or batch quantity through the generic edit form changes stock without a movement record.

Goods receipt for a purchase order adds the accepted quantity to the first raw-material record, regardless of which material the order concerns. It also creates a goods-received record and a supplier bill.

The demonstration production action deducts input from the first raw-material record and adds packages to `GPRW-BP500`. It checks that the first raw-material quantity is sufficient. It does not add stock movement records. Repeated completion posts another production result.

Invoices do not reduce product stock.

### 6.10 Inventory valuation

Batch Inventory displayed total value LKR 125,605. That equals the sum of the `amount` fields: 1,450 + 123,975 + 180.

For the seeded raw materials, `amount` is a unit price. For the purchase batch, `amount` is the total purchase amount. The total mixes unit prices and transaction totals.

The same page displayed “Active records 0” because its active count includes statuses Active and In Progress, while the batch records have status In Stock.

### 6.11 Currency and quantity precision

Purchase weights are rounded to thousandths of a kilogram. Purchase money is calculated in cents. Invoice line amounts, discounts, and tax are rounded to cents.

This reduces common floating-point drift. It does not replace database decimal types or agreed rounding rules.

Payment allocation calculates each share as `Math.round(amount × percentage) / 100`. The sum of rounded shares can differ from the source amount by rounding residue, which the allocation result exposes as a balance.

### 6.12 Input validation

Purchase validation rejects:

- negative weights
- non-integer or negative bag counts
- percentages outside 0–100
- negative price or payments
- tare greater than gross weight
- gross weight or price that is not greater than zero
- payments greater than the purchase total
- missing supplier, location, date, or batch

Gaps include:

- telephone format is not validated on purchases
- batch uniqueness is not checked
- archived suppliers remain in the supplier selection because the form uses the supplier collection without excluding archived records
- generic quantity fields allow direct stock changes
- supplier payments can exceed the balance
- file inputs rely on the browser `accept` attribute and do not store or validate file contents

### 6.13 Dates and timezone

New purchase date and time defaults to `new Date().toISOString().slice(0, 16)`. `toISOString()` uses UTC. Sri Lanka is UTC+05:30, so the default is 5 hours 30 minutes behind local time.

The draft SRS specifies the Asia/Colombo timezone.

Generic records default to date `2026-12-05`. New invoices default to invoice date `2026-12-05` and due date `2026-12-19`.

The sales report “Today” filter compares invoice dates with `2026-12-05`.

Dashboard invoice dates are formatted with `new Date(`${date}T12:00:00`)`, which uses local browser time for a date-only value at noon and is generally stable across timezones. Purchase receipt dates are displayed from the stored datetime text.

Recent activity times are fixed labels based on list position: “2 minutes ago”, “3 minutes ago”, and “4 minutes ago”.

The sidebar work-order count is the fixed value 12. The seed data contains four work orders.

## 7. Security findings

| Finding | Assessment |
| --- | --- |
| Hardcoded login credentials | No fixed username and password pair was found. Login does not verify credentials. |
| Exposed API keys | No Supabase key, service-role key, or application API key was found in the application bundles. The published HTML contains Lovable hosting and analytics metadata. Its token value is omitted from this report. |
| Simulated authentication | Confirmed. Any email and password meeting browser field rules opens the demo. Demo login requires no credentials. |
| Unprotected routes | The dashboard and module routes load without an authenticated session. Sign out navigates to `/login` and does not invalidate a session. |
| Client-side permissions | Roles can be changed from the profile menu and are stored in localStorage. Module visibility is enforced only in browser code. |
| Financial data exposure | Anyone who can open the published application can view demonstration financial records. Dashboard financial KPIs are hidden for Field Officer, Warehouse Officer, Production Officer, Production Manager, and Inventory Manager. Those roles can still open supplier and purchasing pages allowed by navigation permissions, where balances are shown. |
| Database access restrictions | No database exists in the application, so row-level security is absent. |
| File uploads | File inputs keep a name in local demonstration data. No upload service, type inspection, size limit, or access control exists. Purchase UI states that file storage is not connected. |
| Server-side validation | No application server validates business operations. Validation runs in the browser and can be bypassed by changing localStorage. |
| Shared-device data | Demonstration business records remain in browser localStorage. |
| CSV export | Exported cell values are quoted, but values beginning with spreadsheet formula characters are not neutralized. |
| Audit history | Activity entries are local text messages, limited to 20 entries, without a reliable actor or server timestamp. |

The application is publicly reachable as a demonstration. It must not be used with real customer, supplier, or financial data in its current form.

## 8. Backend readiness

The frontend can be connected to Supabase PostgreSQL, Supabase Auth, and Storage while retaining the current screens. No Supabase integration is configured today.

The local state update functions are the replacement points:

- purchase draft saving and confirmation
- generic record create, edit, and archive
- supplier and customer payments
- stock movements
- invoice saving
- settings and purchase rules

They currently return new browser state. They should call database operations and refresh from database results.

Purchase confirmation, stock movements, and supplier payments need database transactions with duplicate-submission protection. The proposed schema and transaction behavior are in `docs/DATABASE_DESIGN_PROPOSAL.md`.

Reusable interface pieces include the shell, sidebar, dashboard layout, cards, tables, dialogs, purchase form and breakdown, receipt layout, field-operation layout, language selector, and theme selector.

## 9. Design preservation

Future work should preserve:

- green and gold branding
- sidebar layout and grouping
- dashboard composition
- Plus Jakarta Sans and Noto Sans Sinhala typography
- cards and tables
- form layouts
- dialogs
- mobile navigation
- dark and light modes
- English and Sinhala controls

Corrections to data, calculations, permissions, and labels can be made inside the existing layouts. Phase 2 preview screens should remain marked as previews.

## 10. Verification results

| Check | Result |
| --- | --- |
| Type check | Not run. No project source or TypeScript configuration exists in the repository. |
| Lint | Not run. No lint configuration or lint script exists. |
| Tests | Not run. No test files or test script exist. |
| Production build | Not run. No `package.json` or build script exists. |
| Dependency installation | None performed. |
| Published application | Loaded successfully in the browser and inspected on the pages listed in section 2. |

No source errors were fixed.

Observed functional defects from the published application include the low-stock list mismatch, the Business Reports page showing generic placeholder records, User Management showing placeholder records, missing seeded purchase movement, and demonstration-only authentication.

The Business Reports route renders “Business Reports · December 2026” and “Business Reports · November 2026”. The module dispatcher selects the report view only when the module group equals `Analytics`. The sidebar group is named `Reports & Analytics`, so the route falls through to the generic record list. A report component exists in the bundle but is not selected for this route.

## 11. Recommended next step

Before implementation:

1. Export the original Lovable project source, including configuration and lock file, and place it in this repository without redesigning it.
2. Review this audit and confirm the open calculation rules, especially stalk deduction basis, combined moisture deductions, cheque treatment, units for rice, and payment allocation.
3. Approve the Phase 1 implementation sequence.

Implementation has not started.
