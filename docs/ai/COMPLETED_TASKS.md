# Completed tasks and evidence ledger

## Deployment and authentication simplification — 2026-12-09

The storefront builds from `REACT_APP_API_URL` and derives the GraphQL and WebSocket addresses unless explicit overrides are set. The API uses one exact origin list while keeping public authentication on HTTPS. Private testing uses the existing development or test environment and its own database. The API keeps its rotating HttpOnly refresh cookie and authenticates sockets with the first message.

Production builds and startup passed for the API, batch and storefront on Node.js 20.10.0. A second storefront build embedded the VPS's public HTTP and WS endpoints. Disposable-database checks covered catalog loading, Shopper and Shop authentication, logout, reload, access expiry, refresh rotation, authenticated GraphQL and WebSocket origin and session checks. The existing VPS answered a read-only catalog request. No deployment was made.

## VPS authentication configuration and compact sign-in layout — 2026-12-09

Reproduced a forbidden login request from an origin outside the API allowlist. The API now uses the same allowlist for HTTP CORS and authentication. Storefront builds validate public endpoints and the VPS deploy script recreates the container after configuration changes. The backend deployment guide records the exact HTTPS origin, JWT, registration, cookie, and Docker proxy configuration.

TypeScript and production builds passed on Node.js 20.10.0. Production-mode API and Chrome checks used disposable MongoDB and local HTTPS. Tests covered both password account types, refresh-cookie rotation, validation, duplicate usernames, origin enforcement, pending-shop uploads, and both forms at 1920 × 1080, 1440 × 900, 1366 × 768, and 390 × 844. VPS runtime verification requires access to the deployed instance.

## Numeric input editing — 2026-12-09

Homepage and catalog price filters, shop product price and stock, and shop and admin event capacity accept empty draft values and remove redundant leading zeros. A blank price bound stays separate from an entered zero. Catalog requests supply the two numeric GraphQL endpoints only when a price bound is set. Product and event forms retain their numeric validation and submit numbers. Identifier fields and quantity steppers continue to use their existing controls.

TypeScript, the production build, and Docker Compose configuration validation passed on Node.js 20.10.0. Desktop and mobile Chrome checks against isolated GraphQL fixtures covered clearing, typing, replacement, clipboard paste, range application, and numeric product and event submission.

## Account registration enabled — 2026-12-08

The signup form reads `registrationEnabled` from GraphQL. The local API sets `AUTH_ALLOW_REGISTRATION_WITHOUT_POLICIES=true` while the storefront has no published policies. Complete HTTPS policy settings still require consent and incomplete settings pause registration. The API and storefront containers were recreated on Node.js 20.10.0.

TypeScript and production builds pass. Production-mode GraphQL and Chrome checks used a disposable MongoDB replica set. They covered Shopper and Shop signup and login, password validation, duplicate usernames, refresh-token rotation, policy configuration modes, and a pending shop saving its photo. Local Google OAuth was unconfigured.

## Dedicated authentication page — 2026-12-08

The storefront header opens `/account/join`, which uses the shared navigation above a responsive login and signup layout. The desktop visual reuses the existing gaming setup photo. The Apollo authentication calls and session handling still support password login, Google, and recovery when configured. New shops enter the existing pending approval flow and can add a shop photo from My Profile.

Registration requires approved HTTPS documents in the API's `AUTH_TERMS_URL` and `AUTH_PRIVACY_URL` and a configured `AUTH_POLICY_VERSION`. These settings are absent in the local backend environment. The frontend distinguishes the API's intentional registration pause from a failed availability request and offers a retry for the latter. New Google accounts also require policy acceptance.

TypeScript and the production build pass with locked Yarn dependencies on Node.js 20.10.0. Docker Compose configuration validation passes. Desktop and mobile Chrome checks with isolated GraphQL and Google fixtures cover password login, shopper and shop signup, session restoration, redirects, policy handling, and recovery availability. The local GraphQL endpoint on port 3007 was unreachable during verification.

## Frontend validation before local commits — 2026-11-11

Reviewed the existing KRW price-filter, profile-upload and direct KakaoPay changes against the backend migration handoff. No application code was changed during this review. Using Node 20.19.0 and Yarn 1.22.22, `yarn tsc --noEmit --incremental false` and all eight existing regression scripts pass: product prices, profile upload, payments, basket, currency, shop names, product categories and dates. An isolated `yarn build` passes with 91 generated pages, preserving the running development server's build directory. The build reports the existing outdated Browserslist data warning. Real provider payment/domain validation was not repeated; the setup guide records the last known external blocker.

## KakaoPay preparation/status lock fix — current

Actual TEST ready rejected HTTP400/-400 because no Web site domain is registered for callback origin http://localhost:3000. Backend error handling had trapped the existing order PENDING/UNCERTAIN without a TID. The current payment component/helper/documents add safe backend-controlled same-order preparation retry, 20-second abortable requests, finite 10-check/45-second polling, zero READY auto-polling, manual refresh after timeouts, neutral configuration wording and safe preparation errors. Exact current KakaoPay sandbox hostname is allowlisted. Existing UI, order creation, prices/currency/shipping, auth, stock and points are unchanged. Frontend typecheck/build (91 pages), payment/basket regressions and real React/Apollo/StrictMode offline checks PASS. Backend488PASS/fourDBskips and all75GraphQLdocs PASS. Real domain setup/provider completion remain required; no completed real checkout/payment/refund is claimed. See ../KAKAOPAY_SETUP.md and ../../../gamenix365/docs/ai/DIRECT_KAKAOPAY_MIGRATION.md.

## Direct KakaoPay with the existing backend development key — 2026-10-29

The user corrected the provider to KakaoPay directly. The checkout now uses backend ready URLs, authenticated owner/state-bound approval and authoritative order verification/cancellation, preserving the current UI, Apollo/createOrder/cart/saved-order flow. PortOne execution and SDK configuration are superseded; the key remains private in the backend as KAKAOPAY_SECRET_KEY, alongside KAKAOPAY_CID=TC0ONETIME and the official KAKAOPAY_API_URL. Both trees were backed up before the correction. Current validation passes: frontend Node 20 + Yarn TypeScript, payment/basket regressions and production build (91 pages); backend API/batch checks/builds; 429 backend tests (four opt-in DB skips, 112 focused payment cases); actual API DI/schema (31 queries/47 mutations) and all 75 frontend GraphQL documents. Ten missing/invalid-auth requests fail before reads and five valid-owner requests are owner-scoped. No browser suite was run for this correction. A read-only existing-env check recognizes DIRECT/enabled/no blockers without displaying a secret or contacting the provider; the actual `.env` remains unchanged. This is local configuration recognition, not accepted-provider-credential or real payment/refund evidence. Earlier pass counts below are historical. See [current setup](../KAKAOPAY_SETUP.md) and [direct migration report](../../../gamenix365/docs/ai/DIRECT_KAKAOPAY_MIGRATION.md).

## Petora / PortOne payment migration — 2026-10-29

Copied/adapted the actual Petora SDK helper and retained the existing Gamenix checkout layout, server-owned saved-order payment preparation/verification and order/basket behavior. Added owner-confirmed cancellation and pending-refund handling, removed direct payment operations and libs/payment.ts, and added only @portone/browser-sdk with its Yarn-generated lock entry. Backend and frontend existing environments and unrelated source are unchanged. Yarn TypeScript/build (91 pages), payment/basket regressions and all 74 GraphQL documents pass; real provider transactions remain untested because PortOne merchant credentials are missing. See ../../../gamenix365/docs/ai/PETORA_PORTONE_MIGRATION.md for the detailed inventory/backups and ../KAKAOPAY_SETUP.md for exact PortOne test configuration. No commit/push/deployment.

## Direct KakaoPay TEST API integration — 2026-10-28

Read the user's supplied KakaoPay subscription guide and the matching current first-party single-payment, authentication, order-inquiry and platform guides. Retrieved their actual JavaScript-loaded HTML through the developer site's own documentation endpoint. The subscription guide distinguishes recurring SID charges from ordinary product purchases; implemented the direct one-time TEST flow for the existing orders, with no recurring billing changes. DirectKakaoPayService calls only https://open-api.kakaopay.com/online/v1/payment/{ready,approve,order}, sends JSON with server-only Secret key(dev), pins CID TC0ONETIME and rejects production/live configuration. Direct checkout no longer needs a PortOne store, channel or prior proof payment; the existing PortOne implementation remains available separately.

Added authenticated prepareDirectKakaoPayCheckout and approveDirectKakaoPayPayment, plus provider metadata on existing availability/status responses and saved-provider dispatch for verification. Both providers share the existing unique order/payment ledger: legacy provider-less records remain PORTONE, and a saved order cannot claim two providers. Ready claims serialize provider requests, and the TID plus validated desktop/mobile URLs are saved before browser redirection. Callback state is random, hashed, owner-bound and expires with the 15-minute session. Approval is claimed once; retries recover through the stored TID/order query rather than blindly repeating approval or creating another transaction after an ambiguous result. Only SUCCESS_PAYMENT with matching CID/TID/server order/opaque member binding/total/tax-free amount, uncancelled capture, AID and timestamp can persist PAID. Version checks protect newer capture/cancellation results. Offset-free provider timestamp examples use an explicit +09:00 compatibility interpretation, retaining the original provider string and avoiding host-timezone dependence.

Frontend direct preparation selects the official allowlisted PC/mobile redirect URL without loading PortOne's SDK. The process page captures return tokens temporarily and removes pg_token/state/return markers from the address and Next history before guest/loading/error states finish; authenticated owners submit approval through Apollo. Login referrers, localStorage and browser callbacks cannot establish payment. Added no-referrer headers for the callback page (including localized routes). Payment request/response logging and pre-execution GraphQL error logging redact token-bearing data. Existing order creation, stock, points, historical USD data and PortOne checkout behavior remain intact.

Installed thirteen reviewed backend files and selected non-secret DIRECT/SANDBOX settings plus the localhost frontend origin in the existing development environment, preserving all existing secrets and adding an empty KAKAOPAY_SECRET_KEY_DEV slot. The actual running API now reports provider=DIRECT, enabled=false, DIRECT_TEST_NOT_CONFIGURED because the user's application development secret is absent. docs/KAKAOPAY_SETUP.md and the backend .env.example now lead with the direct API application/key/domain steps; PortOne setup remains optional. Register the frontend origin in KakaoPay's Web platform settings and provide the app's Secret key(dev) to run a genuine TEST payment. No credentials were invented, subscription SID registered, real provider payment initiated or historical records migrated.

Validation: all frontend/API/batch TypeScript checks PASS; isolated frontend production build PASS (91 generated pages), with final source checksum comparison; backend API/batch builds PASS. Full backend suite: 445 PASS / four opt-in database cases SKIP, including 128 payment cases. Payment/basket frontend regressions PASS, with the existing PortOne and new direct cases. Actual AppModule DI and all 75 frontend GraphQL documents PASS; all five payment operations enforce authentication/owner scope. Offline real-Mongoose casting/validation and mocked ready/approve/order HTTP contracts PASS. Independent tests verify alias/batch/APQ logging, GraphQL variable-coercion redaction and guest/loading/error callback cleanup. Eight retained PortOne browser scenarios and seven new isolated direct browser scenarios PASS, including redirect/no-SDK, duplicate preparation, server-approved success, forged state rejection, transient approval retry, owner changes and token cleanup while ownership lookup is held. All browser provider/API requests were intercepted; fixture tokens and browsers were cleaned up. Real API introspection and callback no-referrer headers were checked read-only. No real merchant end-to-end payment was possible without the missing app key. Evidence: /private/tmp/gamenix-direct-kakaopay-browser-result.json and /private/tmp/gamenix-kakao-direct-schema-review-result.json.

## KakaoPay test checkout integration — 2026-10-28

Connected the existing confirmation page to the official PortOne V2 browser SDK and new authenticated backend prepare/status/verify operations. My Orders links eligible saved KRW orders back to checkout; orderId URLs survive refresh/mobile redirects without creating another order. Server-generated SDK details use integer won, EASY_PAY, desktop IFRAME/mobile REDIRECTION, the saved order/member binding and the same durable payment ID on retry. The API secret remains server-only. Client callback flags and apparent SDK success never prove payment; only persisted, provider-verified capture evidence displays confirmation. Bounded sequential polling, duplicate-click guards, failed-script retries, unknown-result recovery, cancellation handling and owner/unmount guards are covered. Added English/Korean/Russian copy and setup instructions in docs/KAKAOPAY_SETUP.md.

The backend adds a separate kakaoPayPayments collection with immutable order/member/shop/amount/channel snapshots and two checked unique indexes. It validates the complete persisted order/items, active buyer/shop, owner and PAUSE eligibility before preparation. Capture verification matches provider ID, store, TEST channel key/type, KAKAOPAY provider, KRW, full uncancelled amount, transaction/time evidence and saved bindings. Version comparisons prevent stale paid/pending responses from overwriting newer results; cancelled/captured attempts cannot initiate another checkout. Payment operations never call OrderService, deduct stock, award points or alter fulfillment status. Missing provider records before SDK initialization remain retryable. Legacy USD orders stay readable and ineligible for new KakaoPay checkout.

Sandbox availability now depends on configured credentials and an independently created proof payment whose authoritative provider metadata matches this store's TEST KakaoPay channel. The public provider API has no channel-lookup operation; preregistration is not treated as channel proof. Backend .env.example contains blank optional payment settings. No credentials were supplied, so the actual running API correctly returns enabled=false / TEST_CHANNEL_NOT_CONFIGURED; no real merchant checkout/provider call was attempted. Backend startup created the empty kakaoPayPayments collection and both unique indexes, confirmed read-only. Live payments, automated webhooks/refund/reconciliation and the preexisting ambiguous createOrder network-retry limitation remain outside this sandbox integration.

Validation: installed frontend/API/batch TypeScript PASS; isolated frontend production build PASS (91 generated pages); isolated backend Nest build PASS. Full backend suite PASS (386 cases; four explicitly opt-in database tests skipped), including 69 focused payment cases; all eight frontend regression scripts PASS. Actual AppModule DI/schema generation and 73 frontend GraphQL document validations PASS with database/provider dependencies mocked. All new operations reject missing/invalid authentication before model reads and scope valid sessions to owned orders. Eight isolated Chrome scenarios PASS for unavailable/configured flows, verified success, rapid duplicate clicks, forged callbacks/SDK-only success, stable-ID retry, verification recovery, 390px mobile return, foreign owners and account changes during verification. All browser backend/SDK requests were intercepted, no runtime exceptions or payment mutations escaped, and the fixture token/browser were cleaned up. Evidence remains under /private/tmp/gamenix-kakaopay-browser-result.json and /private/tmp/gamenix-kakao-schema-review-result.json.

Resolved the previous pages/_error.tsx:17 typecheck/build blocker with the correct NextPage<ErrorProps> annotation on the existing wrapper; runtime error-page behavior is unchanged. Previous upload/product/currency changes remain intact. No dependency installation, real order/payment creation, secret change, commit, push or deployment occurred.

## Profile image upload repair and catalog diagnosis — 2026-10-28

Reproduced the upload failure offline against the actual backend GraphQLUpload scalar and resolver methods: the scalar returns a Promise, but imageUploader destructures it before awaiting, so normal multipart requests fail before a file is written. MyProfile now uses the existing uploadImages helper and working imagesUploader operation with one member image. Existing authenticated multipart transport, image validation, preview and explicit Update Profile/JWT persistence remain. Upload progress blocks saving an old image while the request is pending; functional state updates retain concurrent form edits, the input resets for same-file retries, and late results cannot populate another owner's form. No backend resolver or authentication behavior changed.

Validation under Node 20.19.0 with Yarn: test-profile-upload.cjs, test-product-prices.cjs, test-shop-name.cjs, test-currency.cjs and test-product-categories.cjs PASS. The upload regression exercises actual multipart FormData/headers, deferred upload/save sequencing, concurrent edits, saved memberImage/JWT adoption, failures/retries and owner changes. An independent temporary harness confirms the backend single-upload failure and batch-upload success with mocked filesystem writes. Full frontend TypeScript has the identical BEFORE/AFTER preexisting pages/_error.tsx:17 getInitialProps typing error; a complete TypeScript program excluding only that unchanged file PASS. The running /product route returns HTTP 200. No real profile/account mutation was used for verification.

The exact frontend GET_PRODUCTS document initially succeeded against localhost:3007/graphql with an empty catalog. A fresh read-only development audit confirmed all four products lacked currency, so the backend's intentional KRW filter excluded them. All were otherwise PROCESS, undeleted, stocked, valid-category listings owned by an ACTIVE SHOP. The user explicitly authorized converting all four using a current USD-to-KRW rate while retaining original USD historical orders/items. Used the latest published ECB rates (2026-10-27: EUR/USD 1.1150, EUR/KRW 1480.44), deriving exactly 296088/223 KRW per USD and rounding to nearest whole won. Applied KEYboard 3234 USD → 4293940 KRW; bouse 32 → 42488; qirioqwrywqiry 44 → 58421; qweqe 323 → 428863.

The one-off development migration saved full original EJSON documents, rate evidence, exact plan, historical per-document hashes and rollback script in the ignored private backend .tmp/currency-backups/2026-10-28-usd-to-krw directory before any database update. All four changes ran in one snapshot/majority Mongo transaction with original-value compare-and-set checks. Only productPrice, currency and updatedAt changed; IDs, ownership, stock, statuses and all five historical orders/seven item snapshots remain unchanged, verified inside/after the transaction and by equal before/after financial audits. The exact live frontend GraphQL document now returns all four converted products; category and explicit price queries also pass. This is a one-time user-approved conversion, not permission for future automatic repricing or historical order conversion.

Removed the catalog's implicit 2000000-won maximum, which would hide the converted KEYboard listing. Shared productPrices.ts keeps absent/cleared maximum inputs unbounded, preserves explicit ranges and existing URLs/categories, and uses the current GraphQL Int protocol maximum only when an explicit minimum needs a required upper endpoint. Updated catalog defaults, sidebar/homepage price inputs and browse URL normalization; no backend contract or currency guard changed. test-product-prices.cjs covers the converted 4293940-won price, minimum-only filtering, GraphQL Int compatibility, explicit/legacy ranges, clearing and preserved filters. Temporary before/after audit reports remain outside version control in /private/tmp.

Final isolated guest Chrome checks against the running frontend/backend PASS: homepage four popular products/three picks, catalog four of four, PC category two of two, visible KEYboard price 4293940 KRW, and the real minimum-price input at 3000000 with a blank maximum returning only KEYboard. Captured successful actual GraphQL requests and no runtime exceptions, GraphQL errors, network failures, authentication tokens or attempted mutations. Closed the isolated browser. Evidence remains outside version control in /private/tmp/gamenix-live-product-browser-result.json.

## Five product category tabs — 2026-10-11

Implemented the approved PC / Mobile / Console / PC Components / Furniture browsing order. libs/productCategories.ts contains the mapping and readable labels; ProductCategories provides scrollable tabs and labeled icon buttons. Added CPU, RAM and PLAYSTATION while keeping all existing ProductType values. Categories use existing search.typeList; no persisted group or GraphQL operation change.

Public catalog, shop profile/member catalog, reusable public catalog and homepage selector share the mapping. Replaced the flat checklist while retaining search/price controls, product cards and compact sorting. useProductBrowse preserves existing input URLs, combined filters and shop scope; group/type changes reset page 1, refresh/back restores selections, and mixed-group legacy links remain accessible through All products. Shop create/edit forms narrow types by group and restore the group from the loaded product type; only productType is submitted. Favorites, visited history and admin tables are unchanged.

The frontend AGENTS.md still references unavailable Petoria docs. Applied its existing architecture/Apollo/Yarn rules using the available local Gamenix handoff docs and sibling gamenix365 backend docs as authorized by this task; did not edit AGENTS.md or the user's skill files.

Validation: yarn tsc --noEmit --incremental false PASS; yarn node scripts/test-product-categories.cjs PASS (five exact mappings, all 13 types, filter preservation, reset/default behavior, URL round trips, legacy mixed links and All products). yarn build PASS using Node 20.19.0 in /private/tmp/gamenix-categories-preview (92 static pages; source development server/cache preserved). Existing Browserslist/i18next diagnostics remain.

Isolated Chrome production-preview checks with intercepted GraphQL fixtures PASS: all tab/type requests, All in this category/All products, refresh/back, legacy mixed links, retained text/price/sort, shop ownership scope, homepage category navigation, keyboard tab activation, 390px viewport overflow, create-form choices and RAM edit-group restoration. Desktop/mobile screenshots inspected. Backend both TypeScript checks/build and 34 tests PASS, including input/schema validation for CPU/RAM/PLAYSTATION and prior product types. No live database products were created/updated, no migration ran and no deployment was performed. Deploy backend enum support first.

## Frontend redesign through existing layouts — 2026-10-10

Completed the user's full Gamenix365 frontend redesign with the latest pasted brief's dark gaming palette: #080B16/#101426 backgrounds, #15182B cards, #090D19 navigation, #9747FF/#29B6F6 accents, white primary text and #A5A8BD secondary text. This revised brief supersedes the earlier white NZXT palette. The supplied NZXT screenshots informed spacing, card hierarchy and shared navigation structure.

Preserved the original Nestar layout architecture across all 25 route components:

- LayoutHome / withLayoutMain: homepage.
- LayoutFull / withLayoutFull: product details.
- LayoutBasic / withLayoutBasic: products; shops/details; community/details; member profile; My Page and its existing user/shop sections; login/signup; basket checkout through the existing menu and orders page; events/details/management/registrations; support; About.
- LayoutAdmin / withAdminLayout: admin index redirect, members, products, community, events, FAQ, notices and inquiries.

Each public layout renders exactly one existing Top, one page-content slot and one existing Footer. Pages do not independently render shared navigation/footer. Admin keeps its existing AppBar, Drawer, MenuList and ADMIN guard. No new layout/header/footer files were added. There are no separate user/shop layouts in this repository; their existing LayoutBasic + MyMenu structures are retained.

Styled every existing page and active member/My Page view through separate feature SCSS files. Mobile placeholder branches now render the existing page content responsively. Existing wide management tables scroll within their panels. Homepage retains its data-backed Swipers, shows five cards at large desktop widths, and displays the existing search text field alongside category, advanced search and search action. The same search filter now renders on phones. Added a phone account shortcut to the existing login/My Page destinations. The article editor uses its installed dark theme; upload and publish hooks are unchanged. Static About branding/copy now describes gaming rather than real estate.

Followed the user's page-by-page commit workflow: TypeScript check, source-logic comparison, responsive browser verification, diff review and explicit-file staging before each individual page commit. Shared layouts and product cards have separate commits. No amendments, squashes, bulk staging or mixed-page commits were used. Final checks corrected FAQ answer wrapping and My Page follow-view pagination in additional isolated commits.

Validation:

- ./node_modules/.bin/tsc --noEmit --incremental false: PASS after every page and at completion.
- yarn build with Node 20.19.0 in an isolated preview copy: PASS; all 92 localized static pages generated. The workspace development server/cache was left intact. Existing Browserslist/i18next diagnostic messages remain.
- Layout ownership audit: PASS for all 25 routes; one Top/Footer in each public layout, no shared UI imported by pages. The admin entry still redirects to /_admin/users.
- TypeScript AST comparison against starting commit c75cd50: PASS for all 53 edited TSX files with logic-bearing checks (Footer is static presentation and excluded). useQuery/useMutation/useEffect/useCallback/useState/useReactiveVar calls, JSX event callbacks and named *Handler declarations are unchanged.
- Protected source comparison against c75cd50: GraphQL documents, Apollo configuration, auth helpers, cart state/hooks, models/enums, Next configuration, dependencies and lockfiles unchanged.
- Headless Chrome with temporary intercepted GraphQL data: public routes, every active member/My Page section, all seven admin management pages and the admin entry redirect passed at 1440px, 900px and 390px. Populated fixtures covered products, shops, articles, events, registrations, follows, orders and admin tables. Final checks included expanded FAQ answers, user event applications, organizer participant panels and shop product editing. No document-level horizontal overflow or client-navigation exceptions in the final checks.
- Homepage advanced search opens/closes and fits desktop/phone viewports. Mobile account shortcut opens the existing login page.
- Basket opens with a selected product, quantity increases, and clear works; empty login stays disabled; signup exposes Phone and USER/SHOP choices; login/signup toggle works; guest admin navigation redirects to home. Rechecked these interactions against the production build.
- git diff --check and scope review: PASS. No backend or dependency changes; no deployment.

Verification limits: browser role checks use decoded-token fixtures rather than real credentials, and all GraphQL requests are intercepted. No live login/logout, backend persistence, uploads, order placement or admin mutations were submitted. Existing admin FAQ/notice/inquiry controls contain placeholder handlers; these were preserved and their presentation checked. Earlier direct-load testing observed community-detail hydration warnings and an auth-initialization redirect on My Page; their existing routing/auth patterns were retained, and baseline reproduction was not performed. Client navigation after role initialization passed. The basket remains its existing MUI menu rather than a new cart interaction.

Concurrent user edits to AGENTS.md, SKILLS.md and skills/ were excluded from redesign commits.

## Frontend homepage visual redesign — 2026-10-10

Implemented the user-approved NZXT-inspired design direction with Gamenix365 branding: white homepage, pale purple announcement strip, charcoal navigation/footer, rounded gaming hero, purple CTA and section labels, and light-gray product cards with larger contained images and clear prices. Reused the existing three homepage card components and Swiper instances. Desktop shows three cards, tablet shows two and mobile retains swipeable cards. The desktop category/advanced search filter remains below the hero. Mobile retains its navigation destinations with the basket next to the brand. The former decorative real-estate FiberContainer is replaced in the homepage layout only; its source is unchanged.

The user specifically requested separate SCSS files and existing indentation. Desktop files retain tabs; mobile files retain two-space indentation. Header/footer styles were removed from main.scss into dedicated files; mobile homepage styles moved into their own file. Unrelated page styles remain in place. The footer now links to existing store, shop, community, events, support and about routes; the previous static Nestar placeholder columns and inactive subscription markup were replaced with Gamenix365 content.

Files modified:

- libs/components/layout/LayoutHome.tsx
- libs/components/Top.tsx
- libs/components/Footer.tsx
- libs/components/homepage/TrendProducts.tsx
- libs/components/homepage/PopularProducts.tsx
- libs/components/homepage/TopProducts.tsx
- libs/components/homepage/TrendProductCard.tsx
- libs/components/homepage/PopularProductCard.tsx
- libs/components/homepage/TopProductCard.tsx
- scss/pc/main.scss
- scss/pc/header.scss (new)
- scss/pc/footer.scss (new)
- scss/pc/homepage/homepage.scss
- scss/mobile/main.scss
- scss/mobile/header.scss (new)
- scss/mobile/footer.scss (new)
- scss/mobile/homepage.scss (new)
- docs/ai/COMPLETED_TASKS.md

Validation:

- ./node_modules/.bin/tsc --noEmit --incremental false: PASS.
- npm run build with installed Node 20.19.0: PASS, 92 static pages generated. Existing Browserslist/i18next warnings remain.
- Temporary TypeScript AST comparison against HEAD: hooks, JSX event handlers and named product handlers unchanged in every edited component with business logic. GraphQL documents, authentication, basket state/components, hooks, models, enums and pages unchanged. No backend files or dependencies changed.
- Production headless Chrome checks at 1440px, 900px and 390px: PASS for hero image loading, populated card layout, price/view displays and no document-level horizontal overflow. Desktop/mobile footer screenshots inspected.
- Browser-only GraphQL fixtures verified card detail navigation, guest like authentication feedback, Add to Basket from the unchanged catalog, quantity increase, clear basket and mobile basket opening. Existing category dropdown/selection and filtered product routing verified. The homepage cards did not previously expose Add to Basket; no new purchase behavior was added there.
- Existing public header/footer destinations /, /product, /shop, /events, /community?articleCategory=FREE, /cs, /account/join and /about returned HTTP 200.
- git diff --check and change-scope review: PASS.

Limits: the live homepage returned no product rows, so populated-card and basket verification used temporary browser-only fixtures, with no sample data in application source and no live mutations/orders submitted. Authenticated login/logout and authenticated like persistence were not exercised; their source handlers and GraphQL operations are unchanged. The hero uses an externally hosted Unsplash stock gaming photograph, verified in the browser, rather than NZXT assets. Separate redesigns of other pages and the basket panel remain deferred. No deployment was performed.

## Frontend marketplace Agent → Shop naming — 2026-10-10

Renamed remaining marketplace identifiers in gamenix365-next: GET_SHOPS/GetShops, ShopsInquiry/ShopSearch, query consumers, product state, admin SHOP filter, component/style folders, CSS/Swiper selectors, image assets and references, FAQ category/copy, and English/Korean/Russian translations. Event organizer links now open /shop/detail?shopId=... . Moved ReviewCard to libs/components/shop, SCSS to scss/pc/shop, and assets to banner/shops.webp and profile/shop.png.

The sibling backend MemberResolver was inspected read-only and still exposes getAgents with AgentsInquiry. GET_SHOPS preserves these wire names and aliases the result as getShops. Existing /agent redirects and agentId fallback remain for old links. Browser navigator.userAgent, AI instructions and historical changelogs/docs retain their distinct meaning. No backend, database, dependency or history changes were made.

Validation: ./node_modules/.bin/tsc --noEmit --incremental false PASS; production npm run build with installed Node 20.19.0 PASS (default shell Node 16 is unsupported by Next.js); offline GraphQL execution/validation of the shop response projection PASS, including legacy input, aliased list and pagination; git diff --check PASS. Existing node scripts/test-basket.cjs FAILS because syncBasketStorage is not exported by libs/cart.ts; neither basket source nor test was changed. No live API or visual browser checks ran.


## Frontend header basket adapted from Perfumia — 2026-10-10

Implemented in gamenix365-next only. Read Perfumia React's useBasket, header Basket and product add flow as the reference; Perfumia and backend files were not modified.

- libs/cart.ts and libs/hooks/useBasket.ts: shared reactive basket, SSR-safe browser storage, restore validation, storage-event synchronization, quantity controls, delete/clear and single-shop checks.
- libs/components/basket/Basket.tsx and AddToBasket.tsx: header badge/menu, product controls, delivery/pickup estimates, login/account/address checks and createOrder checkout. Failure retains the basket; success clears it and opens /orders. Numeric inventory remains hidden.
- libs/components/Top.tsx, libs/components/product/ProductCard.tsx and pages/product/detail.tsx: connect the header and product add actions, with card height accommodating the new button.
- apollo/user/query.ts and mutation.ts: restore GET_MY_ORDERS, CREATE_ORDER and UPDATE_ORDER using the actual backend OrderResolver/DTO contract, enabling the existing orders destination.
- scripts/test-basket.cjs: offline state and checkout checks (node scripts/test-basket.cjs).

Validation: offline basket/checkout checks PASS; all three order documents and delivery/pickup variables PASS against a schema generated from the actual backend resolver/DTOs. TypeScript has only the nine existing Events missing-file/export errors, with no basket/order errors. No live order, database or browser visual verification was performed.


## Events and EventParticipant operations — 2026-10-10

COMPLETED after approval of the Events proposal and eventStart deadline clarification. Working tree was clean before this increment. Auth/guards, ProductService, OrderService, MemberService and community code are unchanged.

Modified source files, relative to apps/gamenix-api/src:

- components/event/event.module.ts: register existing EventParticipant/Member models and import AuthModule.
- components/event/event.resolver.ts: 6 queries and 9 mutations, existing role decorators and AuthMember identity.
- components/event/event.service.ts: SHOP management, public/owner/admin queries, USER applications/cancellation/history, SHOP/ADMIN review, current-member authorization and transactional capacity coordination.
- libs/dto/event/event.input.ts: nested filters, pagination, sorting and shop/admin includeDeleted inquiries; organizer stays internal.
- libs/dto/event/event.ts: nullable deletedAt and Events list/metaCounter wrapper.
- libs/dto/event-participant/event-participant.input.ts: registration exposes eventId only; add participant inquiries and nested status/event filters.
- libs/dto/event-participant/event-participant.update.ts: require REGISTERED or REJECTED for review.
- libs/dto/event-participant/event-participant.ts: list/metaCounter wrapper and optional eventData/memberData history details.
- libs/enums/participant.enum.ts: add PENDING/REJECTED, preserving REGISTERED/CANCELLED.
- schemas/Event.model.ts: add deletedAt with null default; existing fields/collection remain.
- schemas/EventParticipant.model.ts: default new applications PENDING; refs and unique pair index remain.
- libs/config.ts: add availableEventSorts.

Created components/event/event.service.spec.ts with 55 offline cases covering roles, ownership, required fields/dates/capacity, lifecycle, application/review, cancellation/reapplication, duplicate errors, moderation, list pipelines, DTO/schema contracts, GraphQL generation and real module DI. Mocks test business decisions/session wiring, not MongoDB isolation.

Created components/event/event.integration.spec.ts with 5 opt-in cases for concurrent duplicates/approvals, capacity-decrease contention, rollback and actual filter/pagination/history queries. Requires EVENT_TEST_MONGO_URI pointing to a transaction-capable test server; creates and drops only a fresh gamenix_event_test_* database. Never uses the application's configured database URI.

Validation executed:

- npx tsc -p apps/gamenix-api/tsconfig.app.json --noEmit — PASS.
- npx tsc -p apps/gamenix-batch/tsconfig.app.json --noEmit — PASS.
- npm run build — PASS (API).
- ./node_modules/.bin/nest build gamenix-batch — PASS.
- ./node_modules/.bin/jest --runInBand --silent — PASS: 88 tests / 3 suites; 5 integration tests / 1 suite skipped because no dedicated URI is configured. Includes 55 event tests and 33 existing tests.
- Full offline API GraphQL schema generation — PASS: 8 resolvers / 25 queries / 33 mutations. Real EventModule DI also PASS in the event suite.
- git diff --check — PASS.

Updated all six docs/ai handoff files, preserving earlier migration history and decisions. No live DB, HTTP/e2e or image upload tests ran; concurrency/rollback/topology remain unverified against MongoDB. Event-image directory/target integration remains separate work, as described in BACKEND_MIGRATION. No data migration, dependency installation, auto-fixing lint, schema relocation or commit was performed. Stop after Events; other modules require a new request.

## OrderService aligned with existing services — 2026-10-10

Reviewed ProductService, MemberService, BoardArticleService, CommentService and LikeService. Refactored all four existing OrderService methods to use their formatting, input destructuring, search/match objects, targetOrder/result naming, explicit model result types and fluent Mongoose queries ending in exec(). Expanded the aggregation lookups and item data for readability; named the product-only sum subtotal. Kept existing exception classes/messages, query filters, write ordering, shipping, ownership, status/stock/points behavior and separate writes. No helpers, methods, transactions, validations, dependencies or GraphQL changes were added. Existing tests required no changes.

Recorded the user's ongoing refactoring style preference in DECISIONS.md. Only OrderService and these two handoff docs changed in this increment; pre-existing changes were preserved. Validation: all 33 tests across 2 suites PASS (including offline GraphQL checks); API/batch TypeScript checks with --noEmit PASS; npm run build PASS (API); git diff --check PASS. No live MongoDB or HTTP/e2e tests were run.

## Clearer updateOrder flow — 2026-10-10

Simplified updateOrder only: replaced canProcess/canFinish flags with an explicit next-status mapping, returned immediately after FINISHED and flattened the PROCESS stock/points steps. Added short comments explaining the flow. Existing checks cover business rules rather than duplicated DTO input validation, so ownership, active member/shop, allowed transitions, conditional status claiming, nonempty items and conditional stock deductions remain. No sessions, helpers, GraphQL changes or new behavior were introduced. Separate-write failure limitations documented below still apply.

Expanded transition tests to cover skipped and backward changes without status, stock or point writes. Validation: all 33 tests across 2 suites PASS (including offline GraphQL checks); API and batch TypeScript checks with --noEmit PASS; npm run build PASS (API); git diff --check PASS. No live database or HTTP/e2e tests were run. Only OrderService, its existing order-delivery test file and this ledger were edited in this increment; pre-existing changes were preserved.

## Simplified Express-style OrderService — 2026-10-10

COMPLETED after the user explicitly approved removal of transactions as well as unnecessary service validation. Existing uncommitted migration changes were preserved.

Changes:

- components/order/order.service.ts: only four original methods remain. Removed sessions, withTransaction, assertActiveMember, service-level enum/address/cart checks duplicated by DTOs/schemas, safe-integer/finite-number checks and duplicate-product Set rejection. Creation follows find → map → reduce → create → recordOrderItem; item persistence follows map/Promise.all/create. Current member/shop checks are inline; database prices, ownership, stock checks, status transitions and shipping rules remain.
- components/member/member.service.ts: reverted only the earlier session-support hunks in memberStatsEditor. It again takes the original StatisticModifier argument and performs its existing $inc. No other member logic changed.
- components/order/order-delivery.spec.ts: mocks now reflect separate writes; input validation is tested at its DTO/schema boundary. Added duplicate-line totals and six status/stock/points cases, including repeated/competing requests and the explicit partial-write consequence.
- Updated this file, BACKEND_MIGRATION, DECISIONS and NEXT_STEPS. Schemas, DTOs, enums, GraphQL operations, auth/guards, modules and product services were not changed in this increment.

Without transactions, updateOrder first claims the old status using a conditional update, then deducts stock and grants one point using MemberService. This prevents competing requests from applying the same transition twice. A failed later write does not roll back the status or earlier writes. Creation may leave incomplete items; retrying the same PROCESS status does not repair failures. These limits are intentional under the user's latest decision, not guarantees of atomicity.

Validation: npx tsc for apps/gamenix-api/tsconfig.app.json and apps/gamenix-batch/tsconfig.app.json with --noEmit PASS; npm run build PASS (API); ./node_modules/.bin/jest --runInBand --silent PASS, 2 suites / 30 tests (25 order tests and 5 existing guard tests); git diff --check PASS. Offline GraphQL schema checks are included. No auto-fixing lint, live MongoDB tests or HTTP/e2e tests were run. Competing-update tests use an atomic mock and do not replace database concurrency verification.

## Delivery pricing, order address and pickup — 2026-10-10

COMPLETED under the user's clarified delivery/address request and confirmed fee rules. Added orderAddress, restored orderDelivery as a numeric price and introduced PICKUP / DELIVERY fulfillment choices. DELIVERY is the default and requires an address; PICKUP has free shipping and may omit it.

Pricing in USD, once per order: any delivered CHAIR or DESK costs 15, including mixed same-shop orders; other delivery costs 5 below subtotal 100 and 0 at/above 100; pickup costs 0 for every category. Totals use database product prices times quantities plus the delivery fee, rounded to two decimals. No discount is applied.

Files changed for this increment (source paths relative to apps/gamenix-api/src):

- schemas/Order.model.ts: numeric nonnegative fee, separate conditionally required address and fulfillment enum/default.
- libs/enums/order.enum.ts: registered OrderDeliveryType PICKUP / DELIVERY; OrderStatus unchanged.
- libs/dto/order/order.ts: fee/address/fulfillment output fields; address nullable for pickup.
- libs/dto/order/order.input.ts: fulfillment choice and conditionally required address; fee/total remain server-controlled.
- components/order/order.service.ts: address/fulfillment checks and simple shipping calculation in createOrder. Method names are unchanged; item persistence, history, stock/status/points and authorization method bodies remain unchanged.
- components/order/order-delivery.spec.ts: 19 focused schema, validation, GraphQL and service fee tests.
- This file plus BACKEND_MIGRATION, DECISIONS and NEXT_STEPS: current semantics, rules, validation and compatibility notes. No guard, authentication, product service, MemberService, resolver, OrderUpdate or module wiring changes were made in this increment. Pre-existing working-tree changes were preserved.

Example delivery creation input: {orderDeliveryType: DELIVERY, orderAddress: "Seoul address", orderItems: [{productId: "<product-id>", itemQuantity: 1}]}. For pickup use PICKUP and omit orderAddress. The server returns orderDelivery and orderTotal.

Validation:

- npx tsc -p apps/gamenix-api/tsconfig.app.json --noEmit: PASS.
- npx tsc -p apps/gamenix-batch/tsconfig.app.json --noEmit: PASS.
- npm run build: PASS (API).
- ./node_modules/.bin/nest build gamenix-batch: PASS.
- ./node_modules/.bin/jest --runInBand --silent: PASS, 2 suites / 24 tests (19 new order tests and the existing 5 guard tests).
- Offline GraphQL schema generation, field types, default choice and server-controlled input contract: PASS within the tests.
- Method/body comparison: item persistence, order history, status/stock/points and authorization logic preserved.
- git diff --check: PASS. No auto-fixing lint was run.

Tests cover numeric/negative/free shipping, required delivery address, pickup without address, default fulfillment, quantity-based threshold, 99.99/100 boundary, chair/desk fees, mixed orders, total calculation, stored item prices and supplied-fee spoofing. Service database calls are mocked. Live MongoDB transactions/rollback/concurrency and HTTP/e2e behavior were not tested. Existing order documents and frontend requests using the old string orderDelivery contract require a reviewed migration; none was executed.

## Perfumia-style order implementation — 2026-10-09

COMPLETED under the new order implementation request. The working tree was clean before this task. Read Perfumia's order service/controller/types/enums/schemas/router as a reference; no Perfumia files were modified. Preserved Gamenix ER schemas, string delivery address and product-only totals as explicitly selected by the user.

Files changed (all source paths relative to `apps/gamenix-api/src`):

- `components/order/order.module.ts`: register existing OrderItem, Product and Member models alongside Order; import AuthModule.
- `components/order/order.resolver.ts`: authenticated createOrder, getMyOrders and updateOrder following existing decorators and DI patterns.
- `components/order/order.service.ts`: server-side price snapshots/totals, active member/shop checks, one-shop validation, paginated buyer order joins, owned forward-only status changes, transactional stock decrement and one-point reward on PROCESS, same-state retry handling and session cleanup.
- `libs/dto/order/order.input.ts`: creation address/items and OrdersInquiry pagination/status filter.
- `libs/dto/order/order.update.ts`: only order ID and required status; remove client-controlled total/address from status commands.
- `libs/dto/order/order.ts`: optional aggregation fields orderItems/productData.
- `libs/dto/order-item/order-item.input.ts`: only quantity/product ID; prices and parent order IDs are assigned server-side.
- Added `components/order/order.service.spec.ts` and `components/order/order.resolver.spec.ts`.
- Updated this file, BACKEND_MIGRATION, DECISIONS and NEXT_STEPS. No schemas, guards, auth implementation, product services, event components, dependencies or database configuration changed.

New GraphQL input examples:

```graphql
# createOrder(input: OrderInput!): Order!
# input: {orderDelivery: "Seoul address", orderItems: [{productId: "<product-id>", itemQuantity: 2}]}
# getMyOrders(input: OrdersInquiry!): [Order!]!
# input: {page: 1, limit: 10, orderStatus: PROCESS} # status is optional
# updateOrder(input: OrderUpdate!): Order!
# input: {_id: "<order-id>", orderStatus: PROCESS} # then FINISHED
```

Validation:

- `npx tsc -p apps/gamenix-api/tsconfig.app.json --noEmit`: PASS. Subsequent API and batch checks using the installed `./node_modules/.bin/tsc` also PASS.
- `npx tsc -p apps/gamenix-batch/tsconfig.app.json --noEmit`: PASS.
- `npm run build`: PASS (API).
- `./node_modules/.bin/nest build gamenix-batch`: PASS.
- `./node_modules/.bin/jest --runInBand`: PASS, 3 suites / 32 tests (27 order tests plus the existing 5 guard tests).
- GraphQL schema generation and actual OrderModule dependency resolution: PASS offline within those tests.
- `git diff --check`: PASS. No auto-fixing lint was run.

Coverage includes database-derived prices/ownership, mixed shops, invalid/duplicate items, stock and approval checks, buyer-only listing/update filters, transitions, repeat PROCESS, same-session writes, failed item writes and later-item stock failure, nested DTO validation and GraphQL input exposure. Database operations are mocked: no live MongoDB rollback/concurrency, deployment topology, payment or HTTP/e2e verification occurred.

Operational limits: MongoDB transactions require a replica set or sharded cluster. PAUSE does not reserve stock; availability is rechecked on PROCESS. PROCESS is not payment verification. Create retries can create separate orders. No cancellation/restock, shop/admin order management or event business logic was added. The separate catalog approval gap remains unchanged.

## Event and order component scaffolds — 2026-10-09

COMPLETED: created six files under `apps/gamenix-api/src/components`:

- `event/event.module.ts`, `event/event.resolver.ts`, `event/event.service.ts`
- `order/order.module.ts`, `order/order.resolver.ts`, `order/order.service.ts`

Modified `components/components.module.ts` to import/register both modules. Kept existing singular domain naming, @Module/@Resolver/@Injectable decorators, constructor injection, Mongoose model registration and service-export conventions. Event and Order reuse existing schemas and DTO types in place. Related OrderItem/EventParticipant models are not registered here.

No application operations or business logic were introduced. Authentication, guards, uploads, product/member logic, schemas and DTOs remain unchanged. Existing event/order data definitions now have modules/services/resolvers, but CRUD, checkout and registration operations remain unimplemented. Updated BACKEND_MIGRATION, COMPLETED_TASKS and NEXT_STEPS to distinguish scaffolding from feature completion.

Validation: both app `npx tsc -p .../tsconfig.app.json --noEmit` checks PASS; `npm run build` PASS (API); `npm test -- --runInBand --watch=false --silent` PASS (1 suite / 5 tests currently present). An offline Nest TestingModule with mocked model providers resolved EventResolver/EventService and OrderResolver/OrderService successfully. No live database connection, deployed index or runtime feature behavior was tested.

## Guard preservation correction — 2026-10-09

At the user's request, reverted only the agent's RolesGuard changes and the dependent AuthModule Member-model registration/export. No user changes existed in those diffs. Production `roles.guard.ts`, `auth.guard.ts`, `without.guard.ts` and `auth.module.ts` now match HEAD exactly (verified with git diff --exit-code).

Retained service changes: SHOP/PENDING signup, public ADMIN signup rejection and prevention of self-service role/status writes. The user's PENDING enum addition is preserved. Existing ADMIN operations and all other architecture remain unchanged.

Updated the newly created `components/auth/guards/shop-approval.spec.ts` to test unchanged role-based behavior instead of the removed current-member checks. The test explicitly records that PENDING SHOP tokens are still allowed by the original guard. No production guard modifications or replacement authorization feature remains. Updated these four handoff docs to distinguish the remaining approval-enforcement gap from the historical completed implementation below.

Current validation:

- API TypeScript check: PASS.
- Batch TypeScript check: PASS.
- npm run build: PASS (API).
- nest build gamenix-batch: PASS.
- npm test -- --runInBand --watch=false --silent: PASS, 3 suites / 38 tests.
- Production guards/AuthModule compared with HEAD: identical.

SHOP operational status restrictions and current-database authorization freshness are NOT implemented after this reversal. Existing admin status updates still work, but PENDING accounts are not prevented from SHOP role-protected operations. No alternative solution was introduced automatically. Earlier 44-test and enforcement claims below describe the superseded state.

## Earlier records — latest correction takes precedence

## Minimal Phase 2 SHOP approval — 2026-10-09

COMPLETED after the user approved the revised minimal file list. Only the user's existing MemberStatus.PENDING addition was uncommitted at the start; it was preserved without edits. The broader earlier auth/upload changes were not present and were not restored.

Source files modified:

- `apps/gamenix-api/src/components/member/member.service.ts` — reject public ADMIN signup; set SHOP signup to PENDING before the unchanged hash/create/token sequence; reject self-updates of role/status to prevent approval bypass. Existing login and admin update implementation are unchanged.
- `apps/gamenix-api/src/components/auth/guards/roles.guard.ts` — after unchanged JWT verification, load current Member and require the current role; require ACTIVE for SHOP/ADMIN. Missing current members are denied. Existing JWTs reflect approval/blocking/demotion at the next role-protected request. Ordinary USER status rules were not expanded.
- `apps/gamenix-api/src/components/auth/auth.module.ts` — register/export the existing Member model so consumer-module RolesGuards can query it; AuthService remains unchanged.

Test files created:

- `apps/gamenix-api/src/components/member/shop-approval.spec.ts`
- `apps/gamenix-api/src/components/auth/guards/shop-approval.spec.ts`

Documentation modified:

- `docs/ai/BACKEND_MIGRATION.md`
- `docs/ai/DECISIONS.md`
- `docs/ai/COMPLETED_TASKS.md`
- `docs/ai/NEXT_STEPS.md`

Existing operations used, without new mutations/DTOs:

- signup(input: MemberInput) and login(input: LoginInput).
- getAllMembersByAdmin(input: MembersInquiry), with SHOP/PENDING search filters, lists pending shops.
- updateMemberByAdmin(input: MemberUpdate) with {_id: shopId, memberStatus: ACTIVE} approves the account under existing ADMIN/RolesGuard authorization.

USER remains ACTIVE by the existing schema default. SHOP begins PENDING and may log in under the existing login rules, but cannot perform SHOP role-protected operations. Admin approval sets ACTIVE through existing trusted status management; no separate rejection workflow was implemented. Self role/status writes are rejected even though MemberUpdate retains these fields for the existing admin operation.

| Validation command | Result |
|---|---|
| `npx tsc -p apps/gamenix-api/tsconfig.app.json --noEmit` | PASS — no compilation errors |
| `npx tsc -p apps/gamenix-batch/tsconfig.app.json --noEmit` | PASS — no compilation errors |
| `npm run build` | PASS — API webpack |
| `./node_modules/.bin/nest build gamenix-batch` | PASS — batch webpack |
| `npm test -- --runInBand --watch=false --silent` | PASS — 3 suites, 44 tests |
| `git diff --check` | PASS |

The existing 20 ER tests were preserved. New tests cover unchanged USER signup/defaults, real bcrypt/JWT helpers, SHOP/PENDING signup/login, active login, existing credential/block rejection, public ADMIN rejection, self-approval/promotion denial, unchanged ordinary profile/image-path updates, existing admin filters/status updates, pending/active/blocked SHOP authorization, non-admin approval denial, stale-token approval/demotion behavior and cross-module Member-model injection.

Limitations: no live MongoDB or HTTP/e2e tests ran. Existing GraphQL upload mutations/static /uploads serving remain untouched; no HTTP upload endpoint was found in this checkout, so Axios upload compatibility is NOT VERIFIED. Existing ACTIVE-only profile-update behavior means a pending shop cannot save memberImage through updateMember before approval; the external/missing HTTP endpoint's persistence behavior is unknown. No new upload or signup-image requirement was added. No new admin bootstrap or existing-account reclassification was performed.

AuthService, AuthGuard/WithoutGuard, password hashing, JWT payload/signing, member resolvers/DTOs, schemas, product/order/event/community/socket source, app paths, dependency/config files and other handoff files were not changed. No lint auto-fix, commits or further phase work was performed. npm log-directory sandbox warnings did not affect successful checks.

Earlier phase records below retain historical decisions and validation; this revised minimal implementation is the current source of truth for shop approval.

## Earlier phase records

## EventParticipant completion — 2026-10-09

COMPLETED: the user confirmed ParticipantStatus REGISTERED / CANCELLED and authorized the remaining Phase 1 data definitions. Phase 1 ER schemas/DTOs/enums are now complete. Earlier partial-status records below describe the state before this follow-up.

Created (paths relative to `apps/gamenix-api/src`):

- `schemas/EventParticipant.model.ts`: exactly the ER fields plus standard Mongoose metadata, timestamps, collection `eventParticipants`, required Event/Member ObjectId refs, default REGISTERED, enum validation and unique compound `(eventId, memberId)` index.
- `libs/enums/participant.enum.ts`: ParticipantStatus REGISTERED / CANCELLED and GraphQL enum registration.
- `libs/dto/event-participant/event-participant.ts`: GraphQL output with IDs, status and timestamps.
- `libs/dto/event-participant/event-participant.input.ts`: required eventId, optional status, internal memberId for future authenticated assignment, matching existing ownership DTO conventions.
- `libs/dto/event-participant/event-participant.update.ts`: required `_id` and optional validated status; Event/Member references stay fixed in this DTO.

Modified: `apps/gamenix-api/src/libs/dto/er-model.spec.ts` with participant enum/GraphQL/ref/index/default/invalid-state/invalid-ID coverage, plus the six `docs/ai/*.md` handoff files to close the participant dependency and retain migration history. All other pre-existing working-tree changes were preserved. No schemas were relocated; no auth, guards, product services, orders, community or batch source was changed in this follow-up.

Validation after implementation:

| Command | Result |
|---|---|
| `npx tsc -p apps/gamenix-api/tsconfig.app.json --noEmit` | PASS — no compilation errors |
| `npx tsc -p apps/gamenix-batch/tsconfig.app.json --noEmit` | PASS — no compilation errors |
| `npm run build` | PASS — API webpack |
| `./node_modules/.bin/nest build gamenix-batch` | PASS — batch webpack |
| `npm test -- --runInBand --watch=false` | PASS — 1 suite, 20 tests |

The unique index covers CANCELLED records too; future registration code must decide how to reuse an existing pair. Only offline schema/index definitions and DTO validation were tested; no live database/index deployment or duplicate-write integration test was run. npm log-directory sandbox warnings did not affect successful results.

No registration services, GraphQL registration operations or application model providers were added. Future authentication assignment, authorization, reference existence checks, capacity/deadlines, re-registration and duplicate-key handling remain business work requiring Phase 2 approval. Phase 2 has not started.

## Earlier ER Phase 1 increment — before participant completion, 2026-10-09

The working tree was clean before this increment. Completed: MemberType AGENT → SHOP, memberProducts schema/output/counters; Product schema, enum, DTOs, module/resolver/service rename and required lifecycle adaptations; Order, OrderItem and Event schemas/object/input/update DTOs/enums; directly dependent comment/like/view/notification/config/batch references. Product fields/categories match the ER; housing fields/filters and the old unique index are removed. Auth/JWT/guards/password behavior, community operations and sockets were preserved.

ProductStatus mapping was explicitly approved by the user: active PROCESS, sold FINISHED, deletion through deletedAt. PAUSE remains editable without a counter decrement. Sale and deletion paths now persist Date values; the focused tests exposed the old Moment default-import incompatibility, so these directly affected timestamp paths use native `new Date()`.

PARTIAL: EventParticipant requires confirmation of participantStatus values. No participant enum/schema/DTO files have been invented. Phase 1 is not declared fully complete. No order/event services, checkout, payment, inventory deduction, event registration, new WebSocket or frontend behavior has been implemented. New Order/OrderItem/Event schemas/DTOs are definitions, not runtime endpoints/providers.

### Validation for this increment

- Both API and batch TypeScript checks: PASS (no compilation errors).
- `npm run build`: PASS (API webpack).
- `./node_modules/.bin/nest build gamenix-batch`: PASS.
- `npm test -- --runInBand --watch=false`: PASS, 1 suite / 16 tests in the final working tree. Covers offline GraphQL DTO generation and Mongoose shape/reference/default/validation checks. Earlier, an additional lifecycle suite passed (23 total tests) after three timestamp tests exposed Moment default-import interop; the directly affected code was corrected. That lifecycle spec disappeared from the working tree during final review, so its removal was preserved and the remaining suite rerun. The file is not part of the final inventory.
- No lint auto-fix, live database migration, database integration, full-app HTTP/GraphQL authorization/e2e, frontend or socket testing was performed. Model refs/index definitions are not proof of deployed indexes or authorization. npm log-directory sandbox warnings did not prevent successful commands.

### Remaining compatibility and business work

Stored AGENT/PROPERTY data, old collection/field names, client documents and JWTs are not migrated automatically. Existing member-counter writes are nontransactional. No new SHOP enforcement services or one-shop order validation exist for the new definitions. EventParticipant remains the Phase 1 dependency; new operations and all Phase 2 work require separate approval.

### File inventory for this increment

The removed Property paths below are superseded by their corresponding Product files; no unrelated functionality/files were removed. No app directories were renamed. All paths are relative to the repository root.

#### Created

- `apps/gamenix-api/src/components/product/product.module.ts`
- `apps/gamenix-api/src/components/product/product.resolver.ts`
- `apps/gamenix-api/src/components/product/product.service.ts`
- `apps/gamenix-api/src/libs/dto/er-model.spec.ts`
- `apps/gamenix-api/src/libs/dto/event/event.input.ts`
- `apps/gamenix-api/src/libs/dto/event/event.ts`
- `apps/gamenix-api/src/libs/dto/event/event.update.ts`
- `apps/gamenix-api/src/libs/dto/order-item/order-item.input.ts`
- `apps/gamenix-api/src/libs/dto/order-item/order-item.ts`
- `apps/gamenix-api/src/libs/dto/order-item/order-item.update.ts`
- `apps/gamenix-api/src/libs/dto/order/order.input.ts`
- `apps/gamenix-api/src/libs/dto/order/order.ts`
- `apps/gamenix-api/src/libs/dto/order/order.update.ts`
- `apps/gamenix-api/src/libs/dto/product/product.input.ts`
- `apps/gamenix-api/src/libs/dto/product/product.ts`
- `apps/gamenix-api/src/libs/dto/product/product.update.ts`
- `apps/gamenix-api/src/libs/enums/event.enum.ts`
- `apps/gamenix-api/src/libs/enums/order.enum.ts`
- `apps/gamenix-api/src/libs/enums/product.enum.ts`
- `apps/gamenix-api/src/schemas/Event.model.ts`
- `apps/gamenix-api/src/schemas/Order.model.ts`
- `apps/gamenix-api/src/schemas/OrderItem.model.ts`
- `apps/gamenix-api/src/schemas/Product.model.ts`

#### Modified

- `apps/gamenix-api/src/components/comment/comment.module.ts`
- `apps/gamenix-api/src/components/comment/comment.service.ts`
- `apps/gamenix-api/src/components/components.module.ts`
- `apps/gamenix-api/src/components/like/like.service.ts`
- `apps/gamenix-api/src/components/member/member.resolver.ts`
- `apps/gamenix-api/src/components/member/member.service.ts`
- `apps/gamenix-api/src/components/view/view.service.ts`
- `apps/gamenix-api/src/libs/config.ts`
- `apps/gamenix-api/src/libs/dto/member/member.ts`
- `apps/gamenix-api/src/libs/enums/comment.enum.ts`
- `apps/gamenix-api/src/libs/enums/like.enum.ts`
- `apps/gamenix-api/src/libs/enums/member.enum.ts`
- `apps/gamenix-api/src/libs/enums/notification.enum.ts`
- `apps/gamenix-api/src/libs/enums/view.enum.ts`
- `apps/gamenix-api/src/schemas/Member.model.ts`
- `apps/gamenix-api/src/schemas/Notification.model.ts`
- `apps/gamenix-batch/src/batch.controller.ts`
- `apps/gamenix-batch/src/batch.module.ts`
- `apps/gamenix-batch/src/batch.service.ts`
- `apps/gamenix-batch/src/lib/config.ts`
- `docs/ai/BACKEND_MIGRATION.md`
- `docs/ai/COMPLETED_TASKS.md`
- `docs/ai/DECISIONS.md`
- `docs/ai/FRONTEND_MIGRATION.md`
- `docs/ai/NEXT_STEPS.md`
- `docs/ai/PROMPTS.md`

#### Superseded Property paths

- `apps/gamenix-api/src/components/property/property.module.ts`
- `apps/gamenix-api/src/components/property/property.resolver.ts`
- `apps/gamenix-api/src/components/property/property.service.ts`
- `apps/gamenix-api/src/libs/dto/property/property.input.ts`
- `apps/gamenix-api/src/libs/dto/property/property.ts`
- `apps/gamenix-api/src/libs/dto/property/property.update.ts`
- `apps/gamenix-api/src/libs/enums/property.enum.ts`
- `apps/gamenix-api/src/schemas/Property.model.ts`

## Historical snapshot — retained for migration history

The following records describe earlier repository states and proposals. Current status and accepted decisions above take precedence. Earlier validation records remain historical.

Snapshot: 2026-10-09 (Asia/Seoul).

## Status definitions and provenance

- **COMPLETED**: confirmed source/documentation exists or a recorded action finished; runtime success requires its own evidence.
- **IN PROGRESS**: work actually started and unfinished.
- **PLANNED / NOT STARTED**: requested target without implementation evidence.
- **NOT VERIFIED**: no executed validation result or insufficient runtime evidence.

This session contains the user instructions, attached documentation request, repository inspection, and creation of these six handoff files. It contains no prior backend implementation work. Pre-existing code below is not attributed to this session. Initial `git status --short` was clean; latest inspected commit was `1420cfd` (`feat: create Agents and Skills for AI agents`). The referenced handoff folder did not exist before this task.

## COMPLETED in this session

| Work | Evidence |
|---|---|
| Read attached request and repository instructions | `AGENTS.md`; user attachment |
| Inspect actual application/configuration/domain/test sources | `package.json`, `nest-cli.json`, `tsconfig.json`, both apps and sources listed below |
| Identify target/current discrepancies and validation boundaries | App names, AGENT role, property catalog, absent product/order/event/frontend sources |
| Create backend migration snapshot | `docs/ai/BACKEND_MIGRATION.md` |
| Record confirmed requirements versus pending mechanisms | `docs/ai/DECISIONS.md` |
| Create phased frontend plan without invented paths | `docs/ai/FRONTEND_MIGRATION.md` |
| Record evidence and validation status | `docs/ai/COMPLETED_TASKS.md` |
| Prioritize remaining work | `docs/ai/NEXT_STEPS.md` |
| Save reusable next-session prompts | `docs/ai/PROMPTS.md` |

The initial documentation task changed only the six handoff files. The subsequent authorized project rename is recorded below. No dependency was installed and no database migration was executed.

## Existing functionality confirmed in source, runtime NOT VERIFIED

| Area | Exact source evidence | Scope |
|---|---|---|
| API/batch monorepo | `nest-cli.json`, `apps/gamenix-api/src/app.module.ts`, `apps/gamenix-batch/src/batch.module.ts` | Gamenix app names/configuration now applied; original domain logic preserved |
| Authentication | `apps/gamenix-api/src/components/auth/auth.service.ts`; `components/member/member.service.ts` under the same `src` | bcrypt signup/login, JWT creation/verification; not a role migration |
| Member roles | `apps/gamenix-api/src/libs/enums/member.enum.ts` | USER / AGENT / ADMIN, no SHOP |
| Catalog module/resolver/service | `apps/gamenix-api/src/components/property/property.module.ts`, `property.resolver.ts`, `property.service.ts` | Property creation/read/update, agent/admin listing/actions, favorites/visited/likes |
| Catalog DTOs/enums/schema | `apps/gamenix-api/src/libs/dto/property/property.ts`, `property.input.ts`, `property.update.ts`; `libs/enums/property.enum.ts`; `schemas/Property.model.ts` under the same `src` | Real-estate fields and categories; no product stock |
| Member inquiries/updates/schema | `apps/gamenix-api/src/libs/dto/member/member.input.ts`, `member.update.ts`; `apps/gamenix-api/src/schemas/Member.model.ts` | AgentsInquiry, member counters and role/status inputs remain |
| Community | `apps/gamenix-api/src/components/board-article/board-article.resolver.ts`, `comment/comment.resolver.ts`, `follow/follow.resolver.ts`, `like/like.service.ts`, `view/view.service.ts` | Existing article/comment/follow operations, generic interactions and property-specific dependencies |
| Socket | `apps/gamenix-api/src/socket/socket.gateway.ts`, `apps/gamenix-api/src/main.ts` | Optional URL-token auth, client Map, global broadcast, five in-memory messages |
| Batch | `apps/gamenix-batch/src/batch.service.ts` | Property/agent rank reset and calculation; shared API model imports |
| Notifications/notices | `apps/gamenix-api/src/schemas/Notification.model.ts`, `Notice.model.ts` | Schema presence only; dedicated feature implementation not established |

## Migration completion ledger

| Target | Status | Evidence / missing work |
|---|---|---|
| Backend app naming/configuration rename | COMPLETED | Gamenix app folders, config/scripts/package metadata/imports and name labels |
| Property module/file/class/interface migration | PLANNED / NOT STARTED | Property domain names remain |
| Product GraphQL operation/input/output migration | PLANNED / NOT STARTED | Current operations are property-based |
| Gaming category DTO/enum/schema/filter migration | PLANNED / NOT STARTED | APARTMENT / VILLA / HOUSE and housing filters remain |
| AGENT → SHOP auth/member/permission migration | PLANNED / NOT STARTED | No SHOP enum; privileged-field policy needs review |
| Product ownership and inventory | PLANNED / NOT STARTED | Property owner predicate exists; no productLeftCount/product model |
| Order/order-item and single-shop validation | PLANNED / NOT STARTED | No implementation found |
| Event/participant and duplicate prevention | PLANNED / NOT STARTED | No implementation found |
| Community reuse for products | PLANNED | Existing community code needs PROPERTY references updated |
| Private customer/shop chat | PLANNED / NOT STARTED | Global chat exists; conversation routing/persistence absent |
| Next.js frontend migration | PLANNED / NOT STARTED here | Frontend checkout not found |

No application migration task is recorded as IN PROGRESS; this session completed documentation only.

## Initial documentation-task validation record

Read-only checks executed: `git status --short`, `git log -5 --oneline`, `rg --files`, targeted `rg -n`, directory listing, and source/config/test reads. These support implementation inventory, not compilation/runtime correctness. Documentation was checked for the six expected files, valid relative documentation links, and absence of tracked application changes.

| Command / check | Result this session |
|---|---|
| `npx tsc -p apps/gamenix-api/tsconfig.app.json --noEmit` | NOT VERIFIED during the initial documentation task — not run; paths were absent then |
| `npx tsc -p apps/gamenix-batch/tsconfig.app.json --noEmit` | NOT VERIFIED during the initial documentation task — not run; paths were absent then |
| Current-path API/batch TypeScript checks | NOT VERIFIED — not run |
| `npm run build` | NOT VERIFIED — not run; targeted Nestar API by default at that time |
| Unit/e2e, GraphQL, authorization, inventory/order, event, socket tests | NOT VERIFIED — not run |
| `npm run lint` | Not run; script uses `--fix` |

To preserve the six-file-only scope, builds and compiler checks that may emit build metadata/output were not run. Existing e2e files are `apps/gamenix-api/test/app.e2e-spec.ts` and `apps/gamenix-batch/test/app.e2e-spec.ts`; each checks a root greeting against `Hello World!`. No focused product/order/event/socket tests were found in the inspected source inventory. Test files do not establish passing tests.

## Known gaps and source findings

- App naming now matches `AGENTS.md`; target schema placement still differs from current `src/schemas`.
- Signup and ordinary member update expose `memberType`; member update also exposes `memberStatus`. Services pass these through, creating a privileged-field risk requiring tests and a focused fix.
- `RolesGuard` dereferences `authMember.memberType` before checking `authMember` for absence.
- Property update/admin update compute local `soldAt` / `deletedAt` values without copying them into the persisted input; timestamp behavior needs correction/verification.
- Socket gateway logs connection tokens, permits guests to send global messages, and has no private conversation authorization or durable history.
- Product stock, checkout, orders, tournaments/giveaways and registrations are absent from the inspected implementation.
- Deployed database contents, deployed API schema, frontend code, payment/shipping policy and historical validation outcomes are unknown.

These findings are from static inspection; runtime reproduction is NOT VERIFIED.

## Subsequent session work: project rename to Gamenix (2026-10-09)

COMPLETED: user requested `gamenix` naming, preserving existing structure and application logic. Renamed `apps/nestar-api` → `apps/gamenix-api` and `apps/nestar-batch` → `apps/gamenix-batch`. Updated `package.json`, root package names in `package-lock.json`, `nest-cli.json`, both `tsconfig.app.json` output paths, API/batch absolute imports, API/batch greeting labels and batch e2e describe label. Updated `AGENTS.md`, `SKILLS.md` and the handoff documentation to use Gamenix and current paths. Historical Nestar mentions remain only in documentation.

No domain refactor, schema relocation, dependency installation or database change was included. Validation executed successfully after the rename:

| Command / check | Result |
|---|---|
| `npx tsc -p apps/gamenix-api/tsconfig.app.json --noEmit` | PASS |
| `npx tsc -p apps/gamenix-batch/tsconfig.app.json --noEmit` | PASS |
| `npm run build` | PASS — default Gamenix API webpack compilation |
| `./node_modules/.bin/nest build gamenix-batch` | PASS — batch webpack compilation |
| Compare all moved application files to HEAD with only name/path substitutions | PASS |
| Package/lockfile root names and Nest project path consistency | PASS |

npm emitted a sandbox warning about writing its log directory; compilation/builds still exited successfully. No runtime/GraphQL/e2e tests were executed for this naming-only change.


## Full-stack integration blockers — 2026-10-10

The latest full-stack request authorizes minimal integration fixes beyond Events. Guards, JWT logic, schemas and operation names are preserved. MemberService.assertActiveShop checks current role/status for createProduct, updateProduct and getShopProducts. getMember permits PENDING/DELETE only for the signed-in member reading their own profile. Upload targets are allowlisted (member/article/property/product/event); directories are created before existing multipart writes. Validation is recorded in frontend docs/INTEGRATION.md; source changes alone do not establish live correctness. No database records migrated.

JWT environment integration correction — 2026-10-10: direct inspection of normal AppModule import confirmed JwtModule.register captured the literal "undefined" before ConfigModule loaded .env. Changed only registration to registerAsync/useFactory so the existing SECRET_TOKEN is read at Nest initialization. Token payload/signing/verification and all guards remain unchanged. Existing tokens issued with the previous misconfiguration require login again. No secret values were printed or modified.
