# Gamage ERP – Requirements Gap Analysis

Audit date: 20 December 2026

## Evidence basis

The repository contains no application source. Statuses below come from the published Lovable frontend at https://snapshot-shape-to-software.lovable.app/, its production bundles, and browser inspection.

Published bundle references are used because original source paths are unavailable:

| Bundle | Role |
| --- | --- |
| `index-BQbZWU9W.js` | Routes, layout, sidebar, role switching |
| `login-DHeoYxRP.js` | Login |
| `routes-BnejHpZr.js` | Dashboard |
| `shared-CsMnANyY.js` | State, localStorage, seed data, navigation, permissions, translations |
| `AreaChart-ByWuFHhu.js` | Purchase calculations and confirmation |
| `calculations-C-t_cSZD.js` | Invoice, allocation, production, and tax calculations |
| `_module-D1UgIfls.js` | Business module screens |
| `_module-Dv24flrA.js` | Shared UI and simulated AI assistant |
| `styles-HXSkEzBy.css` | Theme, responsive layout, printing |

Status meanings:

- **Fully implemented:** works as required with reliable persistence and controls.
- **Partially implemented:** some required behavior exists, with missing or inconsistent parts.
- **UI only:** the screen or control exists without the required behavior.
- **Mock functionality:** behavior works in the browser demonstration using local fictional data.
- **Missing:** no implementation was found.
- **Requires verification:** available evidence is insufficient to confirm the requirement.

No Phase 1 requirement is classified as fully implemented for production use.

## Phase 1 requirements

### 1. Secure authentication and basic user permissions

**Status: UI only**

Evidence:

- `login-DHeoYxRP.js`: form submission displays “Opening the demo workspace. No real account is authenticated.” and opens `/`.
- The same page says no real account or password is required.
- `index-BQbZWU9W.js`: profile menu offers “Switch demo role”. Sign out only navigates to `/login`.
- `shared-CsMnANyY.js`: roles and navigation permission function. Selected role is stored in localStorage.
- `_module-D1UgIfls.js`: permissions page says the controls are not production security or authentication. User Management shows placeholder records.
- Direct navigation to `/` displayed the dashboard without login.

Gap: Supabase Auth, session enforcement, account management, and server-side permissions are missing.

### 2. Customer registration and management

**Status: Mock functionality**

Evidence:

- `_module-D1UgIfls.js`, generic record form and list: create, view, edit, archive.
- Customer classification options: Local, Export, Both.
- Duplicate name and telephone check for customers, suppliers, and employees.
- Customer detail view lists invoices for that customer.
- Records persist in localStorage through `shared-CsMnANyY.js`.

Gap: payment terms and credit limit inputs are not saved. Data is local to one browser. There is no database uniqueness constraint.

### 3. Supplier registration and management

**Status: Mock functionality**

Evidence:

- Same generic record workflow as customers.
- Supplier detail view shows purchase history by supplier ID and payment history by supplier-name prefix.
- Supplier balance is stored in the supplier `amount` field.

Gap: shared persistence, reliable payment linkage, and database constraints are missing. Payment history can match suppliers with a shared name prefix.

### 4. Search by name, telephone number, and reference code

**Status: Mock functionality**

Evidence:

- Customer and supplier list search includes `name`, `id`, `email`, and `contact`.
- Field Operations search includes `name`, `contact`, and `id`, with the description “Search by name, telephone number or reference code”. Results are limited to six.
- Purchase search includes reference, supplier, batch, and telephone.
- Global search matches module titles and record names.

Gap: telephone search does not normalize formatting. Global search does not include telephone numbers. Search runs over local demonstration records.

### 5. Pepper purchasing with raw, threshed, and dry purchase types

**Status: Mock functionality**

Evidence:

- `_module-D1UgIfls.js`: purchase types `Raw Pepper with Stalks`, `Threshed Raw Pepper`, and `Dry Pepper`.
- Pepper purchase list, draft saving, confirmation, and receipt.
- Published page `/pepper-purchases` showed confirmed purchase `PP-2026-0001`.

Gap: records are stored only in the browser. Confirmation integrity issues are described in the project audit.

### 6. Paddy purchasing by configurable variety

**Status: Mock functionality**

Evidence:

- Paddy form uses `purchaseRules.paddyVarieties`.
- Defaults: Samba, Rathu Kakulu, Sudu Kakulu, Kiri Samba.
- Company Settings accepts a comma-separated variety list.
- Published page `/paddy-purchases` had the purchase form action and no paddy purchase records.

Gap: varieties are stored in localStorage. No paddy purchase was present in the seed data, so saved paddy results were assessed from code.

### 7. Gross weight and bag tare calculations

**Status: Mock functionality**

Evidence:

- `AreaChart-ByWuFHhu.js`, purchase calculation:
  - total tare = bags × tare per bag
  - physical weight = gross weight − total tare
- Validation rejects negative weights, fractional bag counts, and tare greater than gross weight.
- Seed purchase: 100 kg gross, 10 bags, 0.5 kg tare, physical weight 95 kg.

Gap: calculation runs in the browser. Weight precision is rounded to 0.001 kg.

### 8. Stalk deductions with 5%, 10%, 12%, 15%, 17%, and custom percentages

**Status: Mock functionality**

Evidence:

- `_module-D1UgIfls.js`: preset list `[5, 10, 12, 15, 17]` and “Custom percentage”.
- Presets and custom input appear for Raw Pepper with Stalks.
- Default stalk deduction is configurable in Company Settings and starts at 10%.

Gap: the percentage is applied to physical weight after tare. Draft SRS PP-02 describes stalk weight as gross weight multiplied by the deduction percentage, and says the pricing basis requires confirmation. The client must confirm the base when tare is nonzero.

### 9. Measured moisture and separately approved moisture deductions

**Status: Partially implemented**

Evidence:

- Form stores “Measured moisture %”.
- Calculation does not deduct measured moisture.
- “Approved moisture deduction %” is shown when the purchase is not raw pepper with stalks.
- For raw pepper with stalks, moisture deduction weight is forced to zero.

Gap: approved moisture deduction is unavailable for raw pepper with stalks. Whether both deductions may apply together is unconfirmed. The UI says deduction rules are pending client confirmation.

### 10. Impurity deductions where applicable

**Status: Partially implemented**

Evidence:

- Impurity percentage input exists for purchase forms.
- Calculation subtracts impurity percentage from the weight remaining after stalk or moisture deduction.

Gap: “where applicable” is not represented by a rule that enables or disables impurity by purchase type. Impurity is available on the inspected purchase form for all types. Applicability needs confirmation.

### 11. Separate physical and payable weights

**Status: Mock functionality**

Evidence:

- Calculation returns `physicalWeight` and `payableWeight`.
- Purchase list displays both columns.
- Confirmed batch quantity uses physical weight.
- Batch notes record payable weight and physical receipt.
- Seed purchase displays physical 95 kg and payable 85.5 kg.

Gap: values are calculated in the browser and stored with local demo data.

### 12. Purchase price and total calculations

**Status: Mock functionality**

Evidence:

- Total = payable weight × price per kilogram, rounded to cents.
- Seed purchase: 85.5 kg × LKR 1,450 = LKR 123,975.

Gap: pricing basis depends on the unconfirmed deduction rules. No server recalculation exists.

### 13. Advance, partial, and full supplier payments

**Status: Partially implemented**

Evidence:

- Purchase form has advance payment and paid amount.
- Confirmation creates one payment record combining advance and paid amount when the total paid is greater than zero.
- Supplier action “Record payment” supports Cash, Bank Transfer, Cheque, and Advance.
- Later payments can be partial relative to the supplier balance.

Gap:

- Later payments are not allocated to purchases.
- Overpayment is not rejected.
- Purchase cheque amounts are treated as paid, while later cheque payments remain pending.
- Multiple payment history is not a reliable purchase allocation ledger.
- Payment IDs based on the current time can collide.

### 14. Supplier outstanding balances

**Status: Partially implemented**

Evidence:

- Purchase outstanding = purchase total − advance − paid amount.
- Confirmation adds that outstanding amount to supplier balance.
- Later non-cheque payment reduces supplier balance.
- Dashboard supplier outstanding sums supplier balances and displayed LKR 520,000.

Gap: later payments do not update purchase outstanding. Seed supplier balances do not reconcile to seeded purchase outstanding. Supplier Payments page lists suppliers rather than individual payments.

### 15. Batch or lot number generation

**Status: Partially implemented**

Evidence:

- New purchase reference is generated from purchase kind and count, with year fixed to 2026.
- Default batch is `BTH-` plus the purchase reference.
- Batch field can be edited.
- Confirmation creates inventory record `BATCH-{purchase id}` and stores the entered batch number.

Gap: no concurrency-safe sequence and no batch uniqueness check.

### 16. Basic inventory management

**Status: Partially implemented**

Evidence:

- Stock Overview and product pages list finished products.
- Batch Inventory lists raw materials and purchase batches.
- Purchase confirmation adds physical weight as a batch.
- Packaging records exist separately.
- Manual movements update finished-product quantities.

Gap:

- Stock overview does not combine raw batches, packaging, and finished products.
- Units are inconsistent for rice.
- Direct quantity edits bypass movement history.
- Goods receipt adds quantity to the first raw-material record.
- Inventory valuation mixes unit prices and purchase totals.
- Data is local demonstration data.

### 17. Inventory stock movement history

**Status: Partially implemented**

Evidence:

- Stock Movements page lists movement records.
- Purchase confirmation creates movement `MOV-{purchase id}` with category Purchase Receipt.
- Manual movement form creates movement records for finished products.

Gap:

- Seeded confirmed purchase `PP-2026-0001` has a batch but no corresponding movement in the initial movement list.
- Production completion and goods receipt change quantities without matching movement entries in the inspected logic.
- Generic edits can change quantities without history.
- Movement history can be edited or archived through generic record actions.

### 18. Printable purchase receipts

**Status: Mock functionality**

Evidence:

- Receipt dialog in `_module-D1UgIfls.js` shows supplier, telephone, location, reference, batch, date and time, type, gross/tare/physical weight, payable weight, price, total, paid amount, and outstanding.
- “Print Receipt” calls `window.print()`.
- Print stylesheet uses A4 and hides navigation.
- Receipt states it is an illustrative frontend prototype and is not a fiscal receipt.
- Draft receipts are labeled as draft previews.

Gap: deduction details are not itemized on the receipt. The draft SRS mentions proposed A4 and 80 mm thermal layouts that require printer testing. Thermal layout was not found. SMS button is not connected.

### 19. Mobile-friendly field purchase entry

**Status: Mock functionality**

Evidence:

- `/field-operations` provides pepper and paddy purchase actions, supplier and customer registration links, contact search, and assigned transactions.
- Field purchase form uses the same purchase form with `fieldMode`.
- Stylesheet contains mobile breakpoints and off-canvas sidebar behavior.
- Page says offline synchronization is a Phase 2 preview and forms save to the browser’s demo workspace.
- Assigned transactions are filtered by the fixed creator name “Manju Kasthurisinghe”.

Gap: entries are not shared with office users on other devices. Offline synchronization is not operational. Device compatibility requires verification.

### 20. Executive dashboard using actual records

**Status: Partially implemented**

Evidence:

- Stock quantities, customer outstanding, supplier outstanding, recent invoices, and low-stock product count read local records.
- Revenue, charts, category mix, top-selling quantities, expirations, due dates, and activity ages use fixed demonstration values.
- Expenses and profit combine fixed baselines with confirmed purchase totals.
- Period selection scales fixed values.

Low-stock inconsistency:

- KPI: 2
- Alert badge: 2 items
- Alert list: 3 rows, including hardcoded “500g Packaging Pouches” with 45 left and minimum 200
- Packaging inventory record `PKG-001`: quantity 4000

Gap: dashboard is not based entirely on actual transaction records, and low-stock displays disagree.

### 21. English and Sinhala language support

**Status: Partially implemented**

Evidence:

- Header language menu offers English and සිංහල.
- Language preference is stored in localStorage.
- Sinhala dictionary is in `shared-CsMnANyY.js`.
- Noto Sans Sinhala is loaded.
- Missing translations fall back to English.
- Purchase labels including gross weight, payable weight, stalk, moisture, batch, confirmation, and receipt printing are absent from the dictionary.
- Many purchase and module descriptions are rendered without translation.

Gap: Sinhala coverage is incomplete, especially on Phase 1 purchasing screens.

### 22. Android Chrome and Windows Chrome/Edge compatibility

**Status: Requires verification**

Evidence:

- Responsive CSS supports desktop and narrow layouts.
- Viewport meta tag is present.
- Published pages loaded in the audit browser.

Gap: the application was not tested on a physical Android Chrome device, Windows Chrome, and Windows Edge, including printing. Compatibility cannot be marked complete from responsive CSS alone.

## Phase 2 requirements

| Feature | Existing state | Recommendation |
| --- | --- | --- |
| Advanced pepper processing | `/pepper-processing` is a Phase 2 preview. It describes processing timeline, light berries, grades, and expenses, and says it does not post transactions or stock movements. Work-order page has a separate demonstration production calculation. | Keep as Phase 2 preview |
| Maturity and berry fullness | No maturity or berry-coverage inputs found in purchase entry. Preview describes processing scope only. | Phase 2 |
| Actual threshed weight | No actual threshed-weight workflow found. | Phase 2 |
| Drying ratio and drying loss | No operational drying record found. Preview mentions weight reconciliation. | Phase 2 |
| Cleaning and grading | Preview mentions density grades. Quality Control is a generic demonstration list. | Phase 2 |
| Light berries inventory | Mentioned as a preview capability. No separate operational inventory found. | Phase 2 |
| GL grades and moisture | No GL grade workflow found. Purchase moisture fields belong to Phase 1 purchasing. | Processing GL grades remain Phase 2 |
| Batch blending and weighted average costing | `/batch-blending` preview lists weighted average cost and source stock deduction. | Keep as Phase 2 preview |
| Re-drying and stock adjustments | Re-drying is listed in blending preview. Stock Adjustments page uses generic movement records. | Re-drying remains Phase 2. Basic adjustment history needed for Phase 1 inventory should be reliable, without implementing re-drying. |
| Estate management and expenses | `/estate-management` preview. Generic expense records exist as demonstration data. | Keep estate workflow as Phase 2 preview |
| Paddy drying and parboiling | `/paddy-processing` preview describes drying and optional parboiling. | Keep as Phase 2 preview |
| Rice milling | Same rice production preview. | Phase 2 |
| Rice bran, broken rice, and husk inventory | Listed as preview outputs. No operational by-product inventory found. | Phase 2 |
| Export management | `/export-management` preview says it does not reserve stock or create movements. | Keep as Phase 2 preview |
| Export customers and orders | Customer classification includes Export. No operational export order workflow found. | Customer classification can remain. Export orders stay Phase 2. |
| FOB, CIF, and CFR terms | No operational trade-term workflow found. Draft SRS notes the transcribed “CFC” term is unresolved. | Phase 2, pending terminology confirmation |
| Export documents | Preview mentions commercial invoice and packing list previews. | Phase 2 |
| Barcode and package tracking | Preview mentions barcode controls. No operational barcode tracking found. | Phase 2 |
| Shipment and dispatch | Preview mentions partial shipments. | Phase 2 |
| Cash float reconciliation | `/cash-float` preview. | Keep as Phase 2 preview |
| Cheque management | `/payments-cheques` preview. Supplier payment dialog records cheques as pending. | Full cheque lifecycle remains Phase 2. Phase 1 must define whether a cheque counts as paid. |
| Packaging inventory | Packaging Materials page lists demonstration packaging stock. `/packaging-loans` is a preview for packaging and loaned bags. | Basic packaging stock can remain visible. Advanced packaging workflow stays Phase 2. |
| Loaned bags | Preview capability for loaned and returned bags. | Phase 2 |
| Transport expenses | Expense seed includes delivery expenses. No dedicated transport workflow. | Dedicated workflow is Phase 2 unless included in basic expenses |
| Broker commissions | Payment allocation screen distributes an amount by percentages as a saved template. It is not a broker commission ledger. | Phase 2 unless separately required for Phase 1 |
| Offline draft synchronization | Field Operations shows synchronization states and says IndexedDB drafts, duplicate protection, and retry will be connected in Phase 2. Status: “Not operational”. | Keep as Phase 2 preview |
| Financial permissions | Dashboard hides financial KPIs for selected operational roles in browser code. No server enforcement. | Phase 1 needs server-side basic permissions. Advanced financial permission rules can follow later if outside basic permissions. |
| Manual SMS integration | Receipt has “Send SMS”, which reports that SMS sending is not connected. | Keep disconnected until Phase 2 integration, unless manually required earlier. Do not show delivery as successful. |
| Basic AI inventory assistant | `/gamage-ai` and floating assistant give simulated read-only answers from local demo data. UI says no external AI API is connected. | Keep as Phase 2 preview |
| Reports and analytics | Report component exists, but `/reports` displayed generic placeholder records because its group name does not match the dispatcher condition. Financial statements use illustrative figures. CSV export exists. | Basic Phase 1 operational lists and exports should work. Advanced analytics can remain later. |

Phase 2 preview modules identified in navigation:

- Pepper Processing
- Batch Blending
- Rice Production
- Estate Management
- Export Management
- Cash Float Management
- Payments & Cheques
- Packaging & Loaned Bags
- AI Inventory Assistant

These screens state that they are previews and do not post financial transactions, reserve stock, or create stock movements.

## Cross-cutting gaps

| Gap | Effect |
| --- | --- |
| Source code absent from repository | Original files cannot be maintained until exported from Lovable |
| Browser-only persistence | Devices do not share records |
| No authentication | Business screens are accessible without verified identity |
| No database constraints or transactions | Duplicate posting and inconsistent balances are possible |
| Incomplete Sinhala | Field users cannot rely on a fully translated purchase workflow |
| Demonstration dashboard values | Management figures do not represent actual records |
| Unconfirmed deduction rules | Payable weight and amount cannot be accepted as final business rules |

## Decisions required before implementation

1. Does stalk percentage apply to gross weight or to weight after bag tare?
2. Can raw pepper with stalks also have an approved moisture deduction?
3. Which purchase types allow impurity deductions?
4. Does a cheque reduce outstanding immediately, or only after clearance?
5. Are later supplier payments allocated to specific purchases?
6. Are finished rice quantities counted as units, bags, or kilograms, and is conversion required?
7. Should unapplied advances be tracked separately, as the draft SRS describes?
8. Which roles may view supplier balances and purchase prices?
