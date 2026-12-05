# Target architecture and business rules

Keep the NestJS, GraphQL, MongoDB/Mongoose, Next.js Pages Router, Apollo Client, MUI and SCSS stack. Use the current modular monolith and retain the batch app while its ranking responsibility is evaluated.

## Module ownership

GraphQL resolvers validate inputs and delegate to the existing domain services. Services own transitions, role/ownership checks, money and writes. Mongoose models remain the persistence boundary. Keep controllers/gateways thin. Keep current schema and DTO folders and avoid unrelated relocations. Frontend pages and existing components keep their markup, props and SCSS structure. Move queries and payload assembly at the current page/component boundary and share behavior only where caller policies match.

| Existing module or concern | Disposition | Result |
| --- | --- | --- |
| API, ComponentsModule and DatabaseModule | KEEP | Same composition and Mongo boundary. Document config, validate required values and make log/CORS defaults intentional. |
| Auth | SIMPLIFY | One way to obtain authenticated identity and current authority. Explicit session claims and consistent revocation/status checks. |
| Member, including SHOP/ADMIN account lifecycle | SIMPLIFY | Keep existing Member model and private profile semantics. Make approval transitions explicit and refine recovery boundaries. |
| Product | SIMPLIFY | Owner/admin share status and inventory rules. Keep native KRW, category mapping, images and existing public compatibility. |
| Order with OrderItem | REBUILD | Keep domain and entry points where possible. Use transactional creation/effects, idempotency and clear buyer/seller/admin transitions. Separate internal order and fulfillment state. |
| Payment | SIMPLIFY | Direct KakaoPay sandbox with testable, owner-bound verification. Keep durable claims and verified evidence. Align mutation policy after Order System 2.0. |
| Mail | KEEP | Keep the SMTP service and templates. Add only the receipt/retry behavior the product requires. |
| BoardArticle and Comment | SIMPLIFY | Clarify visibility, moderation and ownership, then consolidate common UI state. |
| Review | KEEP | Keep product/shop rating data, moderation and uniqueness. Decide purchase verification separately. |
| Like, View and Follow | SIMPLIFY | Make relationship writes repeat-safe and define counter consistency. Keep existing social functionality. |
| Event with EventParticipant | KEEP | Retain tournament/giveaway and transactional participant rules. Reduce repeated checks after role/capacity tests. |
| Notification | KEEP | Durable recipient inbox plus push. Standardize refresh, locale and any necessary duplicate control. |
| Socket and chat | SIMPLIFY | Keep raw WebSockets. Define guest, moderation and message limits and isolate chat behavior from notification delivery. |
| Uploads inside Member | SIMPLIFY | One multipart path, explicit targets, safe processing and cleanup. Keep existing directories and URLs compatible. |
| ADMIN operations in domain modules | SIMPLIFY | Shared authority policy and consistent moderation. Leave each action in its domain. Build support or SHOP-order features only after product decisions. |
| Batch app | SIMPLIFY | Keep only useful ranking behavior. Prefer a direct restart-safe calculation if ranking remains necessary. |
| Unregistered Notice schema and unused OrderItem update DTO | REMOVE | Cleanup candidates after checking retention/consumer conditions. No active module requires removing wholesale. |

## Intended rules versus actual behavior

| Rule | Current implementation | Proposed policy for approval |
| --- | --- | --- |
| USER, SHOP, ADMIN and approved sellers | Roles exist. SHOP starts PENDING, can sign in and cannot create/update products until approved. Admin changes member status. Some other protected operations trust a token's role until expiry. | Enforce relevant current role/status centrally. Treat approval/rejection as explicit transitions with actor information. Define blocked shop product visibility and in-flight order handling. |
| Products belong to a SHOP, use KRW and valid inventory | Create injects the authenticated owner and sets currency KRW. Public list filters explicit KRW. Legacy details can still resolve as USD. Stock is stored per product and date/status updates differ by actor. | Share inventory/availability rules for list/detail/create. Keep original images, category values and legacy details where approved. Reject invalid quantities and define whether zero prices are allowed. |
| One SHOP per order and backend-priced totals | `OrderService.createOrder` reads relevant products/status/price, requires one active shop, stores totals and item unit-price snapshots. Duplicate lines are checked individually; creation is not atomic. | Normalize or reject duplicate product IDs and make order+items atomic. Add buyer/request idempotency. Preserve price and immutable order dates, and decide which descriptive snapshots should persist. |
| Free delivery from ₩50,000 | Subtotal threshold is inclusive. Pickup is free. Below threshold the actual approved source values are ₩50 standard and ₩70 for a basket containing chair/desk. | Retain these values unless the owner explicitly changes rates. The frontend consumes estimates from `getShippingPolicy`. Backend remains the amount authority. |
| Separate order, payment and fulfillment statuses | Order PAUSE/PROCESS/FINISHED also acts as fulfillment. Payment has its own READY/PENDING/PAID/FAILED/CANCELLED plus provider attempt evidence. Buyer can confirm and mark received. No shipment tracking model. | Agree actor transitions, purchase confirmation, cancellation, inventory timing and stock/points effects. Store fulfillment independently when needed. Map historical statuses conservatively. |
| KakaoPay verified by backend and no duplicate effects | Saved KRW order precedes ready. Unique local ledger claims, signed-in owner, nonce, provider order lookup and verification bind evidence. Refund is full/PAUSE only. Payment outcome does not itself move stock or status. | Keep provider evidence and same-record retry rules. Approve how capture allows fulfillment and how pending/cancelled/refunded orders behave. Run actual sandbox flows only after checkpoint, isolated inventory and verified origin/key pairing. |
| Articles, comments, likes, reviews and follows | Implemented with generic target groups, multiple counters and moderation paths. Review uniqueness is enforced per member/group/target. Purchase verification is absent. | Keep current surfaces. Confirm eligible authors/targets and moderation, define counter repair and keep reviews distinct from comments. |
| Events, notifications and chat | Events have application/capacity transactions. Notifications persist and optionally push to recipient. Chat is guest-accessible and ephemeral. | Preserve UI. Decide event ownership/capacity lifecycle and chat identity/retention before changing protocol or adding storage. |

## Data and release boundaries

Apply additive contract changes before switching callers. Keep `getAgents` and the frontend alias while existing users depend on them. Do not backfill payment or fulfillment solely from order status. Use one transaction for local business effects that must succeed together, and keep the external provider call outside Mongo transactions. When a provider outcome is uncertain, recover from its authoritative record before applying any local effect. Preserve existing provider evidence and indexes. See [PROJECT_AUDIT.md](PROJECT_AUDIT.md) for historical data and review gates.
