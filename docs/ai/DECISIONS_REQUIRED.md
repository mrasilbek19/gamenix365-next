# Decisions requiring approval

The audit records current behavior and alternatives. No implementation, checkpoint, external provider action or data migration is approved by this document.

## Before starting refactoring

| Decision | Current behavior | Proposed decision |
| --- | --- | --- |
| Baseline and branches | Both repos are on `modification`, with existing backend document edits. | Approve checkpointing both heads and current diffs, capturing visual baselines and creating separate `refactor/gamenix365-core` worktrees or branches. |
| Staging data and environments | Existing development data has historical currency and payment evidence. A read-only inventory measured the current development counts and key relationships. Production contents were not queried. | Approve an isolated transaction-capable development database and uploads location. Choose sanitized fixtures, a restricted snapshot, or both. Preserve originals and review access/retention. |
| Cleanup boundary | Several unmounted components and unused exports have no runtime consumers. Some reference tests and compatibility aliases are still in use. | Approve small cleanup commits for the low-risk group in [LEGACY_CODE_REPORT.md](LEGACY_CODE_REPORT.md). Defer dependency, endpoint and data removals until their individual conditions are checked. |

## Before changing marketplace rules

| Decision | Current behavior | Proposed decision |
| --- | --- | --- |
| Order actors and timeline | Buyer moves PAUSE → PROCESS → FINISHED. Payment can only be started through the normal path while PAUSE. No seller fulfillment queue. | Define who confirms, prepares, ships, delivers and closes orders. Decide whether unpaid orders can be processed, whether pickup is separate and which actions ADMIN can override. |
| Inventory and points | Deducts stock and awards one point on buyer PROCESS. Current order creation checks stock but reserves nothing. | Choose stock timing, reservation expiry, cancellation/restock rules, and points timing. Define a reconciliation plan for suspicious historical effects and repeated lines. |
| Delivery and prices | Free at ₩50,000 subtotal, pickup free, ₩50 ordinary and ₩70 furniture below the threshold. | Retain current amounts unless revised explicitly. Confirm desired rules for zero-price items and how an approved change affects new carts. Preserve existing receipts and original currency. |
| KakaoPay and cancellation | Direct sandbox with one ledger per order. Full verified cancellation limited to PAUSE. Provider origin/key association still needs a current successful verification. | Confirm sandbox application ownership, allowed origin and test scope. Decide payment gate, customer/seller cancellation/refund authority, handling for PAUSE orders that already captured, and manual reconciliation of ambiguous provider evidence. |
| Historical data | Five historical USD orders and seven item snapshots were previously retained. Four products were selectively converted. Current development counts are available. Historical stock and points effects remain unknown. | Preserve original amounts and immutable provider evidence. Approve explicit legacy enum/reference mappings and repricing only for reviewed rows. Decide whether to mark verified legacy USD currency explicitly and how to handle invalid rows. |
| Login, approval and mail | JWTs last 30 days. SHOP approval changes Member status. Password recovery matches saved email with hashed challenge and attempt cap. Google provisions USER accounts. | Choose session expiry/revocation, blocked shop visibility, pending account actions, verified-email policy, reset resend limits and whether to send purchase confirmation/status emails. Approve account linking separately if wanted. |

## Before changing secondary features

| Decision | Current behavior | Proposed decision |
| --- | --- | --- |
| ADMIN support and assistant | ADMIN support shows placeholders and dead create/edit actions. Public support is static. AI assistant displays an unavailable state. | Choose whether to hide unused controls, retain static support, or implement narrow support/assistant requirements later. Preserve the visual baseline for retained interfaces. |
| Reviews, moderation and public chat | Reviews require an active author and valid target. Chat is guest-accessible and retains five messages in process. | Specify purchaser eligibility, moderation rules, guest ability to read/post, rate limits, abusive-message handling and any retention. |
| Ranking, events and notifications | Batch recomputes rank, events use transactional capacity, inbox persists notifications plus push. | Confirm what rank should influence and which notification events need history or deduplication. Approve any changes to event eligibility/capacity. |
| Public pages and images | Current homepage and assets span static media, external hero image and uploaded catalog media. Most catalog content loads in the browser. | Approve screenshot fixtures and agreed viewport targets. Confirm whether to keep the existing hero source or host the same image locally if required. Keep established visual choices. |

See [REFACTORING_ROADMAP.md](REFACTORING_ROADMAP.md) for where each decision is needed.
