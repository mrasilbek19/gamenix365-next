# Petora interaction features adapted for Gamenix365

## Scope and references

Phases 1–8 are implemented in separate commits. Phase 9 is a source-code audit and proposed plan only. No notification, rating, payment, or dashboard feature has been enabled.

The reference files were checked in the actual local projects before implementation:

- `petora-next/libs/components/Top.tsx`
- `petora-next/libs/components/common/MobileDrawer.tsx`
- `petora-next/libs/components/common/ImageViewerDialog.tsx`
- `petora-next/libs/components/shoppage/Products.tsx`
- `petora-next/libs/components/common/EmptyState.tsx`
- `petora-next/libs/components/mypage/BookingsOrders.tsx`
- `petora-next/libs/i18n/format.ts`
- `petora-next/libs/components/cspage/SupportHub.tsx`

Nestar's `Top.tsx`, property `Filter.tsx`, account list components, FAQ, layouts, and SCSS were used as the simplicity/style reference. Gamenix's current components, routes, Apollo operations, types, schemas, resolvers, and services determined the implementation. The backend's `docs/ai` migration, decisions, completed tasks, and next steps were read first. The actual decisions filename is `DECISIONS.md`.

The backend was read only. Its existing uncommitted changes were preserved. The backend task ledger was not edited because this request explicitly prohibits backend modifications. No dependencies were added.

## Completed phases

### 1. Mobile navigation — `d3ddf22`

The black mobile header now has a hamburger button and a right-side MUI drawer. One shared navigation fragment supplies the existing desktop links and mobile links. Existing authentication state determines account destinations; SHOP, USER, and ADMIN get their appropriate management links. Navigation closes the drawer. MUI supplies keyboard focus containment and Escape handling.

Files:

- `libs/components/Top.tsx`: shared existing links, drawer state, mobile role destinations and close behavior.
- `scss/mobile/header.scss`: compact drawer layout and header button styling.
- `public/locales/{en,kr,ru}/common.json`: menu labels.

Verified with guest, USER, SHOP, and ADMIN fixtures; checked destinations, closing after navigation, Escape, and unchanged desktop navigation.

### 2. Mobile product filters — `67ed60a`

The existing categories, price inputs, and reset button are reused inside a bottom drawer at widths up to 800px. The existing search field stays visible. Opening the drawer changes only local visibility; filters still use the original `ProductsInquiry`, values, handlers, and URL state. Desktop keeps the sidebar.

Files:

- `libs/components/product/Filter.tsx`: reuse filter JSX and add MUI drawer/button.
- `scss/pc/product/product.scss`: drawer sizing and scrolling within the existing product styles.
- `public/locales/{en,kr,ru}/common.json`: drawer labels.

Verified URL-provided category, price, text, and sorting; price changes, closing/reopening, Escape, and desktop sidebar.

### 3. Product image viewer — `9552d3f`

The main product image opens a larger MUI dialog at the currently selected thumbnail. Previous/next buttons and arrow keys wrap through the existing images. Escape and the close button dismiss it; focus returns to the main image. A single image hides navigation, and missing images keep the existing fallback without opening an empty viewer.

Files:

- `pages/product/detail.tsx`: dialog, keyboard handlers, existing selected-image reuse and focus return.
- `scss/pc/product/detail.scss`: responsive image/dialog styling.
- `public/locales/{en,kr,ru}/common.json`: accessible control labels.

Verified selected image, navigation/wrapping, keyboard controls, focus return, desktop/mobile, and single/missing images. Upload behavior was not changed.

### 4. Live product search — `3dcdd2f`

Typing runs the existing search handler after 400ms. Enter, Search, and Clear cancel a pending timer and search immediately. Matching text does not cause another request. Search resets the catalog page to 1 while preserving other filters. The original URL synchronization also handles browser Back. The component's local `updateUrl=false` variant keeps its existing behavior.

File:

- `libs/components/product/Filter.tsx`: one timeout ref, effect cleanup, and reuse of the original handler.

Verified timing, request count, Enter/button/Clear, category/price/sort preservation, page reset, and browser Back synchronization.

### 5. Empty states — `b372f36`

A small shared component displays a translated title, optional explanation, and optional action using existing routes/handlers. Loading and actual GraphQL errors take precedence over empty messages. The homepage event section retains its structure.

Files:

- `libs/components/common/EmptyState.tsx`: shared compact text/action presentation.
- `scss/pc/general.scss`: shared spacing, text and button styling.
- `pages/product/index.tsx`: loading/error/empty result handling with the existing filters retained.
- `libs/components/mypage/MyFavorites.tsx`: favorites loading/error/empty handling.
- `libs/components/mypage/RecentlyVisited.tsx`: visited products loading/error/empty handling, including refetch loading.
- `libs/components/mypage/MyProducts.tsx`: shop account product-list states.
- `libs/components/basket/Basket.tsx`: only the empty presentation and existing browse/close action.
- `pages/orders/index.tsx`: empty order-list presentation.
- `pages/shop/detail.tsx`: member error and shop product-list states.
- `libs/components/events/EventBoard.tsx`: public and owned event-list empty presentation.
- `libs/components/events/MyRegistrations.tsx`: empty registration presentation.
- `libs/components/homepage/Events.tsx`: empty event-card presentation within the existing section.
- `pages/community/index.tsx`: existing category queries retain loading/errors; empty categories use the existing write/login routes.
- `public/locales/{en,kr,ru}/common.json`: empty-state text and actions.

Verified held loading responses, successful empty responses, actual GraphQL errors, account/public list families, basket browse/close, and mobile overflow. No sample records were added to application code.

### 6. Order progress — `6e0cfc4`

Each existing card has three compact stages: PAUSE → Awaiting Confirmation, PROCESS → In Progress, FINISHED → Completed. The current stage has `aria-current="step"`. Existing order actions, confirmation prompts, mutations, pagination, and product links remain intact.

Files:

- `pages/orders/index.tsx`: translated status labels and progress markup.
- `scss/pc/order/order.scss`: compact three-stage styling.
- `public/locales/{en,kr,ru}/common.json`: stage/accessibility labels.

Verified all three statuses and desktop/mobile layouts. Viewing tabs/progress sends no order mutation. This display does not imply payment or delivery tracking.

### 7. Localized dates — `54a6fbf`

Small pure functions use built-in `Intl` with the existing router locale: `en` → `en-US`, `kr` → `ko-KR`, `ru` → `ru-RU`. They format existing timestamps without changing stored values. Missing/invalid dates return empty text. The existing event date picker uses the matching already-installed date-fns locale.

Files:

- `libs/date.ts`: shared date, date/time, and relative-time formatting.
- `scripts/test-dates.cjs`: locale, invalid-date, relative-time, and timestamp-preservation checks.
- `pages/product/detail.tsx`: creation year and relative creation time.
- `libs/components/mypage/ProductCard.tsx`: product creation year.
- `libs/components/product/Review.tsx`, `libs/components/shop/ReviewCard.tsx`: comment dates.
- `libs/components/events/EventBoard.tsx`: event dates and existing picker locale.
- `libs/components/events/MyRegistrations.tsx`, `libs/components/homepage/Events.tsx`, `pages/events/detail.tsx`: event display dates.
- `libs/components/common/CommunityCard.tsx`, `libs/components/homepage/CommunityCard.tsx`, `libs/components/admin/community/CommunityArticleList.tsx`: community post dates.
- `pages/community/detail.tsx`: article and comment dates.
- `pages/orders/index.tsx`: order dates.

Verified English/Korean/Russian output in the helper tests and browser product, review, event, community, and order views. The existing footer copyright year is unchanged.

### 8. Support pages — `c753248`

Help now has accessible URL-based tabs, searchable/categorized gaming marketplace FAQs, and useful links to existing account/order/catalog pages. Answers describe actual basket, order, profile, and event behavior. Obsolete real-estate content and fake dated announcements were removed. Contact guidance uses seller information already shown on product details. No ticket submission, refund service, support email, or payment feature is claimed.

Files:

- `pages/cs/index.tsx`: translated headings and accessible MUI tabs/panel using existing `?tab=` routing.
- `libs/components/cs/Faq.tsx`: local search, categories, and MUI accordions with factual help text.
- `libs/components/cs/Notice.tsx`: honest announcement empty state and FAQ link.
- `libs/components/cs/Inquiry.tsx`: existing-route contact/account guidance instead of the unused placeholder.
- `scss/pc/cs/cs.scss`: scoped compact support styling.
- `public/locales/{en,kr,ru}/common.json`: support translations.

Verified FAQ searching, no-match messages, accordion expansion, contact navigation, language output, desktop/mobile layout, and absence of invented support API calls.

Additional test-only commit: `5310036 test: update order translation mock` changes `scripts/test-basket.cjs` to provide `useTranslation` when rendering Orders. Existing basket/checkout assertions remain and pass.

## Existing functionality reused

- Pages Router, `next-i18next`, Apollo reactive authentication/theme state, MUI, and current SCSS/theme variables.
- Existing header links, language/theme controls, basket entry, role destinations, and logout.
- Existing `ProductsInquiry`, ProductCategories, URL filters, sorting, search handler, image URLs, thumbnails, and product links.
- Existing list queries, loading/error patterns, account routes, event visibility rules, and community/chat components.
- Existing PAUSE/PROCESS/FINISHED values and order actions.

The homepage hero, product section order, category tiles, video component/path, footer, Apollo query/mutation definitions, auth implementation, cart persistence, and order-processing page were preserved. Backend source and its existing dirty files were not changed.

## Phase 9: backend dependencies and proposed implementation plan

The following operations are **proposals**, not new working APIs. Findings describe the checked-out local Gamenix backend and Petora frontend, rather than assuming matching contracts. The four features remain unimplemented pending approval.

### Notifications — medium complexity; recommended first

**Petora reference:** `NotificationBell.tsx`, `useUnreadNotifications.ts`, notification destination/presentation files, and `apollo/user/{query,mutation}.ts`. It requests a paginated preview and unread count, marks one/all read, and refetches when its socket receives a `notification` event.

**Current Gamenix frontend:** a static authenticated-user bell in `Top.tsx` and LIKE/COMMENT, WAIT/READ, MEMBER/ARTICLE/PRODUCT enums. There are no notification list/count/read operations or notification types/components connected to the backend.

**Current backend:** `schemas/Notification.model.ts` already defines the `notifications` collection shape: type, status, group, title, description, author, receiver, optional product/article references, and timestamps. There is no notification module/service/resolver registered in ComponentsModule, and no notification generation or recipient delivery path. A schema file alone does not make the feature available.

**Missing contracts/storage:** add a module using that schema, output/input/pagination DTOs, and proposed `getNotifications`, `getUnreadNotificationsCount`, `updateNotification` (mark read), and `markAllNotificationsRead`. Keep Gamenix's `notificationDesc`, `productId`, and `articleId`; Petora's `notificationContent`/generic `notificationRefId` cannot be copied unchanged. Add recipient/status/date indexes. No second notification collection is needed. Order/event notification types and target references would be a separate extension if approved.

**Authorization:** derive receiver from the authenticated member for every read/count/update; a notification ID must also match that receiver. Never accept a client-selected receiver or permit clients to fabricate notifications. Check current account status. Populate only public author data. Server-generated events must avoid duplicates and respect approval/privacy rules.

**Plan:** implement recipient-safe storage/API and integration tests first; generate real like/comment notifications after successful existing actions without changing their semantics; then connect the current bell, read actions, loading/error/empty states, and valid existing destinations. Start with refetching on open/focus. Reuse chat transport for live updates only after adding authenticated recipient-scoped delivery; the current public chat is not a private notification channel. Test cross-account denial, repeat mark-read, logout, and deleted/hidden destinations.

### Admin statistics — medium complexity; recommended second

**Petora reference:** `AdminDashboard.tsx`, `apollo/admin/query.ts`, and admin statistic types. Its `getAdminDashboardStats` includes pet-service agent/booking counts and revenue, with additional recent order/user queries. Those concepts do not map directly to Gamenix shops and gaming events.

**Current Gamenix frontend:** `/_admin` redirects to the existing user list. Existing member/product/article/event management queries and list counters are useful building blocks, but there is no dashboard or global order query.

**Current backend:** ADMIN list operations exist for members, products, articles, and events. OrderResolver exposes owner-scoped `getMyOrders`, `createOrder`, and `updateOrder`; it does not expose admin statistics or all orders. Existing Mongo models can supply real counts. There is no verified-payment revenue source.

**Missing contracts/storage:** proposed `getAdminDashboardStats` DTO with clearly defined user/shop/product counts, shop/event approval counts, and counts of actual order statuses. Optional paginated `getAllOrdersByAdmin` is needed only if a recent-orders table is approved. No new statistics collection is needed initially; use indexed counts/aggregation. Explicitly define deleted/status/date-range treatment and time zone. Existing list totals can be reused where their scopes match, but cannot be treated as unrelated global totals.

**Authorization:** use the existing ADMIN role pattern and verify current active ADMIN membership in the new service. A client-side admin layout or a historic JWT role is insufficient by itself. Limit fields returned by recent-record queries; do not expose private contact/address fields in count cards.

**Plan:** agree metric definitions, add/test real aggregate queries and ADMIN denial checks, then add compact cards within the current admin layout. Begin with nonfinancial counts. Do not call order totals collected revenue. Add financial statistics only after verified payments/refunds exist, with currency-specific accounting and no mixing currencies.

### Star ratings and photo reviews — medium to high complexity; recommended third

**Petora reference:** product reviews in its `pages/shop/detail.tsx`, review types, `GET_REVIEWS`, `CREATE_NEW_REVIEW`, and `UPDATE_REVIEW`. The checked-out `getReviews` response includes `stats` (average, total, rating distribution); there is **no separate `GET_REVIEW_STATS` operation** in that frontend. Its own UI comments explicitly say reviews are not purchase-gated, so it is not evidence of verified buyers.

**Current Gamenix frontend/backend:** product/shop review-looking sections use existing text comments. Comment DTOs have content, group/reference, author, status, and timestamps; no rating, photos, aggregate rating, purchase link, or Review collection/module exists. `imagesUploader` already exists, but allowed upload targets are `member`, `article`, `property`, `product`, and `event`; `review` is not accepted. Copying Petora's `target: "review"` would fail.

**Missing contracts/storage:** agree whether to extend PRODUCT/MEMBER comments with optional rating/photo fields or add a distinct Review model. Extending comments can preserve old text comments; a separate review model must avoid duplicate review/comment UI and define migration. Either choice needs validated integer ratings 1–5, bounded text/photo references, moderation status, author/target indexes, and a deliberate duplicate-review policy. Optional verified-purchase behavior needs server-side order/product/shop linkage; it must never be inferred from login or a frontend label.

Proposed operations are paginated `getReviews` with real aggregate stats, `createNewReview`, owner-scoped `updateReview`, and authorized moderation/delete operations. A separate `getReviewStats` is optional if a different UI needs it. Counts/averages can be aggregated instead of adding unsynchronized product/member counters. The upload contract needs an approved target plus file count/size/content validation and uploaded-image ownership checks before attaching images; use the existing uploader architecture, not a second upload system.

**Authorization:** derive author from authentication; validate active account and visible target. Define whether a SHOP may review its own products/business, whether one review per member/target is allowed, and whether only completed-order buyers may review. Only the author can edit content/images; moderation belongs to an authorized admin. Review author projections must preserve private email/contact rules. Hidden/deleted reviews must not contribute to public statistics.

**Plan:** approve eligibility/model policy, implement API/storage/upload checks and cross-account tests, then adapt current text review sections to real ratings/photos/stats. Keep legacy comments readable. Test old comments, single/duplicate reviews, invalid ratings, unauthorized edits, moderation, failed uploads, and aggregate recalculation. Do not add fabricated stars or a verified-buyer badge.

### Online payments — high complexity; recommended last

**Petora reference:** `libs/payment/portone.ts`, checkout, order types, and `CREATE_ORDER`. It dynamically loads PortOne v2, uses a KakaoPay/EASY_PAY flow with `currency: "KRW"`, saves a pending payment for mobile redirects, and passes `paymentId` to its order mutation. That mutation accepts an item array and required payment ID; Gamenix's mutation accepts `OrderInput` with fulfillment/address/items. The contracts differ.

**Current Gamenix frontend:** USD-style product/order totals and a clearly labeled payment placeholder on `/orders/process`. No payment SDK, paid receipt, payment status, or provider-return flow.

**Current backend:** server-priced order items, single active shop, stock validation, delivery fee calculation, owner-scoped order operations, and PAUSE → PROCESS → FINISHED transitions. Stock is deducted by the existing PROCESS transition. Order schemas/DTOs do not contain currency, payment ID/status/provider, refunds, or verified charge amounts. There are no payment intent/verification/refund operations or webhook handler. Order status is not proof of payment.

**Missing contracts/storage:** choose supported country/currency/provider and business flow first. Proposed authenticated operations: create a server-priced payment intent for a validated basket/order, get owner-scoped payment status, and finalize/verify a payment idempotently. These are not substitutes for signed server-to-server webhook processing. Add a durable Payment record or approved equivalent with buyer/order, provider reference, currency/amount in appropriate minor units, status, idempotency key, verified timestamps, event deduplication, and refund records; add only necessary payment linkage to Order. Provider credentials stay server-side.

**Authorization and integrity:** the server must verify buyer/order ownership, provider status, amount, currency, and duplicate processing against trusted provider responses. Never accept browser success or client prices as payment proof. Verify webhook signatures/replays; make retry/capture/order/stock handling consistent; design reconciliation for paid-but-order-failed and stock-changed cases. Decide payment timing/reservation relative to the current PROCESS stock deduction rather than decrementing stock twice or silently changing transitions. Receipts belong only to owners/authorized admins; refunds require explicit policy/permissions and provider confirmation.

**Plan:** approve provider/currency/refund/stock timing decisions; design and test backend intent/verification/webhooks/reconciliation in a sandbox; then integrate the existing processing page with explicit pending/success/failure/cancel/retry states, including mobile redirects. Test forged success, amount mismatch, other buyers, repeated callbacks, expired intents, stock conflicts, interrupted redirects, refunds, and reconciliation before production enablement. Do not copy Petora's KRW assumptions or install a provider SDK during this audit.

## Verification and limits

- Every feature phase passed `yarn tsc --noEmit --incremental false`. This project has no `typecheck` package script, so the direct Yarn TypeScript command was used.
- The final typecheck also passed after all eight phases and the test mock update.
- Offline regression scripts passed: `test-basket.cjs`, `test-product-categories.cjs`, `test-shop-name.cjs`, and `test-dates.cjs`.
- Phase-specific browser checks used an isolated Next preview and Chrome with intercepted GraphQL fixtures. They exercised actual UI code, navigation, keyboard behavior, list loading/empty/error states, request timing, and locale output. They did not create real accounts, orders, event applications, messages, reviews, notifications, or payments.
- Final browser checks passed 48 combinations: homepage, catalog, product detail, orders, FAQ, and community at 320/390/800/1440px in light/dark mode. Pages had no horizontal overflow; navigation/filter/image dialogs fit and closed. Screenshots of the new navigation, filters, viewer, FAQ, and order progress were also inspected. The isolated preview matched all 37 changed application files, apart from whitespace-only SCSS formatting.
- A hash comparison verified 145 protected paths, including all tracked backend paths and core frontend auth/cart/checkout/layout/footer/Apollo files, against the starting state. Existing backend changes/deletions were untouched.
- The original homepage video still points to `/video/Home%20Video%204.mp4`. The expected `public/video/Home Video 4.mp4` is not present; its playback cannot be verified until it is uploaded. No replacement media was downloaded or generated.
- All per-phase diffs were reviewed and only explicit relevant paths staged. No `git add .` was used.

Approval for future backend work should choose a feature and its policy decisions above. None of the four audit items is advertised as functional in the current UI.
