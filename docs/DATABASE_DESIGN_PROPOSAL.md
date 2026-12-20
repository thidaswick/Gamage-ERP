# Gamage ERP – Phase 1 Database Design Proposal

Proposal date: 20 December 2026  
Status: design proposal only. No database has been created or connected.

## 1. Current integration state

No Supabase integration is configured in the repository or in the published frontend.

The published application stores demonstration data in browser `localStorage` under `gamage-erp-demo-v1`. Authentication is simulated. There are no database tables, migrations, storage buckets, or row-level security policies.

The existing React interface can be integrated with:

- Supabase Auth for users and sessions
- Supabase PostgreSQL for business records
- Supabase Storage for private attachments
- PostgreSQL functions for atomic purchase, stock, and payment operations
- Row-level security for access restrictions

The original frontend source must be restored before integration.

## 2. Design principles

- Use UUID primary keys internally and separate human-readable reference codes.
- Use `numeric` for weights and money.
- Store weights to 3 decimal places and LKR amounts to 2 decimal places, unless the client approves different precision.
- Store timestamps as `timestamptz` and present business time in Asia/Colombo.
- Record the user and time for business changes.
- Keep confirmed financial and stock history. Corrections use authorized reversal records.
- Enforce permissions in database policies and database functions.
- Calculate confirmed purchase totals on the server using the approved rules.
- Use transactions so related records succeed or fail together.
- Keep Phase 2 structures out of the minimum Phase 1 schema unless an existing screen needs a harmless placeholder.

## 3. Minimum Phase 1 schema

### 3.1 Authentication and access

#### `profiles`

| Column | Type | Notes |
| --- | --- | --- |
| `id` | uuid | Primary key, references `auth.users.id` |
| `full_name` | text | Display name |
| `role_id` | uuid | References `roles.id` |
| `is_active` | boolean | Disabled users lose access |
| `preferred_language` | text | `en` or `si` |
| `created_at`, `updated_at` | timestamptz | |

#### `roles`

| Column | Type | Notes |
| --- | --- | --- |
| `id` | uuid | Primary key |
| `code` | text | Unique role code |
| `name` | text | Existing labels such as Administrator, Owner / Management, Accountant, Field Officer, Warehouse Officer, Production Officer, Export Officer |

#### `permissions` and `role_permissions`

`permissions` stores permission codes such as viewing purchases, confirming purchases, recording payments, viewing financial balances, managing inventory, and managing users.

`role_permissions` links roles to permissions.

The exact permission matrix requires client approval. Users must not be allowed to update their own role.

### 3.2 Customers and suppliers

#### `customers`

| Column | Type | Notes |
| --- | --- | --- |
| `id` | uuid | Primary key |
| `reference_code` | text | Unique, for example `CUS-001` |
| `name` | text | Required |
| `classification` | text | Local, Export, or Both |
| `phone` | text | Displayed telephone |
| `phone_normalized` | text | Digits normalized for search and duplicate checks |
| `email` | text | Optional |
| `address` | text | Optional |
| `payment_terms` | text | Optional; currently displayed but not saved |
| `credit_limit` | numeric(14,2) | Optional; currently displayed but not saved |
| `opening_balance` | numeric(14,2) | Only if opening balances are approved |
| `status` | text | Active or Archived |
| `created_by` | uuid | References profile |
| `created_at`, `updated_at` | timestamptz | |

#### `suppliers`

Use the same contact fields as customers, with supplier category instead of customer classification. `reference_code` is unique.

Supplier outstanding balance should be calculated from confirmed purchases, opening balance if approved, payments, and reversals. Avoid relying on an independently editable balance field.

Indexes:

- unique `reference_code`
- `phone_normalized`
- name search index

Duplicate-name policy should follow the current application behavior only if the client wants names to be unique.

### 3.3 Configuration

#### `paddy_varieties`

| Column | Type | Notes |
| --- | --- | --- |
| `id` | uuid | Primary key |
| `name` | text | Unique |
| `is_active` | boolean | Inactive varieties remain on historical purchases |
| `sort_order` | integer | Display order |

Initial varieties: Samba, Rathu Kakulu, Sudu Kakulu, Kiri Samba.

#### `purchase_settings`

Stores approved defaults:

- default stalk deduction percentage
- default approved moisture deduction percentage
- stalk deduction base, after client confirmation
- allowed stalk presets: 5, 10, 12, 15, 17, with custom percentage allowed

Changes should be restricted to authorized roles and audited.

#### `document_sequences`

| Column | Type | Notes |
| --- | --- | --- |
| `sequence_key` | text | Example: pepper purchase, paddy purchase, batch, payment |
| `period` | text | Year or other agreed period |
| `next_value` | bigint | Incremented transactionally |

References must not be generated from the count of browser records.

### 3.4 Products, warehouses, and inventory

#### `units`

Unit codes such as `kg`, `unit`, and `bag`. Every inventory item references a unit so rice quantities are unambiguous.

#### `warehouses`

Warehouse ID, name, location, and active status. Initial warehouse can be Main Warehouse.

#### `inventory_items`

| Column | Type | Notes |
| --- | --- | --- |
| `id` | uuid | Primary key |
| `sku` | text | Unique |
| `name` | text | Required |
| `item_type` | text | Raw material, packaging, or finished product |
| `category` | text | Pepper, paddy, rice, spices, packaging, or other agreed category |
| `unit_id` | uuid | References unit |
| `minimum_quantity` | numeric(14,3) | Low-stock threshold |
| `is_active` | boolean | |

#### `batches`

| Column | Type | Notes |
| --- | --- | --- |
| `id` | uuid | Primary key |
| `batch_number` | text | Unique if required |
| `inventory_item_id` | uuid | Item received |
| `warehouse_id` | uuid | Location |
| `purchase_id` | uuid | Source purchase, nullable for opening stock |
| `physical_quantity` | numeric(14,3) | Quantity received physically |
| `unit_id` | uuid | Unit of quantity |
| `received_at` | timestamptz | |
| `status` | text | Active or closed |

Current batch balance is derived from stock movements. A stored balance may be maintained inside the same transaction for query performance, provided it always matches the ledger.

#### `stock_movements`

| Column | Type | Notes |
| --- | --- | --- |
| `id` | uuid | Primary key |
| `movement_number` | text | Unique |
| `inventory_item_id` | uuid | Required |
| `batch_id` | uuid | Optional batch |
| `warehouse_id` | uuid | Required |
| `movement_type` | text | Purchase receipt, stock in, stock out, adjustment, damage, return, reversal |
| `quantity_delta` | numeric(14,3) | Positive for receipt, negative for issue |
| `unit_id` | uuid | Required |
| `source_type` | text | Purchase, manual movement, reversal |
| `source_id` | uuid | Source record |
| `reason` | text | Required for adjustments |
| `occurred_at` | timestamptz | |
| `created_by` | uuid | Actor |
| `reversal_of_id` | uuid | Links correction to original movement |

Unique constraint on source type, source ID, and movement purpose prevents a purchase confirmation from inserting its receipt twice.

Movement rows are append-only for normal users.

### 3.5 Purchases

#### `purchases`

| Column | Type | Notes |
| --- | --- | --- |
| `id` | uuid | Primary key |
| `reference_code` | text | Unique, `PP-...` or `PDY-...` |
| `purchase_kind` | text | `pepper` or `paddy` |
| `supplier_id` | uuid | References supplier |
| `supplier_phone` | text | Snapshot at entry |
| `location` | text | Purchase location |
| `purchased_at` | timestamptz | |
| `batch_number` | text | Lot number |
| `purchase_type` | text | Pepper type or paddy variety snapshot |
| `paddy_variety_id` | uuid | Nullable, references variety |
| `gross_weight_kg` | numeric(14,3) | |
| `bag_count` | integer | Non-negative |
| `tare_per_bag_kg` | numeric(14,3) | |
| `total_tare_kg` | numeric(14,3) | Calculated |
| `physical_weight_kg` | numeric(14,3) | Calculated |
| `measured_moisture_pct` | numeric(5,2) | Recorded measurement |
| `stalk_deduction_pct` | numeric(5,2) | |
| `stalk_deduction_kg` | numeric(14,3) | Calculated |
| `approved_moisture_deduction_pct` | numeric(5,2) | Separate from measured moisture |
| `moisture_deduction_kg` | numeric(14,3) | Calculated |
| `impurity_deduction_pct` | numeric(5,2) | |
| `impurity_deduction_kg` | numeric(14,3) | Calculated |
| `payable_weight_kg` | numeric(14,3) | Calculated |
| `price_per_kg` | numeric(14,2) | |
| `total_amount` | numeric(14,2) | Calculated |
| `payment_method` | text | Method selected at purchase |
| `status` | text | Draft, Confirmed, or Reversed |
| `notes` | text | |
| `confirmed_at` | timestamptz | |
| `confirmed_by` | uuid | |
| `created_by` | uuid | |
| `created_at`, `updated_at` | timestamptz | |
| `idempotency_key` | uuid | Unique per submission where used |

Constraints:

- non-negative weights, bag count, and price
- percentages between 0 and 100
- total tare not greater than gross weight
- confirmed purchases require positive gross weight and price, matching current validation if retained
- unique reference code

Store calculation results at confirmation so later changes to default settings do not alter historical purchases.

### 3.6 Supplier payments

#### `supplier_payments`

| Column | Type | Notes |
| --- | --- | --- |
| `id` | uuid | Primary key |
| `payment_number` | text | Unique |
| `supplier_id` | uuid | Required |
| `amount` | numeric(14,2) | Greater than zero |
| `method` | text | Cash, bank transfer, cheque, advance, or agreed methods |
| `status` | text | Pending, cleared, cancelled, or reversed, according to approved rules |
| `paid_at` | timestamptz | |
| `reference` | text | Bank or cheque reference |
| `notes` | text | |
| `idempotency_key` | uuid | Unique |
| `created_by` | uuid | |
| `created_at` | timestamptz | |

#### `supplier_payment_allocations`

| Column | Type | Notes |
| --- | --- | --- |
| `id` | uuid | Primary key |
| `payment_id` | uuid | References payment |
| `purchase_id` | uuid | References purchase |
| `amount` | numeric(14,2) | Allocated amount |

Allocation allows purchase outstanding and supplier outstanding to be calculated from the same payment records.

Unapplied advances can remain unallocated if the client confirms separate tracking of advances.

Initial advance and payment entered during purchase confirmation should create payment records and allocations in the confirmation transaction.

### 3.7 Attachments and audit

#### `attachments`

| Column | Type | Notes |
| --- | --- | --- |
| `id` | uuid | Primary key |
| `owner_type` | text | Customer, supplier, or purchase |
| `owner_id` | uuid | Related record |
| `storage_path` | text | Private Storage object path |
| `file_name` | text | Original name |
| `mime_type` | text | Validated type |
| `size_bytes` | bigint | Validated size |
| `uploaded_by` | uuid | |
| `created_at` | timestamptz | |

Use a private bucket. Access requires an authenticated user with permission for the related record. Restrict allowed MIME types and file size.

Include attachments only if Phase 1 requires stored supporting documents. The current interface accepts a file selection but stores only its name.

#### `audit_logs`

| Column | Type | Notes |
| --- | --- | --- |
| `id` | uuid | Primary key |
| `actor_id` | uuid | User |
| `action` | text | Action name |
| `entity_type` | text | Record type |
| `entity_id` | uuid | Record |
| `before_data` | jsonb | Previous values where relevant |
| `after_data` | jsonb | New values where relevant |
| `created_at` | timestamptz | |

Audit rows are not editable by ordinary users.

### 3.8 Company settings

`company_settings` stores company name and display preferences needed by existing settings and receipts. Language preference can remain per user.

## 4. Relationships

```text
auth.users 1 ─ 1 profiles * ─ 1 roles 1 ─ * role_permissions * ─ 1 permissions

suppliers 1 ─ * purchases
suppliers 1 ─ * supplier_payments 1 ─ * supplier_payment_allocations * ─ 1 purchases

purchases 1 ─ 0..1 batches
inventory_items 1 ─ * batches
inventory_items 1 ─ * stock_movements
batches 1 ─ * stock_movements
warehouses 1 ─ * stock_movements

paddy_varieties 1 ─ * purchases
```

Customers remain available for registration and history. Sales invoices are present in the prototype, but they are not required to complete the listed Phase 1 purchasing scope. Add invoice tables only if Phase 1 dashboard revenue and customer outstanding must be operational from sales records. If included, invoice and customer payment tables should follow the same allocation and permission principles.

## 5. Atomic database operations

### 5.1 Confirm purchase

Function: `confirm_purchase(purchase_id, idempotency_key)`

Within one transaction:

1. Verify the authenticated user has permission to confirm purchases.
2. Lock the purchase row.
3. If it is already confirmed, return the existing result without creating more records.
4. Reject purchases that are reversed or otherwise ineligible.
5. Validate supplier, quantities, percentages, price, and payments.
6. Recalculate tare, physical weight, deductions, payable weight, total, paid amount, and outstanding amount using approved rules.
7. Set status to Confirmed and record confirmer and confirmation time.
8. Insert the batch with physical weight.
9. Insert one purchase-receipt stock movement.
10. Insert initial payment records and allocations.
11. Insert an audit record.
12. Commit all changes together.

A unique constraint on the receipt movement’s source prevents duplicate stock posting if the function is retried.

Confirmed purchase inputs must be protected from edits that would leave stock and balances inconsistent. Drafts may be edited. Corrections to confirmed purchases require a reversal transaction.

### 5.2 Record stock movement

Function: `record_stock_movement(...)`

Within one transaction:

1. Check permission.
2. Check idempotency key.
3. Lock the affected inventory balance or batch.
4. Validate quantity, unit, warehouse, and movement type.
5. Reject an outgoing movement that would make stock negative, unless an approved exception exists.
6. Insert the movement.
7. Update any maintained balance.
8. Insert an audit record.

Transfers, if retained, should write linked outgoing and incoming movements for source and destination warehouses.

### 5.3 Record supplier payment

Function: `record_supplier_payment(...)`

Within one transaction:

1. Check permission to record payments.
2. Reject a repeated idempotency key by returning the original payment.
3. Lock the supplier and allocated purchases.
4. Validate amount and payment method.
5. Validate allocations do not exceed payment amount or purchase outstanding, according to approved overpayment rules.
6. Insert the payment.
7. Insert allocations.
8. Apply cheque status according to the approved rule.
9. Insert an audit record.

Outstanding balances are queried from confirmed purchases and cleared allocated payments.

### 5.4 Reverse confirmed transaction

If corrections are required, an authorized reversal function should create compensating stock movements and payment effects, mark the original record reversed, and retain history. It should be idempotent.

## 6. Access control

Enable row-level security on every application table.

| Operation | Proposed control |
| --- | --- |
| Read business records | Authenticated active users with the relevant view permission |
| Create and edit customers and suppliers | Users permitted to manage contacts |
| Create purchase drafts | Purchasing and field roles permitted to enter purchases |
| Confirm purchases | Roles permitted to confirm; enforced inside the function |
| Record supplier payments | Finance roles permitted to pay suppliers |
| View balances and prices | Roles permitted to view financial data |
| Change stock | Warehouse roles permitted to adjust inventory |
| Manage users and roles | Administrator only |
| Read attachments | Users allowed to view the owning record |
| Change audit logs | Denied to application users |

Database functions that perform posting should check permissions themselves. Functions that bypass row-level security must not trust a role value sent by the browser.

The anonymous browser key may be used by the frontend. The service-role key must remain on the server and must not be included in frontend code or the repository.

Financial visibility must apply to tables, views, dashboard queries, exports, and attachments.

## 7. Dashboard queries

Use views or query functions based on stored records:

- Pepper stock: sum of pepper batch movement quantities in kilograms.
- Paddy stock: sum of paddy batch movement quantities in kilograms.
- Rice stock: sum of finished rice quantities in the agreed unit.
- Supplier outstanding: confirmed purchase totals minus cleared allocated payments, adjusted for approved opening balances and reversals.
- Customer outstanding: open customer invoices minus allocated receipts, if sales records are included.
- Low stock: one query over inventory items whose balance is below minimum quantity. KPI, badge, and list use this same result, including packaging only when packaging is part of that inventory set and is actually below its threshold.

Revenue, expenses, and profit should use actual sales, expenses, and purchases according to an agreed accounting definition. Until that definition is available, the dashboard should label unsupported figures as unavailable rather than substitute fixed demonstration amounts.

## 8. Frontend integration points

| Existing frontend behavior | Database operation |
| --- | --- |
| Demo context loaded from localStorage | Load authorized records from Supabase |
| Login form | Supabase Auth sign-in |
| Sign out navigation | Supabase Auth sign-out |
| Demo role switch | Read role from profile; administration changes roles separately |
| Customer and supplier save | Insert or update contact tables |
| Contact search | Query name, normalized phone, and reference code |
| Save purchase draft | Insert or update draft purchase |
| Confirm purchase | Call `confirm_purchase` |
| Record supplier payment | Call `record_supplier_payment` |
| Stock movement form | Call `record_stock_movement` |
| Batch inventory and movement history | Query batches and stock movements |
| Purchase receipt | Read confirmed purchase and payment allocations |
| Attachment selection | Upload to private Storage and save attachment metadata |
| Purchase settings and varieties | Read and update configuration tables |
| Dashboard | Read aggregate queries |
| Activity list | Read permitted audit records |

Keep existing components and replace their data operations.

## 9. Migration and demonstration data

- Add migrations to source control after implementation is approved.
- Use a development Supabase project for implementation and testing.
- Do not import fictional demonstration balances as production opening balances without approval.
- Production data setup requires client-approved users, suppliers, customers, inventory, and opening balances.
- Configure backups and test restoration before production use.

## 10. Open decisions affecting schema

1. Stalk deduction base: gross weight or weight after tare.
2. Combination of stalk and approved moisture deductions.
3. Purchase types that allow impurity deduction.
4. Cheque recognition and clearance.
5. Allocation of payments and treatment of unapplied advances.
6. Unit used for finished rice.
7. Batch-number uniqueness.
8. Role permission matrix and financial visibility.
9. Whether attachments must be stored in Phase 1.
10. Whether customer invoices and customer outstanding are required in the Phase 1 dashboard.
