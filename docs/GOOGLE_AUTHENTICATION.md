# Google sign-in setup

Google sign-in already uses the existing Google Identity Services button, Apollo `loginAndSignupWithGoogle` mutation, backend Google verifier and Gamenix JWT session. The button stays unavailable when `NEXT_PUBLIC_GOOGLE_CLIENT_ID` is empty. The current local frontend and backend environment files do not configure a Google client ID.

1. In Google Cloud Console → Google Auth Platform, select the Gamenix project and configure Branding and Audience. For an external app in testing, add the accounts that will test sign-in.
2. Create or select an OAuth client of type **Web application**. Do not copy the Petora client's credentials.
3. Add `http://localhost` and `http://localhost:3000` to **Authorized JavaScript origins**. Add the exact HTTPS production frontend origin before deployment. If using another local port, authorize that exact origin too. Origins have no paths.
4. Set `NEXT_PUBLIC_GOOGLE_CLIENT_ID` in this frontend's ignored `.env.local` to that web client ID. Set `GOOGLE_CLIENT_ID` in `../gamenix365/.env` to the same value. `.env.example` documents the public frontend setting; leave it empty until a real client exists.
5. Restart the backend and restart/rebuild the frontend. Next.js embeds `NEXT_PUBLIC_` values in the client bundle, so changing a running production server's environment alone does not update the button.
6. Use `http://localhost:3000` to test the configured app. Confirm new and returning USER sign-in, provider cancellation/failure, and local-account email conflicts. The backend verifies the signature, audience, issuer, expiration and verified email before issuing its own HS256 JWT. Google ID tokens must never become the stored Gamenix access token.

This implementation uses a popup JavaScript callback; it does not require a redirect callback route or a Google client secret. Keep any client secret out of `NEXT_PUBLIC_` settings. Preserve the existing memberNick/password login and SHOP approval flow. The backend handoff at `../gamenix365/docs/ai/GOOGLE_AUTHENTICATION.md` also documents the required unique identity indexes and account rules.

Browser checks with an intercepted Google script/API can verify layout, error/retry handling and backend-token adoption, but do not prove real Google consent or login. Real login remains unverified until a valid Gamenix client and authorized origins are configured.

Official references: [Google setup](https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid), [server verification](https://developers.google.com/identity/gsi/web/guides/verify-google-id-token).
