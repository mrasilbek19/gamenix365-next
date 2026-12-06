# Gamenix365 storefront

Gamenix365 is a gaming marketplace built with the Next.js Pages Router, Apollo, Material UI and SCSS. It supports English, Korean and Russian and provides buyer, SHOP and ADMIN order views.

## Local development

Run the backend on its isolated development or staging database before starting the frontend. Copy `.env.example` to `.env.local` and point the three `REACT_APP_API_*` settings at that same API. The default local ports are 3000 for the storefront and 3007 for the API.

```bash
yarn install
yarn dev
yarn tsc --noEmit --incremental false
yarn build
for check in scripts/test-*.cjs; do yarn node "$check"; done
```

[Backend setup](../gamenix365/README.md) · [KakaoPay sandbox setup and acceptance](docs/KAKAOPAY_SETUP.md)

## Proposed framework upgrade

The current frontend pins Next.js 14.2.0 and React 18.2.0. Stabilization was verified with Node 20.19.0. For the smallest supported upgrade, use Node 22 LTS and the latest patched Next.js 15.5 release. Version 15.5.29 is a security release. Confirm the latest 15.5 patch at implementation time. Keep Pages Router, React 18, Apollo, Material UI, SCSS and the existing page tree. Next.js 15 security support currently runs through January 31, 2027. Track its replacement before that date.

The upgrade needs a clean Yarn install and verification of locale redirects and `getStaticProps`, image and Sass builds, ADMIN access, Apollo multipart uploads, and the PortOne checkout SDK. Existing MUI, i18n and lint peer warnings also need a compatibility check. Change only dependencies the upgrade actually requires, and wait for project-owner approval before applying it.

[Next.js support policy](https://nextjs.org/support-policy) · [Next.js 15 and React 18](https://nextjs.org/blog/next-15#pages-router-on-react-18) · [15.5.29 release](https://github.com/vercel/next.js/releases/tag/v15.5.29) · [Node.js release status](https://nodejs.org/en/about/previous-releases)
