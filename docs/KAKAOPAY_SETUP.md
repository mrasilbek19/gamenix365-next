# PortOne V2 KakaoPay sandbox

Gamenix365 uses the Petora checkout pattern. The browser opens the official PortOne KakaoPay checkout using the V2 SDK. Gamenix looks up the payment through PortOne before confirming the saved order. This integration is for testing and the API disables checkout in production mode. A real sandbox payment has not been completed.

## Get the configuration

1. Create or sign in to a [PortOne Korea merchant console](https://admin.portone.io/). Choose the Gamenix test store under your account.
2. In **결제 연동 → 연동 정보 → 채널 관리**, add a **테스트** channel for **카카오페이** and select its payment module. Use the public test merchant option if the console offers it. If it requires merchant data, use the test merchant details that PortOne or KakaoPay issued for this channel. Save it and copy its **Channel Key**. Keep the channel in **테스트** rather than **실연동**. [Channel setup and testing](https://developers.portone.io/opi/ko/console/guide/channel-manage?v=v2)
3. In **결제 연동 → 연동 정보 → 식별코드 · API Keys → V2 API**, copy the **Store ID** and generate a **V2 API Secret** as an account owner or admin. Save the secret privately when shown. The previously used direct KakaoPay development key and CID are not PortOne credentials. [V2 API authentication](https://developers.portone.io/api/rest-v2/overview)

Use the same store ID and channel key in both files. Insert values locally.

Backend `~/Desktop/gamenix365/.env`

```dotenv
PORTONE_V2_API_SECRET=
PORTONE_STORE_ID=
PORTONE_CHANNEL_KEY=
```

Frontend `~/Desktop/gamenix365-next/.env.local`

```dotenv
NEXT_PUBLIC_PORTONE_STORE_ID=
NEXT_PUBLIC_PORTONE_CHANNEL_KEY=
```

Restart the backend and frontend development servers after setting the variables. Rebuild the frontend if you are serving a built bundle. The API secret belongs exclusively on the backend.

## Callback and domain

The PortOne integration sends the current frontend origin and locale's `/orders/process?orderId=…` as the mobile return URL. The previous direct KakaoPay developer application Web-domain registration is not part of this flow. The PortOne KakaoPay guide documents the test channel and redirect parameters without a separate registration step for this application. If the channel you receive prompts for an approved domain, follow that channel's instructions using the exact frontend origin. Use a frontend URL that the test device can reach. [PortOne KakaoPay integration](https://developers.portone.io/opi/ko/integration/pg/v2/kakaopay?v=v2) · [PortOne redirect flow](https://developers.portone.io/opi/ko/integration/start/v2/checkout?v=v2)

## Real test after configuration

Save a fresh KRW order from one SHOP, then open Pay with KakaoPay. Test a failed or closed checkout and a successful checkout on desktop, the mobile redirect, refresh, same-order retry, and a verified cancellation on a paid order that is still awaiting confirmation. Use a separate paid test order to confirm stock and points apply once when the buyer confirms it. Check the KRW total, status and payment identity against the PortOne console.

Existing orders with a historical payment attempt require review before another charge. Use a fresh test order for activation. Avoid changing the channel or store on an in-flight payment. The backend now exposes new payment operations, so use the paired frontend and backend changes when testing.
