# Gamenix365 storefront

Gamenix365 is a gaming marketplace built with the Next.js Pages Router, Apollo, Material UI and SCSS. It supports English, Korean and Russian and provides buyer, SHOP and ADMIN order views.

## Local development

Run the backend on its isolated development or staging database before starting the frontend. Copy `.env.example` to `.env.local` and point the three `REACT_APP_API_*` settings at that same API. The default local ports are 3000 for the storefront and 3007 for the API.

```bash
yarn install --frozen-lockfile
yarn dev
yarn tsc --noEmit --incremental false
yarn build
```

[Backend setup](../gamenix365/README.md) · [KakaoPay sandbox setup and acceptance](docs/KAKAOPAY_SETUP.md)

## Production

Use Node.js 22 LTS and Yarn Classic 1.22.22. The storefront uses Next.js 15.5.29 and the Pages Router. Set the public variables from .env.production.example before building. Next.js 15 maintenance support ends on January 31, 2027. [Next.js support policy](https://nextjs.org/support-policy)

The frontend regression scripts are preserved in local Git checkpoint 16c1991. See the [deployment guide](../gamenix365/DEPLOYMENT.md) and [verification report](../gamenix365/docs/DEPLOYMENT_REPORT.md).
