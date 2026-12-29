# Security Specification — Flour & Ledger

## 1. Data Invariants
1. **Strict Ownership**: Every document under `/users/{userId}`, `/users/{userId}/transactions/{transactionId}`, and `/users/{userId}/categoryBudgets/{categoryId}` belongs exclusively to `request.auth.uid == userId`.
2. **No PII Leakage**: User profiles omit `email`, `phone`, and `address`, and remain strictly private to their owner.
3. **Verified Identity**: All read/write operations require an authenticated user with `request.auth.token.email_verified == true`.
4. **Parent Existence**: Transactions and category budgets can only be created if the parent `/users/{userId}` document exists.
5. **Type & Boundary Integrity**: All string fields have explicit `size()` limits, `amount` and `monthlyLimit` must be positive numbers within `(0, 10000000]`, and `category` values must match valid bakery category enums paired with the correct `type` (`income` vs `expense`).
6. **Temporal Integrity**: `createdAt` must equal `request.time` on create and remain immutable on update; `updatedAt` must equal `request.time` on both create and update.
7. **Zero Shadow Fields**: Create enforces both `hasAll` and `hasOnly`; update enforces `affectedKeys().hasOnly(...)` per named action.
8. **ID Hardening**: Document IDs (`userId`, `transactionId`, `categoryId`) must satisfy `isValidId()`.

## 2. The "Dirty Dozen" Attack Payloads
1. **Cross-Tenant Read**: User B attempts `get` / `list` on `/users/userA/transactions` -> `PERMISSION_DENIED`.
2. **Cross-Tenant Write**: User B attempts `create` on `/users/userA/transactions/tx1` -> `PERMISSION_DENIED`.
3. **Identity Spoofing**: User A creates transaction with `ownerId: "userB"` -> `PERMISSION_DENIED`.
4. **Unverified Email**: Authenticated user with `email_verified: false` writes a transaction -> `PERMISSION_DENIED`.
5. **Shadow Field Injection**: User A creates transaction with extra `isAdmin: true` -> `PERMISSION_DENIED`.
6. **Negative Amount Poisoning**: User A sets `amount: -500` or `amount: 0` -> `PERMISSION_DENIED`.
7. **Category/Type Mismatch**: User A sets `type: "income"` with `category: "ingredients"` -> `PERMISSION_DENIED`.
8. **Oversized String DoS**: User A sets `title` to 500 chars or `notes` to 2000 chars -> `PERMISSION_DENIED`.
9. **Bad Date Format**: User A sets `date: "12/28/2026"` instead of `YYYY-MM-DD` -> `PERMISSION_DENIED`.
10. **Forged Timestamp**: User A sets `createdAt` or `updatedAt` to a client timestamp != `request.time` -> `PERMISSION_DENIED`.
11. **Immutable Field Mutation**: User A updates `ownerId` or `createdAt` on an existing transaction -> `PERMISSION_DENIED`.
12. **Poisoned Document ID**: User A creates transaction at ID containing spaces/symbols or > 128 chars -> `PERMISSION_DENIED`.
