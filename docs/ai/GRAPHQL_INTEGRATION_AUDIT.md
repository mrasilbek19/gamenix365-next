# GraphQL integration audit

The contract was generated from 11 backend resolver classes using Nest's code-first schema factory without booting the applications or MongoDB. It exposes 31 queries, 47 mutations and no GraphQL subscriptions. Parsed and validated 75 frontend operation occurrences across `apollo/{user,admin}` and the raw multipart document in `libs/uploads.ts`. This includes use of `gql(...)` for `GET_MEMBER`. Every document validates for root fields, argument names, variable types, selection sets and inline enum literals. There are 74 distinct called root fields. The two `GET_COMMENTS` documents account for the duplicate root. The admin copy validates and has no consumers.

## Feature matrix

WORKING means the stated behavior was exercised by the evidence listed. PARTIAL means a source integration exists with a verified gap or a live check outstanding. BROKEN marks an observed failure with its verification scope, or a deterministic missing route behind an active control. UNUSED means there is no current frontend consumer for the stated contract. MISSING means the stated capability has no implementing interface or backend path.

| Feature | Status | Entry points and evidence |
| --- | --- | --- |
| Local basket, shop constraint and checkout UI | WORKING | Fixture tests cover add/remove, account storage, shipping display, order submission payload, failures and purchased-only cleanup. Backend order persistence is separate below. |
| KRW formatting, catalog filter and order estimation logic | WORKING | Frontend currency/date/category/filter scripts and backend money tests pass. Fee behavior at the threshold was exercised offline. Live catalog and checkout response were not checked. |
| Catalog/homepage/shop directory, product detail, likes and viewed/favorite lists | PARTIAL | `getProducts`, `getProduct`, `getAgents`, `getFavorites`, `getVisited` and target-like roots validate. Product visibility differs for list/detail by design for legacy prices. Live data, product pictures and role/filter paths were not checked. |
| SHOP approval and store management | PARTIAL | Signup/approval fixture tests and schema contract exist. Backend `assertActiveShop` prevents pending product writes. Admin approval uses `updateMemberByAdmin` and session refresh needs live role/state validation. |
| Login, signup and session | PARTIAL | JWT, role and frontend payload tests pass. Thirty-day JWT claims and selective account-status rechecks leave revocation policy unresolved. No live account calls. |
| Google and password recovery | PARTIAL | `loginAndSignupWithGoogle` and three reset operations are integrated. Unit tests cover identity/reset behavior. Google audience and SMTP delivery were not exercised. |
| MyPage, email and profile photo | PARTIAL | `getMember`, `updateMember` and `imagesUploader`. Multipart, auto-save, draft preservation and owner isolation pass in frontend fixtures. Backend emails are owner-scoped. No real upload/storage check. |
| Standalone email verification | MISSING | Owner-readable verification flag and verified Google email exist. No current standalone verify/request roots for password accounts. |
| Buyer order history and internal progress | PARTIAL | `getMyOrders` and `updateOrder` are wired. Updates are buyer-owned, stock and points occur after PROCESS, and balance between payment and fulfillment is unresolved. |
| Seller/ADMIN order fulfillment and real shipment tracking | MISSING | No seller/admin order queue, shipment entity or tracking mutation/query. Internal PAUSE/PROCESS/FINISHED UI exists. |
| Real direct KakaoPay sandbox checkout | BROKEN | Last provider check on 2026-11-02 was rejected before TID issuance with a Web-domain configuration error. Source and fixture preparation/approval/recovery/verification/cancellation pass. No newer live result was available for this audit. |
| Community, comments, views, follows and ratings | PARTIAL | Public browse, owner flows and moderation are connected. Review unit tests pass. Live sequencing, moderation policy, counters and author/target permissions need integrated coverage. |
| Events and participants | PARTIAL | Public and role-based operations validate. Public visibility fixtures pass. Registration/capacity transactions need current MongoDB integration tests. |
| Notification inbox/socket | PARTIAL | List/count/mark-read and recipient-only socket fixtures pass. Recipient and live session behavior were not exercised. |
| Public chat | PARTIAL | Raw WebSocket chat renders in Community. No GraphQL subscription, persistence or moderation. Live socket session not verified. |
| ADMIN users/products/articles/events and moderation | PARTIAL | Real domain roots validate. Browser role enforcement, fresh authorization and destructive action policy need current runtime coverage. |
| ADMIN support | BROKEN | Existing routes and tables render placeholders. Notice create/edit points at absent `/_admin/cs/notice_create`. No FAQ, notice or inquiry GraphQL management. |
| Public support pages | PARTIAL | Static content exists. Inquiry submission/history and a backend support workflow are missing. |
| AI shopping assistant | MISSING | Existing UI explicitly says unavailable and disables Send. No backend service or GraphQL contract. |
| Backend diagnostics | UNUSED | `sayHello`, `checkAuth`, `checkAuthRoles` are available without an application consumer. They may be used in runbooks. |
| Single-file upload mutation | UNUSED | Current frontend calls `imagesUploader` even for one image. `imageUploader` remains in the schema and handles its Upload argument incorrectly. |

## Gaps beyond document validation

- No frontend operation points at a removed query/mutation. Historical provider-independent, PortOne and email-verification roots have no active callers. `GET_SHOPS` uses the response alias `getShops` for the actual `getAgents(input: AgentsInquiry!)`. Preserve that pairing and the existing route redirects during naming work.
- Frontend `CommentGroup.COMMENT` is absent from the GraphQL enum. Current call sites send ARTICLE or PRODUCT, so this is type drift without a demonstrated failing operation. Static document validation cannot inspect values computed for runtime variables. The member comment target is representable but current comment screens target products or articles.
- `OrderInput` is lines plus delivery information. Current frontend sends `productId` and `itemQuantity` per line and obtains shipping from `getShippingPolicy`. Fields for shipment tracking, seller workflow and a create-order idempotency key do not exist. Buyer history uses item price/quantity snapshots and current joined product titles/images where available.
- Stock checks, shop status, email field visibility, role/owner boundaries, external callbacks and deeper DTO constraints are enforced at execution time. Future contract tests should send representative variables for all roles and verify both errors and returned fields. Use the current browser client and isolated state when exercising owner data in Apollo.
- Review moderation and comment administration are exposed inside domain screens. There is no separate ADMIN support or global comment/review console contract. `getComments` does not itself split into separate public/admin schema roots.

## Operation ledger

Rows show the exported document (or raw operation), backend root and source call sites. Static call-site matching includes query hooks, mutations and client calls. Unmounted callers are labeled separately. Validation passed on every row. Feature verification lives in the matrix above.

### `apollo/user/query.ts`

| Frontend document | Backend root | Application callers |
| --- | --- | --- |
| `GET_SHIPPING_POLICY` | `getShippingPolicy` | `pages/orders/process.tsx` |
| `GET_KAKAOPAY_TEST_AVAILABILITY` | `getKakaoPayTestAvailability` | `libs/components/payment/KakaoPayCheckout.tsx` |
| `GET_KAKAOPAY_PAYMENT_STATUS` | `getKakaoPayPaymentStatus` | `pages/orders/process.tsx`, `libs/components/payment/KakaoPayCheckout.tsx` |
| `GET_SHOPS` | `getAgents` | `pages/shop/index.tsx`, `libs/components/homepage/TopShops.tsx` (unmounted) |
| `GET_MEMBER` | `getMember` | `pages/orders/index.tsx`, `pages/shop/detail.tsx`, `libs/components/Session.tsx`, `libs/components/member/MemberFollowings.tsx`, `libs/components/member/MemberMenu.tsx`, `libs/components/mypage/MyProfile.tsx` |
| `GET_PRODUCT` | `getProduct` | `pages/product/detail.tsx` |
| `GET_PRODUCTS` | `getProducts` | `pages/product/detail.tsx`, `pages/product/index.tsx`, `pages/shop/detail.tsx`, `libs/components/homepage/PopularProducts.tsx`, `libs/components/homepage/TopProducts.tsx`, `libs/components/homepage/TrendProducts.tsx` (unmounted), `libs/components/member/MemberProducts.tsx`, `libs/components/product/ProductCatalog.tsx` (unmounted) |
| `GET_SHOP_PRODUCTS` | `getShopProducts` | `libs/components/mypage/AddNewProduct.tsx`, `libs/components/mypage/MyProducts.tsx` |
| `GET_FAVORITES` | `getFavorites` | `libs/components/mypage/MyFavorites.tsx`, `libs/components/product/ProductCatalog.tsx` (unmounted) |
| `GET_VISITED` | `getVisited` | `libs/components/mypage/RecentlyVisited.tsx`, `libs/components/product/ProductCatalog.tsx` (unmounted) |
| `GET_BOARD_ARTICLE` | `getBoardArticle` | `pages/community/detail.tsx`, `libs/components/community/Teditor.tsx` |
| `GET_BOARD_ARTICLES` | `getBoardArticles` | `pages/community/index.tsx`, `libs/components/homepage/CommunityBoards.tsx` (unmounted), `libs/components/member/MemberArticles.tsx`, `libs/components/mypage/MyArticles.tsx` |
| `GET_COMMENTS` | `getComments` | `pages/community/detail.tsx`, `libs/components/product/Comments.tsx` |
| `GET_MEMBER_FOLLOWERS` | `getMemberFollowers` | `libs/components/member/MemberFollowers.tsx` |
| `GET_MEMBER_FOLLOWINGS` | `getMemberFollowings` | `libs/components/member/MemberFollowings.tsx` |
| `GET_MY_ORDERS` | `getMyOrders` | `pages/orders/index.tsx` |
| `GET_EVENTS` | `getEvents` | `libs/components/events/EventBoard.tsx`, `libs/components/homepage/Events.tsx` |
| `GET_MY_EVENTS` | `getMyEvents` | `libs/components/events/EventBoard.tsx` |
| `GET_EVENT` | `getEvent` | `pages/events/detail.tsx` |
| `GET_MY_REGISTRATIONS` | `getMyRegistrations` | `pages/events/detail.tsx`, `libs/components/events/MyRegistrations.tsx` |
| `GET_EVENT_PARTICIPANTS` | `getEventParticipants` | `libs/components/events/Participants.tsx` |
| `GET_NOTIFICATIONS` | `getNotifications` | `libs/components/notifications/NotificationBell.tsx` |
| `GET_UNREAD_NOTIFICATIONS_COUNT` | `getUnreadNotificationsCount` | `libs/components/notifications/NotificationBell.tsx` |
| `GET_REVIEWS` | `getReviews` | `libs/components/product/Reviews.tsx` |

### `apollo/user/mutation.ts`

| Frontend document | Backend root | Application callers |
| --- | --- | --- |
| `PREPARE_KAKAOPAY_CHECKOUT` | `prepareKakaoPayCheckout` | `libs/components/payment/KakaoPayCheckout.tsx` |
| `APPROVE_KAKAOPAY_PAYMENT` | `approveKakaoPayPayment` | `libs/components/payment/KakaoPayCheckout.tsx` |
| `VERIFY_KAKAOPAY_PAYMENT` | `verifyKakaoPayPayment` | `libs/components/payment/KakaoPayCheckout.tsx` |
| `CANCEL_KAKAOPAY_PAYMENT` | `cancelKakaoPayPayment` | `libs/components/payment/KakaoPayCheckout.tsx` |
| `SIGN_UP` | `signup` | `libs/auth/index.ts` |
| `LOGIN` | `login` | `libs/auth/index.ts` |
| `LOGIN_WITH_GOOGLE` | `loginAndSignupWithGoogle` | `libs/auth/index.ts` |
| `UPDATE_MEMBER` | `updateMember` | `libs/components/mypage/MyProfile.tsx` |
| `LIKE_TARGET_MEMBER` | `likeTargetMember` | `pages/member/index.tsx`, `pages/mypage/index.tsx`, `pages/shop/index.tsx` |
| `CREATE_PRODUCT` | `createProduct` | `libs/components/mypage/AddNewProduct.tsx` |
| `UPDATE_PRODUCT` | `updateProduct` | `libs/components/mypage/AddNewProduct.tsx`, `libs/components/mypage/MyProducts.tsx` |
| `LIKE_TARGET_PRODUCT` | `likeTargetProduct` | `pages/product/detail.tsx`, `pages/product/index.tsx`, `pages/shop/detail.tsx`, `libs/components/homepage/PopularProducts.tsx`, `libs/components/homepage/TopProducts.tsx`, `libs/components/homepage/TrendProducts.tsx` (unmounted), `libs/components/mypage/MyFavorites.tsx`, `libs/components/product/ProductCatalog.tsx` (unmounted) |
| `CREATE_BOARD_ARTICLE` | `createBoardArticle` | `libs/components/community/Teditor.tsx` |
| `UPDATE_BOARD_ARTICLE` | `updateBoardArticle` | `libs/components/community/Teditor.tsx`, `libs/components/mypage/MyArticles.tsx` |
| `LIKE_TARGET_BOARD_ARTICLE` | `likeTargetBoardArticle` | `pages/community/detail.tsx`, `pages/community/index.tsx`, `libs/components/member/MemberArticles.tsx`, `libs/components/mypage/MyArticles.tsx` |
| `CREATE_COMMENT` | `createComment` | `pages/community/detail.tsx`, `libs/components/product/Comments.tsx` |
| `UPDATE_COMMENT` | `updateComment` | `pages/community/detail.tsx`, `libs/components/product/Comments.tsx` |
| `SUBSCRIBE` | `subscribe` | `pages/member/index.tsx`, `pages/mypage/index.tsx` |
| `UNSUBSCRIBE` | `unsubscribe` | `pages/member/index.tsx`, `pages/mypage/index.tsx` |
| `CREATE_ORDER` | `createOrder` | `pages/orders/process.tsx` |
| `UPDATE_ORDER` | `updateOrder` | `pages/orders/index.tsx` |
| `CREATE_EVENT` | `createEvent` | `libs/components/events/EventBoard.tsx` |
| `UPDATE_EVENT` | `updateEvent` | `libs/components/events/EventBoard.tsx` |
| `FINISH_EVENT` | `finishEvent` | `libs/components/events/EventBoard.tsx` |
| `REMOVE_EVENT` | `removeEvent` | `libs/components/events/EventBoard.tsx` |
| `CANCEL_EVENT_REGISTRATION` | `cancelEventRegistration` | `pages/events/detail.tsx`, `libs/components/events/MyRegistrations.tsx` |
| `REGISTER_EVENT` | `registerEvent` | `pages/events/detail.tsx` |
| `UPDATE_EVENT_PARTICIPANT` | `updateEventParticipant` | `libs/components/events/Participants.tsx` |
| `REQUEST_PASSWORD_RESET` | `requestPasswordReset` | `libs/components/account/PasswordRecovery.tsx` |
| `VERIFY_PASSWORD_RESET_CODE` | `verifyPasswordResetCode` | `libs/components/account/PasswordRecovery.tsx` |
| `RESET_PASSWORD` | `resetPassword` | `libs/components/account/PasswordRecovery.tsx` |
| `UPDATE_NOTIFICATION` | `updateNotification` | `libs/components/notifications/NotificationBell.tsx` |
| `MARK_ALL_NOTIFICATIONS_READ` | `markAllNotificationsRead` | `libs/components/notifications/NotificationBell.tsx` |
| `CREATE_NEW_REVIEW` | `createNewReview` | `libs/components/product/Reviews.tsx` |
| `UPDATE_REVIEW` | `updateReview` | `libs/components/product/Reviews.tsx` |

### `apollo/admin/query.ts`

| Frontend document | Backend root | Application callers |
| --- | --- | --- |
| `GET_ALL_MEMBERS_BY_ADMIN` | `getAllMembersByAdmin` | `pages/_admin/users/index.tsx` |
| `GET_ALL_PRODUCTS_BY_ADMIN` | `getAllProductsByAdmin` | `pages/_admin/products/index.tsx` |
| `GET_ALL_BOARD_ARTICLES_BY_ADMIN` | `getAllBoardArticlesByAdmin` | `pages/_admin/community/index.tsx` |
| `GET_COMMENTS` | `getComments` | None. Both comment screens import the user document. |
| `GET_ALL_EVENTS_BY_ADMIN` | `getAllEventsByAdmin` | `libs/components/events/EventBoard.tsx` |

### `apollo/admin/mutation.ts`

| Frontend document | Backend root | Application callers |
| --- | --- | --- |
| `UPDATE_MEMBER_BY_ADMIN` | `updateMemberByAdmin` | `pages/_admin/users/index.tsx` |
| `UPDATE_PRODUCT_BY_ADMIN` | `updateProductByAdmin` | `pages/_admin/products/index.tsx` |
| `REMOVE_PRODUCT_BY_ADMIN` | `removeProductByAdmin` | `pages/_admin/products/index.tsx` |
| `UPDATE_BOARD_ARTICLE_BY_ADMIN` | `updateBoardArticleByAdmin` | `pages/_admin/community/index.tsx` |
| `REMOVE_BOARD_ARTICLE_BY_ADMIN` | `removeBoardArticleByAdmin` | `pages/_admin/community/index.tsx` |
| `REMOVE_COMMENT_BY_ADMIN` | `removeCommentByAdmin` | `pages/community/detail.tsx`, `libs/components/product/Comments.tsx` |
| `UPDATE_EVENT_BY_ADMIN` | `updateEventByAdmin` | `libs/components/events/EventBoard.tsx` |
| `REMOVE_EVENT_BY_ADMIN` | `removeEventByAdmin` | `libs/components/events/EventBoard.tsx` |
| `UPDATE_REVIEW_BY_ADMIN` | `updateReviewByAdmin` | `libs/components/product/Reviews.tsx` |
| `REMOVE_REVIEW_BY_ADMIN` | `removeReviewByAdmin` | `libs/components/product/Reviews.tsx` |

### `libs/uploads.ts`

| Frontend document | Backend root | Application callers |
| --- | --- | --- |
| `ImagesUploader` | `imagesUploader` | `libs/components/mypage/MyProfile.tsx`, `libs/components/mypage/AddNewProduct.tsx`, `libs/components/events/EventBoard.tsx`, `libs/components/community/Teditor.tsx` |
