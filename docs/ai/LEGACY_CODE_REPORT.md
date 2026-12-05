# Legacy code and removal candidates

This is a proposed cleanup list. The frontend reference check traced static relative imports, dynamic imports and CommonJS test imports from all Pages Router entry points, then checked matched names for exceptions. Branch-only code, external API clients, browser bookmarks and data stored outside Git require separate confirmation.

## Provenance

| Origin | Evidence and current relevance |
| --- | --- |
| Nestar backend | Backend `3d11e35` and `d019a03` document Nestar and the Gamenix app rename. Existing marketplace model layouts, generic likes/views/follows, public community and Socket/BATCH structure descend from it. Current names include `getAgents`, `AgentsInquiry`, and `batchTopAgents`. These still serve real shop behavior. |
| Nestar frontend | Frontend legacy `develop` at `4d72c34`, inherited `nestar-next` package identity, property-derived catalog/cart styling and Nestar/real-estate SEO in `pages/_document.tsx`. Legacy search URLs and `/agent` redirects still serve compatibility. |
| Petora backend | Commits `1e5d377`, `f24258b`, `4cb96d3`, `39079ec` and `7bee08f` establish recovery, product/shop reviews, SMTP templates and private notifications. Local comparison confirms strong similarity for `mail.service.ts`, `mail.templates.ts` and `notification.service.ts`; review and gateway changed materially in adaptation. Active features and safeguards remain useful. |
| Prior payment implementations | Backend `5438a22`, `3a2239f` and the history documented in `PETORA_PORTONE_MIGRATION.md` reflect several PortOne iterations. `18cabb3` is the direct sandbox change. Current `PaymentMethod` still carries Petora method names and is a real schema output. Preserve persisted provider classifications and historic payment evidence. |
| Petora frontend | Frontend `docs/petora-integration.md` traces patterns inspired by `petora-next` mobile nav/drawer, filters, image viewer, responsive cards, empty states, order status UI, dates and support. Git milestones include `d3ddf22`, `67ed60a`, `9552d3f` and `6e0cfc4`. Later Gamenix recovery, notifications and reviews are active adaptations. Gamenix has no browser PortOne dependency in the current package. |

## Low-risk removals after approval

These changes have no mounted runtime consumers in the inspected frontend, or no schema consumers in the inspected backend. Keep each removal in a small commit and run typechecks, build, reachable-path check and relevant scripts afterward.

| Candidate | Current references and safety condition |
| --- | --- |
| `apollo/admin/query.ts` → `GET_COMMENTS` | Export has no imports. Both product and community detail import the user document from `apollo/user/query.ts`. Keep the backend root and user operation intact. |
| `libs/config.ts` → `availableOptions`, `productYears`, `productSquare` | Repository references are their own declaration/init code. The mounted catalog uses `libs/productCategories.ts`, `productPrices.ts` and `useProductBrowse.ts`. Preserve other used config exports. |
| `libs/components/product/ProductCatalog.tsx` | Unmounted alternate catalog with no imports from routes, components or tests. Mounted catalog is `pages/product/index.tsx`; favorite/visited pages use `MyFavorites` and `RecentlyVisited`. Keep their operations and filters. |
| Unmounted homepage sections/cards | `TrendProducts` → `TrendProductCard`; `CommunityBoards` → its local `CommunityCard`; `PopularProductCard` and `TopProductCard` have no imports. Active sections use `product/ProductCard`; Community uses `common/CommunityCard`. Confirm CSS is unused before pruning any shared selectors. |
| `libs/components/common/FiberContainer.tsx` and `ScrollControls.tsx` | No route/test imports FiberContainer. ScrollControls only imported by FiberContainer. Verify no stored design/demo references before removing the pair. This unblocks a separate manifest audit of `three`, fiber/drei, `@types/three` and related dependencies. |
| `libs/components/mypage/Article.tsx` | No imports found. Keep `MyArticles`, `WriteArticle`, the actively imported editor and public community card. |
| `libs/enums/comment.enum.ts` → `COMMENT` value | No application consumer uses `CommentGroup.COMMENT`. Backend schema supports MEMBER, ARTICLE and PRODUCT. Recheck stored/client compatibility before changing any backend enums. |
| Backend `libs/dto/order-item/order-item.update.ts` | `OrderItemUpdate` has no imports and is absent from the generated schema. Retain `OrderItemInput`, output DTO and model, which are used through Order. |
| Backend `schemas/Notice.model.ts` and `libs/enums/notice.enum.ts` | Only the schema imports the enum and no live module registers the schema. Archive or remove the unregistered source after deciding whether ADMIN support remains static. Search the database for an existing `notices` collection separately. No database removal is implied. |

## Cleanup requiring an additional check

| Candidate or duplication | Required check before removal or consolidation |
| --- | --- |
| `TopShops` and `TopShopCard`; `product/Review.tsx`, `shop/ReviewCard.tsx` | No page reaches these views but `scripts/test-shop-name.cjs` imports the cards/review surfaces. Transfer assertions for public shop-name fallback and member labels to live `ShopCard`, `Reviews` and community components before dropping old coverage. |
| `imageUploader` and upload target `property` | Frontend uses `imagesUploader` only. Both roots are public API surface behind auth; check external consumers, existing media paths and fixtures. Existing static media paths must continue resolving. |
| No-op Apollo refresh link and auth wrappers | `apollo/client.ts` includes `TokenRefreshLink` that always reports a valid/undefined token and returns null for fetch. `_app`, `Session` and several layouts repeat session initialization. Retire the no-op link when a single session path has equivalent login, expiry, account switching and approvals. Recheck all uses before removing its dependency. |
| Dependencies with no obvious active imports | Check `@apollo/react-components`, `react-telegram-auth`, `subscriptions-transport-ws`, `next-images`, `react-scripts`, `chart.js`, `material-ui-pickers` in frontend source, tooling, scripts and lockfile. On backend review `@nestjs/platform-socket.io` (bootstrap selects `WsAdapter`) and Auth's Axios module import (payment still needs Axios). Use isolated builds and pin/lock review before changing dependencies. `@mui/x-date-pickers-pro` is actively used by `EventBoard`. |
| Duplicate business/UI code | Product owner/admin lifecycle, like/view aggregation, follow direction queries, product/article comment UI, catalog variants and image URL composition should converge on existing functions. Check caller-specific role, visibility, pagination and error behavior first. Avoid making another replacement component until the live callers can use it. |
| Legacy migration records, collections and redirects | Keep historical documentation and `scripts/audit-currency.cjs` for provenance and dry runs. No general migration runner was found in the tracked source. Preserve financial/mail artifacts and raw backups until the retention policy is decided. Only retire compatibility aliases after external client/bookmark review. |
| Nestar labels and scaffold content | `_document.tsx` emits Nestar and real-estate metadata. ADMIN support has literal mentor placeholders. Fix content and terminology while keeping visual selectors and route behavior until support decisions are made. |
