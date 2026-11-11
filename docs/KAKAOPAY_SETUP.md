# Direct KakaoPay development setup

## Current actual blocker: register the Web site domain

Rechecked on 2026-11-02: the actual frontend responds over HTTP on port 3000; the API runs on port 3007. The running backend started after the last `.env` edit and recognizes the existing CID, secret and official API URL. A fresh real TEST ready request still returns HTTP400 / error_code -400: the application has no Web site domain, so it cannot validate callback origin `http://localhost:3000`. No TID was returned or approval attempted. This requires manual setup in the issuing application; adding environment variables does not register its domain.

The user later confirmed saving the domain but reported the same error on retry; that attempt still has no TID. The backend launch environment has no payment credential override. Verify the saved Web entry after reloading the console and privately match its application Secret key(dev) to the existing backend value. Use `developers.kakaopay.com`; if both match and the entry persists, the continuing no-domain rejection requires KakaoPay account/support investigation.

1. Open [KakaoPay Developers](https://developers.kakaopay.com/) and select the application that issued the existing Secret key(dev).
2. Open **Platform → Web → Site domains** (`플랫폼 → Web → 사이트도메인`).
3. Add exactly `http://localhost:3000`, with no `/orders/process`, path or trailing slash, then save. If using a different origin, its scheme/host/port must match the backend callback setting exactly. Keep the key private and unchanged. [Official domain rules](https://developers.kakaopay.com/docs/getting-started/applications/platform).
4. Refresh the existing Gamenix awaiting-confirmation order, then click **Pay with KakaoPay**. A failed/no-TID preparation can now explicitly retry using the same order/payment record; do not create another order to work around it.
5. Confirm that the official provider page opens. Its QR, if supplied, comes from KakaoPay. Complete the provider TEST UI and verify backend-confirmed payment after return. This last provider step is still untested because KakaoPay continues to reject domain validation despite the reported registration.

The UI says **“Continue to KakaoPay to request a test payment.”** It does not claim that environment values prove provider setup. Domain errors include the actual configured origin. Fixed safe messages distinguish missing/mismatched domain, malformed callbacks, CID, KRW amount, key/API permission, network and approval failures. Approval errors are shown only after querying the saved TID; verified success takes precedence over a lost response. READY and retryable no-TID preparations do not auto-poll. Requests time out/abort after 20 seconds, pending polling stops after ten checks/45 seconds, and manual refresh recovers. Existing saved-TID approval/capture/cancellation protection remains. The current implementation does not use a webhook and does not require PortOne credentials.

Validation for the 2026-11-02 increment: frontend TypeScript/build (91 pages), payment regressions, API/batch TypeScript/builds, actual API schema/all 75 documents and 507 backend tests pass (four opt-in DB skips), including 190 focused payment cases. Live ready diagnosis failed with the domain error above; builds and offline fixtures are not proof of a real completed transaction.

Updated 2026-10-29 (Asia/Seoul). The user selected **KakaoPay's own developer TEST API** using the development key already stored in the backend `.env`. This replaces the earlier PortOne checkout. No PortOne account, channel, V2 API secret, proof transaction or browser SDK is required.

## Keep the existing backend key

The integration reads these exact names from `gamenix365/.env`:

```dotenv
KAKAOPAY_CID=TC0ONETIME
KAKAOPAY_SECRET_KEY=
KAKAOPAY_API_URL=https://open-api.kakaopay.com
```

The blank secret above is a documentation placeholder. **Keep your existing Secret key(dev) value unchanged.** Do not replace it with a blank or paste it into source, frontend environment variables, chat or a screenshot. The earlier `KAKAOPAY_SECRET_KEY_DEV` placeholder and PortOne settings are not required by the corrected direct path.

Optional non-secret development settings are:

```dotenv
KAKAOPAY_ENVIRONMENT=SANDBOX
KAKAOPAY_FRONTEND_ORIGIN=http://localhost:3000
```

Use the exact origin you visit. If you use `http://127.0.0.1:3000`, register and configure that origin separately. A phone's `localhost` refers to the phone; use an origin reachable by the test device for mobile testing. Production/live payment execution stays disabled.

The backend sends JSON requests to `https://open-api.kakaopay.com/online/v1/payment/{ready,approve,order,cancel}` with `Authorization: SECRET_KEY <development key>`. The development key never goes to the browser. [Official authentication](https://developers.kakaopay.com/docs/getting-started/api-common-guide/authentication).

## Check the KakaoPay application if a provider request is rejected

1. In [KakaoPay Developers](https://developers.kakaopay.com/), select the application that issued your existing development key. Confirm that it is **Secret key(dev)**, rather than an OAuth client secret, Kakao login key, production secret or PortOne secret.
2. Enable/select the application's **Online Payment** API. Ordinary marketplace orders use the documented one-time payment flow with TEST CID `TC0ONETIME`, not recurring subscription/SID billing. [One-time payment guide](https://developers.kakaopay.com/docs/payment/online/single-payment).
3. Under **Platform → Web**, register the exact frontend origin used above. Origins have no path or trailing slash. The saved-order callback path is `/orders/process`; the backend adds the order reference, opaque state and outcome marker. [Web platform setup](https://developers.kakaopay.com/docs/getting-started/applications/platform).
4. Restart the API after changing configuration. Keep all unrelated backend environment values and existing secrets intact.

The availability endpoint only recognizes local settings; it does not prove the provider accepted the key or the application/domain. No real key validity or payment success is claimed until an actual authorized provider test is completed. Use the sanitized readiness/error message to diagnose setup, without sharing the key.

## Complete a one-time TEST checkout

1. Sign in and create a native KRW order with the existing Gamenix checkout, or reopen **My Orders → View payment / Pay with KakaoPay**. Historical USD orders remain unchanged and cannot be charged as KRW.
2. Choose **Pay with KakaoPay**. The backend checks the authenticated owner, one-shop order and stored server prices, claims one preparation, saves the returned TID, and returns the official PC/mobile KakaoPay redirect URL. No browser-generated payment amount or PortOne SDK is used.
3. Complete the KakaoPay test UI. On the return to the saved order, the browser captures state/`pg_token` temporarily, removes them from its address/Next history and submits approval only as the authenticated order owner.
4. Payment is confirmed only after the backend retrieves matching capture facts through the [order inquiry API](https://developers.kakaopay.com/docs/payment/online/payment-detail). A redirect, query flag, localStorage entry or fulfillment status cannot mark an order paid.
5. Refresh/mobile return and verification retries must reuse the saved order/TID. An uncertain ready/approval response is reconciled by lookup/manual review; do not create another order or transaction to retry it.
6. To test a full refund before fulfillment processing, use the existing **Cancel payment** action and confirm it. The backend claims cancellation once and checks its result through KakaoPay. Pending/partial refunds require status checks or manual review; the browser must not infer success from a closed window or a POST response alone. [Cancellation guide](https://developers.kakaopay.com/docs/payment/online/cancellation).

Payment and cancellation remain separate from fulfillment, stock and points. They do not advance PROCESS/FINISHED, reserve/deduct/restore stock or award points. Historical PortOne/payment records are retained and block accidental replacement charges. Existing order creation and fulfillment consistency limitations are unchanged.

## Validation

The direct-only correction passes API/batch TypeScript/builds, the backend suite (429 tests passed; four opt-in database cases skipped), 112 focused payment cases, actual AppModule DI/schema and all 75 frontend GraphQL documents. Frontend Node 20 + Yarn TypeScript, payment/basket regression scripts and production build pass (91 pages). No browser suite was run for this correction.

A read-only check loading the existing backend `.env` recognizes `provider=DIRECT`, `enabled=true`, `blockers=[]`, with zero provider calls and no displayed secret values. The real environment remains unchanged. This verifies local configuration recognition only; it does not prove the external provider accepted the key. Restart the API to load the corrected source before exercising the provider flow.

The [direct migration report](../../gamenix365/docs/ai/DIRECT_KAKAOPAY_MIGRATION.md) records the exact file inventory, backups and current evidence. Earlier PortOne build/test/browser counts describe older source.

No real KakaoPay test payment/refund or credential-validity result is claimed by this guide. Existing actual environment files and payment records are not modified by documentation.
