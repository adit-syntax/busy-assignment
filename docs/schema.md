# Schema

I used MongoDB with Mongoose, organized into six collections.

## Collections and fields

1. **users**
   - `_id`: ObjectId
   - `name`: String
   - `email`: String (unique, lowercase)
   - `passwordHash`: String
   - `role`: String (`MANAGER` | `CONTRACTOR`)
   - `createdAt`, `updatedAt`: Date

2. **units**
   - `_id`: ObjectId
   - `unitNumber`: String (unique)
   - `address`: String
   - `monthlyRent`: Number (`>= 1`)
   - `tenantName`: String
   - `isArchived`: Boolean (indexed, default `false`)
   - `archivedAt`: Date | null
   - `createdAt`, `updatedAt`: Date

3. **rentpayments**
   - `_id`: ObjectId
   - `unitId`: ObjectId (ref `Unit`, indexed)
   - `month`: String (`YYYY-MM`, indexed)
   - `amount`: Number (`> 0`)
   - `recordedBy`: ObjectId (ref `User`)
   - `note`: String
   - `createdAt`, `updatedAt`: Date

4. **maintenancerequests**
   - `_id`: ObjectId
   - `unitId`: ObjectId (ref `Unit`, indexed)
   - `description`: String
   - `priority`: String (`LOW` | `MEDIUM` | `HIGH` | `URGENT`, indexed)
   - `status`: String (`REPORTED` | `TRIAGED` | `SCHEDULED` | `RESOLVED`, indexed)
   - `assignedContractorIds`: `[ObjectId]` (ref `User`, indexed)
   - `createdBy`: ObjectId (ref `User`)
   - `resolvedAt`: Date | null (indexed)
   - `createdAt`, `updatedAt`: Date

5. **maintenanceevents**
   - `_id`: ObjectId
   - `requestId`: ObjectId (ref `MaintenanceRequest`, indexed)
   - `eventType`: String (`CREATED` | `DETAILS_UPDATED` | `STATUS_CHANGED` | `CONTRACTOR_ASSIGNED` | `CONTRACTOR_UNASSIGNED` | `NOTE_ADDED`)
   - `actorId`: ObjectId (ref `User`)
   - `actorName`: String
   - `actorRole`: String
   - `fromValue`, `toValue`: String | null
   - `targetContractorId`: ObjectId | null
   - `targetContractorName`: String | null
   - `note`: String | null
   - `createdAt`: Date

6. **alertdismissals**
   - `_id`: ObjectId
   - `unitId`: ObjectId (ref `Unit`)
   - `month`: String (`YYYY-MM`)
   - `dismissedBy`: ObjectId (ref `User`)
   - `dismissedAt`: Date
   - Compound unique index on `(unitId, month)`

## Relationships

- **One-to-many:**
  - One `Unit` has many `RentPayment` records.
  - One `Unit` has many `MaintenanceRequest` records.
  - One `MaintenanceRequest` has many `MaintenanceEvent` timeline records.
  - One `Unit` can have many `AlertDismissal` records (at most one per month).
- **Many-to-many:**
  - `MaintenanceRequest` and `User` (contractors) via `assignedContractorIds` array on `MaintenanceRequest`.

## Database constraints vs application constraints

- **Enforced in the database / schema:** Unique `users.email`, unique `units.unitNumber`, unique `(unitId, month)` on `alertdismissals`, required fields, enum values for status/priority/role, `amount > 0`, and Mongoose `pre` hooks blocking updates/deletes on `maintenanceevents`.
- **Enforced in application code:** State transition rules (for example, requiring a contractor before `SCHEDULED`, and reopening `RESOLVED` to `TRIAGED`), role checks (`MANAGER` vs `CONTRACTOR`), grace-period overdue calculation, and preventing removal of the last contractor on a `SCHEDULED` request. These depend on combining state across fields or the current user/date, which is clearer and easier to test with helpful error messages in Express services.

## Deliberate denormalisation

- **`actorName`, `actorRole`, and `targetContractorName` on `MaintenanceEvent`:** Stored as plain strings at write time so the audit timeline stays fast to read and remains accurate even if a user later changes their display name.
- **`assignedContractorIds` directly on `MaintenanceRequest`:** Stored as an ObjectId array instead of a separate join collection so server-side filtering by contractor and checking contractor access on a single request need no extra join step.

## What would break first at 100x data

1. **Regex text search on `MaintenanceRequest.description`:** Case-insensitive `$regex` scans every matching document. At 100x requests, this would slow down and need a MongoDB text index or Atlas Search.
2. **Rent alerts and dashboard overdue check:** Each call loads every active unit, runs a current-month payment aggregation, and compares the totals in application memory. At 100x units, we would want cached monthly unit balances or a dedicated summary collection updated on each payment write, plus a small TTL cache on `/api/alerts/count`.
