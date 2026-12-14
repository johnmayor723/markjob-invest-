# Markjob Invest mobile app (planned)

React Native (Expo) app for Android and iOS, phase 4 of the scope. It uses the same API as the web app:

- Sign in: `POST /v1/auth/login` returns `accessToken` (15 min) and `refreshToken` (30 days). Keep the refresh token in `expo-secure-store`, send `Authorization: Bearer <accessToken>`, and call `POST /v1/auth/refresh` when it expires. Refresh tokens rotate, so always keep the newest one.
- Portfolio: `GET /v1/me/portfolio` (totals, next payment, holdings, value series).
- Property: `GET /v1/me/holdings/:id`.
- Pay: `POST /v1/payments/initialize` returns a Paystack `authorizationUrl`. Open it in a WebView or the browser, then call `GET /v1/payments/verify/:reference`.
- Documents: `GET /v1/me/documents` and `GET /v1/me/documents/:id/download`.
- Updates: `GET /v1/me/updates`. ID check: `POST /v1/me/kyc` (multipart: `idFile`, optional `selfieFile`).

Native requests don't need CORS. Add the Expo web origin to the API's `CORS_ORIGINS` only if you test the app in a browser.

To start phase 4:

```bash
cd apps && npx create-expo-app@latest mobile --template tabs
```

Then add `"apps/mobile"` to the root `workspaces`.
