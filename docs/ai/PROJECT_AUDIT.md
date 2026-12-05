# Gamenix365 project audit

Snapshot from 2026-12-05, Seoul time. This is the index for the audit of `gamenix365` and `gamenix365-next`, with the local `petora-backend` and `petora-next` repositories used for provenance.

## Overall condition

The existing stack is suitable for an incremental refactor. The storefront, account pages and dashboards have established layouts. The main architectural gap is that order status, stock deduction, points, payment and seller fulfillment describe different business events but do not form a consistent workflow. Authentication and authorization are spread across JWT claims, several guards, service checks and browser session refresh. The current GraphQL interface is broadly aligned with the frontend. Its unresolved problems are primarily policy, persistence, and runtime behavior.

| Finding | Evidence | Impact |
| --- | --- | --- |
| Partial order writes and partial processing effects | `OrderService.createOrder` writes the order before independently creating items. `updateOrder` updates status before stock and points and returns early on the same status. | Interrupted orders can have missing items, partial stock deductions or missing points. A repeat request may not repair the result. |
| Payment and order processing can diverge | The buyer can move a PAUSE order to PROCESS independently of payment. Direct KakaoPay cancellation is limited to PAUSE. | Confirming an unpaid order can deduct stock and remove the standard payment entry point. Seller fulfillment and refund authority need an explicit policy. |
| Session checks vary by operation | `AuthService.verifyToken` checks the signed token. `RolesGuard` uses its role claim. Some services also read live account state. | Role and account changes are enforced inconsistently while old tokens are still valid. |
| Admin support routes are scaffolds | The FAQ, inquiry and notice tables render placeholder rows. The schema has no support administration roots. | Their controls cannot manage support records. |
| External KakaoPay validation remains open | The November 2 provider attempt was rejected before a TID. This audit could not reach the local API or frontend. | Checkout logic passes fixtures. Provider setup and a completed sandbox payment still need current verification. |

## Evidence and repository inventory

| Repository | Structure and application boundary |
| --- | --- |
| `gamenix365` | Nest CLI monorepo. `apps/gamenix-api` serves Apollo GraphQL, HTTP health/static media and raw WebSockets. `apps/gamenix-batch` runs scheduled ranking with shared API models. Mongoose schemas live in API `src/schemas` and `src/libs/schemas`; DTOs and enums are under `src/libs`. Jest, lockfile `package-lock.json`, and one read-only currency audit script. |
| `gamenix365-next` | Next.js 14 Pages Router and React 18. `pages` is the route layer, `libs/components` contains UI, `apollo` contains the client and documents, `scss` contains MUI theme and responsive styles, `public` contains assets and locales. Yarn lockfile, eight standalone regression scripts. |
| Petora references | Backend head `e4a7811`, frontend head `0b094c2`. Compared source structure and the copy/adaptation history. Gamenix's payment is currently direct KakaoPay. Petora's PortOne service is historical provenance. |

- Current offline checks passed with installed Node 20.19.0. Backend API and batch and frontend Yarn TypeScript all passed. Backend Jest had 507 passing cases and four opt-in MongoDB skips. Application boot/e2e smoke suites were excluded. All eight frontend regression scripts passed against fixtures or pure functions. The shop-name suite emitted a missing i18next test-instance warning and passed its assertions.
- An isolated frontend production build using tracked files and already installed modules passed and generated 91 static pages. Next reported an outdated Browserslist data warning. The build copy did not load local project environment files.
- Generated the backend code-first schema from 11 resolver classes with Nest's schema factory and validated all 75 frontend operation occurrences, including the raw multipart operation. The schema has 31 queries and 47 mutations. This checks resolver metadata, GraphQL parsing and contract compatibility. It does not exercise application guards, MongoDB, providers or rendering.
- Loopback connections to frontend port 3000 and backend port 3007 were refused. No live checkout, sign-in, SMTP or WebSocket delivery was verified. A separate read-only MongoDB inventory succeeded against the configured development database. It used aggregate counts and index inspection without booting Mongoose application models. No production database was contacted.
- No application sources, project environment files, dependencies or database records were changed. The audit did not make commits, change branches, push or alter tracked baseline work.

## Git snapshot and checkpoint plan

| Repo | Checked-out head and state | Local branches and recorded remote refs |
| --- | --- | --- |
| Backend | `modification` at `eaf8f93` (2026-11-11). Unstaged edits in `docs/ai/COMPLETED_TASKS.md`, `DECISIONS.md`, `FRONTEND_MIGRATION.md` under that directory. No staged or untracked files at audit entry. | `master` at `f2dc099`, `develop` at `d019a03`, `modification` at `eaf8f93`. Recorded `origin/develop` and `origin/modification` match their local branches. |
| Frontend | `modification` at `a1e594a` (2026-12-05), clean at audit entry. These audit docs account for new untracked files. | `master` at `060e9c4`, `develop` at `4d72c34`, `modification` at `a1e594a`. Recorded `origin/develop` and `origin/modification` match their local branches. |

Backend milestones include the Nestar app rename at `d019a03`, orders at `52b3628`, events at `e8d79dd`, Petora review at `f24258b`, mail/recovery at `39079ec`, notifications at `7bee08f`, native KRW at `6eab711` and direct payment at `18cabb3`. Frontend milestones include mobile/navigation and storefront polish (`d3ddf22`, `9552d3f`), account/recovery (`0b06498`), KRW/shipping (`f0888a2`), direct payment (`9a6752f`) and profile work (`a1e594a`). The legacy `develop` heads explain ancestry, while the checked-out pair is the candidate baseline backed by the current offline checks. The pre-direct-payment heads `bc53d74` and `f0888a2` are useful reference points for comparison only and would still require paired contract checks.

After approval, capture the HEAD of each repo and back up the current tracked diffs and reviewed untracked files outside both worktrees. Store ignored configuration and uploads separately if required, with access controls. Verify the backup manifest and recovery procedure. Use separate `refactor/gamenix365-core` branches or worktrees from the checked-out heads. Carry the existing backend documentation edits forward explicitly. Keep the old worktrees available for visual comparisons. Checkpoint the isolated database and uploads separately from Git.

## Database strategy

| Data area | Current source and dependencies | Migration treatment |
| --- | --- | --- |
| Members, products and content | `Member.model.ts` has nickname/phone uniqueness and partial email/Google subject constraints. Products and events store their owning member IDs. Articles, reviews, comments, likes, views and follows retain member/target references. | Inventory references and index definitions on a snapshot first. Map legacy `AGENT` roles or `PROPERTY` targets only after checking that corresponding SHOP/product identities exist. Old `properties`, `memberProperties`, notification `propertyId` and legacy JWT claims are historical possibilities from the migration notes. No AGENT members, PROPERTY groups in the checked likes/views/comments or properties collection were found in the development snapshot. |
| Currency and orders | `Product.model.ts`, `Order.model.ts` (physical collection `order`), `OrderItem.model.ts`; item records join by order ID. Missing historical currency reads as USD. The October record describes conversion of four development products and preservation of five historical orders and seven item snapshots. | Infer explicit USD metadata only for reviewed legacy cohorts with provenance. Preserve IDs, amounts, shipping, item price snapshots and order dates. Reprice any additional legacy products only with an approved price list. Avoid rerunning the October exception as a blanket migration. |
| Direct KakaoPay | `libs/schemas/KakaoPayPayment.model.ts` uses `kakaoPayPayments`, unique order/payment IDs, immutable snapshots and provider-state evidence. Historical provider values can remain. The development ledger currently has two FAILED and two PENDING records, all DIRECT. No PAID record was found. | Preserve provider identities and all evidence. Compare mismatches by order/amount/owner, inspect outstanding TIDs through a separately approved procedure, and require a manual decision for ambiguous legacy rows. Prior generic payment and mail-worker collections were removed from application wiring, so inventory deployed collections before proposing archival. |
| Inventory and order effects | Products store `productLeftCount`; order processing and points occur in separate writes. Existing orders contain enough data to compare line totals, but current stock alone cannot prove which old effects ran. | Report negative or invalid stock, missing lines, orphan references, duplicate lines, mixed shops, expected-vs-stored totals, inconsistent statuses and unexplained discrepancies. Use manual reconciliation for ambiguous stock/points; avoid replaying effects from status alone. |
| Social, events and notifications | Unique keys on follows, likes, views, review member/group/reference and participant event/member. Notification indexes scope inbox reads. Password resets have a TTL. | Detect duplicates, orphan targets and counter drift before index changes. Counters can be derived if source rows are valid and policy is agreed. Review potentially obsolete metadata and preserve history where still used. Validate reapplication/capacity and notification history on copied data. |

Read-only development snapshot:

| Area | Observed on 2026-12-05 |
| --- | --- |
| Members and products | 6 active members (3 USER, 2 SHOP, 1 ADMIN) and 4 KRW products. No missing or negative stock and no missing product-owner reference in the checked collections. |
| Orders and lines | 11 orders (5 PAUSE, 2 PROCESS, 4 FINISHED). Five order currency values were missing or null and resolve as historical USD, six were explicit KRW. Of 13 lines, seven were unmarked and six explicitly KRW. No missing lines, orphaned lines/products or duplicate order/product pairs were found. |
| Payments | 4 DIRECT records, split between FAILED and PENDING. Both named unique payment indexes were present. No duplicate order claims or orphaned payments were found. The query did not contact the provider. |
| Community and events | 1 article, 14 likes, 16 views, 1 follow, 2 events, 1 event participant and 13 notifications. Reviews and comments were empty. No duplicate like, view, follow, review or participant identity groups were found. |
| Legacy collections | `properties`, `notices`, `payments`, `paymentEvents` and `emailDeliveries` were absent. `authTokens` existed with zero records. These observations only cover the configured development database. |

No stock movements, historical order amount changes or points effects can be inferred from these aggregate counts. Compare individual immutable snapshots and authorized provider records during a separately approved reconciliation.

Use a separate development database with transaction support and a separate uploads directory before refactoring. Start with a restricted snapshot or fixtures. Reconcile collection counts, Mongo types, enum histograms, unique-index coverage, ownership, balances and references in a read-only report. `scripts/audit-currency.cjs` is a read-only historical utility. Run migration dry runs against the copy, compare immutable totals and relationships, exercise rollback and obtain approval before touching existing data. Guard against Mongoose auto-creation/index changes from normal application boot when performing a read-only production inventory.

## Audit documents

- [Backend modules, schemas and safeguards](BACKEND_AUDIT.md)
- [Frontend routes, components and visual inventory](FRONTEND_AUDIT.md)
- [GraphQL feature matrix and every operation](GRAPHQL_INTEGRATION_AUDIT.md)
- [Legacy provenance and removal checks](LEGACY_CODE_REPORT.md)
- [Target architecture and business rules](TARGET_ARCHITECTURE.md)
- [Implementation roadmap and verification gates](REFACTORING_ROADMAP.md)
- [Decisions requiring approval](DECISIONS_REQUIRED.md)
