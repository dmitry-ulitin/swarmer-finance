# Owner next to other people's accounts in TransactionList

**Approaches considered:** (a) frontend-only lookup in `AccountsState.accounts()` — rejected: transfer peers the user cannot reach are missing there and stay unlabelled; (b) backend sends `owner_name` + `access_level` per transaction account — chosen.

## Context
The account tree (`frontend/src/app/core/account-tree.ts` `withOwnerSuffix`) and the filter chips
(`selectedAccountChips`) label someone else's account `Name (Owner)` (rule: access level < 3 and
`owner_name` known). The transaction list shows only bare names (`core/transactions.state.ts`
`accountName()`), so a shared "Bank" looks like the user's own. The frontend can't fix this from
`AccountsState` alone: a transfer peer the user cannot reach isn't there. So the backend sends
`owner_name` and `access_level` on each `TransactionAccount`, and the list shows
`Bank (Bob)`, `Bank (Bob) → Cash`, `Cash → Savings (Alice)`.

## Backend
1. `backend/src/types/index.ts` `TransactionAccount`: add `owner_name: string` and
   `access_level?: AccessLevel | null` (null = caller can't reach the account; set by the list only).
2. `backend/src/db/queries/transactions.ts` `WITH_DETAILS_SQL`: `LEFT JOIN users du ON du.id = da.user_id`,
   same `cu2`/`cau` for `ca`; select `debit_account_owner_name`, `credit_account_owner_name`; add them to
   `TransactionRow` and to the account objects in `toDTO` (so create/update responses carry it too).
3. `backend/src/services/transactions.ts`:
   - `findVisible` uses `getAccessMap` (from `services/access.ts`) instead of `getAccessibleAccountIds`,
     returns `accessMap` alongside `accessibleIds = [...map.keys()]` (export.ts unaffected).
   - `getTransactions` stamps `access_level: accessMap.get(id) ?? null` on both accounts of each row
     (small helper next to `withBalance`) before `toDecimalTransactionDTO`.
   Level is per-caller, so it lives in the service, not the shared SQL used by create/update
   (the frontend reloads the list after those anyway).
4. CLAUDE.md: one line under the transactions section about the new fields.

## Frontend
1. `models/transaction.ts` `TransactionAccount`: `owner_name?: string; access_level?: AccessLevel | null`.
2. `core/transactions.state.ts` `accountName()`: each side becomes
   `label(a) = a.owner_name && (a.access_level ?? 0) < 3 ? `${a.name} (${a.owner_name})` : a.name`
   — same rule as the tree; an unreachable peer (null) is always someone else's, so it gets the owner.
3. Template unchanged (`{{ t.accountName }}`).

## Tests
- Backend `src/test/transactions.test.ts` (list): Alice shares a READ account with Bob; Bob's list shows
  that account with `owner_name: 'Alice'`, `access_level: 1`; own account `access_level: 4`; a transfer
  to an account Bob can't reach has `access_level: null` and the owner's name.
- Frontend transactions.state spec: `viewTransactions` gives `Bank (Bob)` for level 1, no suffix for
  levels 3/4, `Cash → Savings (Alice)` for a null-level peer.

## Verification
- `cd backend && npx jest --testPathPatterns=transactions`, then `npm test`; `npm run build`.
- `cd frontend && npx ng test --watch=false --include=src/app/core/transactions.state.spec.ts`, then `npm test`.
- Short spec `docs/superpowers/specs/2026-12-13-transaction-list-owner-design.md` written from this plan before coding.
