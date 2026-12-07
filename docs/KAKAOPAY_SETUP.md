# PortOne V2 KakaoPay sandbox

[Consolidated environment setup](../../gamenix365/docs/ENVIRONMENT_SETUP.md)

Gamenix365 uses the Petora checkout pattern. The browser opens the official PortOne KakaoPay checkout using the V2 SDK. Gamenix looks up the payment through PortOne before confirming the saved order. The API disables checkout in production mode. Local acceptance has exercised the real database with a PortOne transport fixture. A real KakaoPay sandbox purchase and refund still need merchant acceptance.

## Get the configuration

1. Create or sign in to a [PortOne Korea merchant console](https://admin.portone.io/). Choose the Gamenix test store under your account.
2. In **결제 연동 → 연동 정보 → 채널 관리**, add a **테스트** channel for **카카오페이** and select its payment module. Use the public test merchant option if the console offers it. If it requires merchant data, use the test merchant details that PortOne or KakaoPay issued for this channel. Save it and copy its **Channel Key**. Keep the channel in **테스트** rather than **실연동**. [Channel setup and testing](https://developers.portone.io/opi/ko/console/guide/channel-manage?v=v2)
3. In **결제 연동 → 연동 정보 → 식별코드 · API Keys → V2 API**, copy the **Store ID** and generate a **V2 API Secret** as an account owner or admin. Save the secret privately when shown. The previously used direct KakaoPay development key and CID are not PortOne credentials. [V2 API authentication](https://developers.portone.io/api/rest-v2/overview)

Use the same store ID and channel key in both files. Put the ID of an existing PortOne KakaoPay TEST transaction for that store and channel in the backend proof setting. Checkout validates this evidence before opening. The backend also requires the TEST webhook secret. Insert values locally.

Backend `~/Desktop/gamenix365/.env`

```dotenv
PORTONE_V2_API_SECRET=
PORTONE_STORE_ID=
PORTONE_CHANNEL_KEY=
PORTONE_TEST_PROOF_PAYMENT_ID=
PORTONE_WEBHOOK_SECRET=
```

Frontend `~/Desktop/gamenix365-next/.env.local`

```dotenv
NEXT_PUBLIC_PORTONE_STORE_ID=
NEXT_PUBLIC_PORTONE_CHANNEL_KEY=
```

Use `NODE_ENV=staging` and a separate transaction-capable `MONGO_STAGING` database with the payment indexes from the [backend setup](../../gamenix365/README.md). Restart the backend and frontend development servers after setting the variables. Rebuild the frontend if you are serving a built bundle. The API secret belongs exclusively on the backend.

## Callback and domain

The PortOne integration sends the current frontend origin and locale's `/orders/process?orderId=…` as the mobile return URL. The previous direct KakaoPay developer application Web-domain registration is not part of this flow. The PortOne KakaoPay guide documents the test channel and redirect parameters without a separate registration step for this application. If the channel you receive prompts for an approved domain, follow that channel's instructions using the exact frontend origin. Use a frontend URL that the test device can reach. [PortOne KakaoPay integration](https://developers.portone.io/opi/ko/integration/pg/v2/kakaopay?v=v2) · [PortOne redirect flow](https://developers.portone.io/opi/ko/integration/start/v2/checkout?v=v2)

## Recover when the buyer closes checkout

In the PortOne console, open **결제 연동 → 연동 정보 → 결제알림(Webhook) 관리**, select **V2 테스트**, and set an HTTPS staging API URL ending in `/webhooks/portone`. Use JSON, save the URL, and copy the TEST webhook signing secret into the backend's `PORTONE_WEBHOOK_SECRET`. This is a separate secret from the V2 API Secret. Use the console's webhook test after saving. The API verifies the signature and reads the payment from PortOne before applying any order change. Reopening the saved order still supports a status recheck. [PortOne webhook setup](https://developers.portone.io/opi/ko/integration/webhook/readme-v2?v=v2)

## Real test after configuration

1. Confirm the matching store and channel are TEST in the console. Sign in as a staging buyer and save a fresh single-SHOP order in KRW.
2. Test closing checkout before payment, retrying the same order, paying in the provider UI, and returning on desktop and mobile. Complete one separate test with the tab closed after payment and check confirmation from another session.
3. Check that the payment matches the saved KRW total, order confirmation happens once, inventory decrements once and the buyer earns one point. Refresh and retry verification to check for duplicate effects.
4. In a separate eligible paid order, cancel before shipment. Confirm the full refund in PortOne and check the order status, inventory and points reversal. Keep the delivered order for tracking and review checks.

Historical payment attempts require review before another charge. Use fresh staging orders, and keep the live merchant channel and production database out of these checks.
