# Gamage ERP – Phase 1 Implementation Plan

Plan date: 20 December 2026  
Status: proposal for review. Implementation has not started.

## 1. Objective

Continue the existing Lovable frontend and deliver a reliable Phase 1 for Gamage Spices. Preserve the approved visual design. Connect the existing screens to secure authentication and a shared PostgreSQL database.

Phase 2 modules remain previews.

## 2. Starting condition

The repository currently contains no application source and no commits. GitHub repository `thidaswick/Gamage-ERP` is empty.

The published frontend at https://snapshot-shape-to-software.lovable.app/ demonstrates the approved interface and contains browser-local purchasing logic.

**Prerequisite:** export the original Lovable source project and add it to this repository. The export should include `package.json`, the lock file, source files, styles, and configuration. Implementation against reconstructed minified bundles would risk changing the approved interface and losing maintainable source structure.

If the original source cannot be exported, that limitation must be reviewed before choosing another recovery method.

## 3. Deadline assessment

The requested Phase 1 target is 24 December 2026. The audit date is 20 December 2026, leaving four calendar days.

That deadline is not achievable for a reliable production Phase 1 on the evidence available.

Reasons:

- The source is not in the repository.
- Authentication is simulated.
- All business data is stored in one browser.
- No database, migrations, access policies, or transactional posting exist.
- Purchase, payment, stock, dashboard, and translation defects remain.
- Deduction and payment rules still need client confirmation.
- No automated tests exist in the repository.
- Android and Windows browser acceptance has not been verified.
- Client acceptance testing needs time after implementation.

Estimated remaining effort for reliable Phase 1: **14–20 developer-days**, after the original source is available. This excludes waiting time for client decisions, account provisioning, and user acceptance.

A smaller demonstration milestone could be discussed separately. It should not be described as completed secure Phase 1.

## 4. Scope priorities

### Include in Phase 1

1. Recover and preserve the existing frontend.
2. Secure login and basic role permissions enforced by the database.
3. Customer and supplier management.
4. Search by name, telephone number, and reference code.
5. Pepper purchases for raw pepper with stalks, threshed raw pepper, and dry pepper.
6. Paddy purchases with configurable varieties.
7. Gross weight, bag tare, approved deductions, physical weight, payable weight, price, and total.
8. Advance, partial, and full supplier payments, with consistent outstanding balances.
9. Batch numbers and basic inventory.
10. Stock movement history.
11. Printable purchase receipts.
12. Mobile-friendly field purchase entry.
13. Executive dashboard based on stored records for Phase 1 figures.
14. English and Sinhala labels for Phase 1 screens.
15. Verification on Android Chrome and Windows Chrome and Edge.

### Keep outside Phase 1 implementation

Leave these as existing previews or deferred work:

- advanced pepper processing, maturity, actual threshing, drying, cleaning, grading, light berries, and GL grading
- batch blending, weighted average costing, and re-drying
- estate management
- paddy drying, parboiling, rice milling, and by-products
- export orders, trade terms, documents, barcodes, and dispatch
- cash float reconciliation and full cheque lifecycle
- loaned bags
- broker commissions
- offline synchronization
- SMS gateway
- external AI assistant
- advanced analytics and full accounting

Basic stock adjustments required to keep Phase 1 inventory accurate should be included. Re-drying workflows remain Phase 2.

## 5. Design preservation

Keep the existing:

- green and gold branding
- sidebar layout
- dashboard design
- typography
- cards and tables
- form layouts
- dialogs
- mobile navigation
- dark and light modes
- language switcher

Changes should connect data and correct behavior within those components. Remove demonstration-only claims only when the corresponding behavior is real. Keep Phase 2 labels on preview screens.

## 6. Implementation sequence

### Step 0 – Restore source and establish a baseline

- Import the original Lovable source without redesign.
- Record dependency versions from `package.json` and the lock file.
- Run the existing type check, lint, tests, and build.
- Compare the local build with the published design.
- Confirm open business rules with the client.

Exit condition: source builds locally and matches the approved interface.

Estimated effort: 0.5–1 day, if the export is available.

### Step 1 – Database foundation and authentication

- Create a development Supabase project only after approval. Do not create a production database during audit.
- Add schema migrations for Phase 1.
- Enable Supabase Auth.
- Add user profiles and roles.
- Enable row-level security.
- Replace demonstration login with real sign-in and sign-out.
- Protect application routes.
- Remove the ability for users to grant themselves another role from the profile menu.
- Keep role names aligned with the existing role list where suitable.

Exit condition: unauthenticated users cannot read business data, and each role can access only permitted operations.

Estimated effort: 2–3 days.

### Step 2 – Customers, suppliers, and search

- Connect existing customer and supplier forms to database tables.
- Save address, payment terms, and other fields displayed by the approved form when they are required.
- Enforce unique reference codes.
- Preserve duplicate checks for name and telephone where agreed.
- Support archive without deleting history.
- Search name, normalized telephone number, and reference code.
- Show supplier purchase and payment history using record IDs.

Estimated effort: 1–1.5 days.

### Step 3 – Purchase rules and calculations

- Reuse the existing purchase form and live breakdown.
- Confirm deduction order and stalk percentage base.
- Keep measured moisture separate from approved moisture deduction.
- Store the inputs and calculated results used at confirmation.
- Use decimal database values for weights and money.
- Use Asia/Colombo for business date and time defaults and display.
- Generate purchase references and batch numbers with database sequences.
- Enforce unique batch numbers if the client requires uniqueness.

Estimated effort: 1.5–2 days, including agreed calculation tests.

### Step 4 – Atomic purchase confirmation and inventory

- Confirm a purchase through one database function.
- In the same transaction:
  - lock the purchase
  - reject a purchase that is already confirmed
  - recalculate and validate values on the server
  - mark the purchase confirmed
  - create the batch
  - create one stock receipt movement
  - record initial payments
  - update supplier liability
  - write an audit entry
- Prevent confirmed purchases from returning to draft without an authorized reversal that also reverses stock and balances.
- Make stock movement history include purchase receipts, issues, and adjustments.
- Prevent negative stock where outgoing movements are not allowed.
- Display units explicitly.

Estimated effort: 2–3 days.

### Step 5 – Supplier payments and outstanding balances

- Record payments against suppliers and allocate them to purchases, if allocation is confirmed.
- Support advance, partial, and full payments.
- Reject invalid amounts and overpayments unless overpayment handling is approved.
- Apply the agreed cheque rule.
- Derive outstanding balances from purchases and allocated payments.
- Prevent duplicate payment submission with an idempotency key.
- Make purchase outstanding, supplier balance, payment history, and dashboard totals agree.

Estimated effort: 1.5–2 days.

### Step 6 – Receipts, attachments, and field entry

- Keep the receipt layout and browser print action.
- Include deduction details required on the receipt.
- Test A4 printing. Add thermal formatting only if required for Phase 1.
- Store permitted attachments in private Supabase Storage if attachments are required.
- Validate file type and size on the server side.
- Connect field purchase entry to the same database operations.
- Keep offline synchronization as a Phase 2 preview.
- Keep SMS unavailable and clearly unsent until integrated.

Estimated effort: 1–1.5 days.

### Step 7 – Dashboard and language

- Calculate dashboard Phase 1 figures from database records.
- Use one low-stock query for the KPI, badge, and alert list.
- Remove the hardcoded packaging alert.
- Define rice units and label them consistently.
- Apply selected date ranges to records that support date filtering.
- Identify unavailable financial metrics instead of presenting fixed demonstration totals as actual results.
- Translate Phase 1 navigation, purchase forms, validation messages, receipts, and dashboard labels into Sinhala.
- Preserve English.

Estimated effort: 2–2.5 days.

### Step 8 – Verification and acceptance

- Add tests for calculations, confirmation idempotency, payments, permissions, and stock.
- Run type checking, lint, tests, and production build.
- Test workflows in Android Chrome, Windows Chrome, and Windows Edge.
- Test mobile and desktop layouts, dark and light modes, both languages, and printing.
- Complete client acceptance against the checklist below.

Estimated effort: 2–3 days.

## 7. Effort summary

| Work | Estimated developer-days |
| --- | --- |
| Source restoration and baseline | 0.5–1 |
| Database, authentication, permissions | 2–3 |
| Customers, suppliers, search | 1–1.5 |
| Purchase rules and calculations | 1.5–2 |
| Confirmation and inventory | 2–3 |
| Supplier payments and balances | 1.5–2 |
| Receipts, attachments, field entry | 1–1.5 |
| Dashboard and Sinhala | 2–2.5 |
| Testing and acceptance support | 2–3 |
| **Total** | **13.5–19.5**, reported as a planning range of **14–20 developer-days** |

The range assumes one developer, available source code, a development Supabase project, and timely decisions on business rules. Delays in source recovery or rule confirmation extend the schedule.

## 8. Reusable existing components

| Existing part | Reuse |
| --- | --- |
| Application shell and sidebar | Preserve layout and navigation |
| Dashboard layout | Preserve cards and panels; replace data sources |
| Login layout | Preserve appearance; connect Supabase Auth |
| Customer and supplier lists, forms, and dialogs | Preserve; connect persistence and save missing fields |
| Pepper and paddy purchase form | Preserve fields and breakdown |
| Purchase calculation | Reuse after deduction rules are confirmed; repeat validation on the server |
| Purchase receipt | Preserve layout and print behavior |
| Field Operations page | Preserve mobile entry layout |
| Inventory tables and movement dialog | Preserve; connect to inventory ledger |
| Language and theme controls | Preserve |
| UI dialogs, buttons, tables, badges, and notifications | Preserve |
| Phase 2 preview pages | Preserve as previews |

## 9. Mock services to replace

| Current behavior | Replacement |
| --- | --- |
| localStorage demo state | Supabase PostgreSQL queries and mutations |
| Demonstration login | Supabase Auth |
| Role selection in profile menu | Role assigned to authenticated user and enforced by policies |
| Purchase confirmation state update | Transactional database function |
| Supplier payment state update | Transactional payment function with allocation |
| Manual stock movement state update | Transactional stock movement function |
| Generic record creation and editing | Validated database writes |
| File name stored locally | Private Storage object, if attachments are in scope |
| Local activity list | Audit log with actor and timestamp |
| Fixed dashboard figures | Queries over actual records |
| Generated placeholder module rows | Real records, empty states, or retained Phase 2 previews |

## 10. Acceptance test checklist

### Source and design

- [ ] Original Lovable source is present in the repository.
- [ ] Type check, lint, available tests, and production build complete successfully.
- [ ] Green and gold branding, sidebar, dashboard, typography, forms, dialogs, and mobile navigation match the approved design.
- [ ] Light and dark modes work.
- [ ] Phase 2 screens remain identified as previews.

### Authentication and permissions

- [ ] Invalid credentials are rejected.
- [ ] Unauthenticated access to business routes and data is denied.
- [ ] Sign out ends the session.
- [ ] Users cannot change their own role through the interface or direct database requests.
- [ ] Restricted roles cannot read or change unauthorized financial records.
- [ ] Disabled users cannot sign in.

### Customers and suppliers

- [ ] Customer can be registered, viewed, edited, and archived.
- [ ] Supplier can be registered, viewed, edited, and archived.
- [ ] Reference codes are unique.
- [ ] Search finds records by name, telephone number, and reference code.
- [ ] Telephone search works across agreed formatting differences.
- [ ] Supplier profile shows purchase and payment history for that supplier.

### Purchases

- [ ] Pepper purchase accepts Raw Pepper with Stalks, Threshed Raw Pepper, and Dry Pepper.
- [ ] Paddy purchase accepts configured varieties, and an authorized user can add a variety.
- [ ] Total tare equals bag count multiplied by tare per bag.
- [ ] Physical weight equals gross weight minus total tare.
- [ ] Stalk options include 5%, 10%, 12%, 15%, 17%, and custom percentage.
- [ ] Stalk deduction uses the client-approved base.
- [ ] Measured moisture is recorded separately from approved moisture deduction.
- [ ] Approved moisture and impurity deductions follow confirmed applicability rules.
- [ ] Physical and payable weights are both stored and displayed.
- [ ] Total equals payable weight multiplied by price per kilogram under the approved rounding rule.
- [ ] Invalid weights, percentages, prices, and excessive initial payments are rejected.
- [ ] Drafts do not change stock or supplier balances.
- [ ] Confirming a purchase twice creates one batch and one receipt movement.
- [ ] A confirmed purchase cannot be changed back to draft and posted again without an authorized reversal.
- [ ] Purchase reference and batch number are unique as agreed.
- [ ] Two devices see the same confirmed purchase.

### Payments and balances

- [ ] Advance, partial, and full payments can be recorded.
- [ ] Multiple payments retain separate history.
- [ ] Outstanding equals agreed purchase amount minus allocated cleared payments, subject to the approved advance rule.
- [ ] Purchase outstanding, supplier outstanding, and dashboard supplier outstanding agree.
- [ ] Duplicate payment submission does not create duplicate payments.
- [ ] Payment above outstanding follows the approved rule.
- [ ] Cheque status follows the approved clearance rule.

### Inventory

- [ ] Confirmed purchase adds physical weight to batch inventory once.
- [ ] Stock movement history includes that receipt.
- [ ] Movement history records later stock changes.
- [ ] Unauthorized negative stock is rejected.
- [ ] Direct edits cannot silently change stock without history.
- [ ] Rice quantities display the agreed unit.
- [ ] Low-stock KPI, badge, and alert list use the same records and show the same count.

### Receipts and field use

- [ ] Purchase receipt prints supplier, date and time, reference, batch, weights, deductions, rate, total, paid amount, and balance.
- [ ] Draft receipt is identified as a draft.
- [ ] Field purchase entry works on a narrow mobile layout.
- [ ] Field entries are available to authorized office users from the shared database.

### Dashboard, language, and browsers

- [ ] Dashboard Phase 1 quantities and balances come from stored records.
- [ ] Date filters apply to the records they claim to filter.
- [ ] Phase 1 screens display English and Sinhala according to the selected language.
- [ ] Core workflows pass in Android Chrome.
- [ ] Core workflows pass in Windows Chrome.
- [ ] Core workflows pass in Windows Edge.
- [ ] Purchase date and time use Asia/Colombo.

## 11. Approval gate

Implementation should begin only after review and approval of:

- this plan
- source-code recovery
- database design proposal
- unresolved calculation and payment rules
- achievable delivery date
