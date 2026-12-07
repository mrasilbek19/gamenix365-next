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

As of December 7, 2026, the smallest supported upgrade is **Next.js 15.5.29**, **Node.js 22.23.5 LTS**, and **React / React DOM 18.3.1**. Keep the Pages Router, React 18, Apollo, Material UI, SCSS, and the existing page tree. Recheck patch versions when the upgrade is approved. Next.js 15 maintenance support ends January 31, 2027, so budget a follow-up upgrade to an active LTS line.

Use a clean Yarn install and retest locale redirects and `getStaticProps`, image optimization and Sass, ADMIN entry, Apollo multipart uploads, WebSockets, and the PortOne browser SDK. Review MUI, i18n, and editor peer warnings against the new lockfile. Check any production proxy or CDN changes against the Pages Router before deploying. This proposal awaits approval of the exact versions.

[Next.js support policy](https://nextjs.org/support-policy) · [Next.js 15 and React 18](https://nextjs.org/blog/next-15#pages-router-on-react-18) · [Next.js 15.5.29 security release](https://nextjs.org/blog/november-2026-security-release) · [Node.js 22.23.5](https://nodejs.org/en/blog/release/v22.23.5) · [React upgrade guide](https://react.dev/blog/2024/04/25/react-19-upgrade-guide)
