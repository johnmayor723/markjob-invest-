# Markjob Real Estate mobile app

React Native app (Expo SDK 58, Expo Router) for Android and iOS. It uses the same API as the website (`apps/api`).

## What's in it

- **Start:** splash, three onboarding screens, welcome, sign in, create account (with a marketer's code from `markjob://sign-up?agent=CODE`), phone code by SMS, forgot password, set password from an email link (`markjob://reset-password?token=…`), and fingerprint or face unlock.
- **3D tours** (no account needed): tours landing, a player with room-to-room hotspots and floor switching for the duplex, and the estate map. Videos stream from the website's `/tour/vid/` folder; terraces and flats open the interactive 3D estate in the in-app browser.
- **Clients:** portfolio, estates, choosing a flat from a block's unit grid or a plot, reserving, paying by Paystack or bank transfer (with receipt upload), schedule and documents, ID check, profile and referrals.
- **Staff and marketers:** sales home with their link, requests (new client, sale, payment with proof, status change), answering queries, asset register, commission, onboarding.
- **Managers and the MD:** approvals (approve, query, reject; MD review, query, reverse and status sign-off), all sales, asset register with MD-only status changes, notifications, plot audit, team performance.

Which area opens depends on the role: clients → `/client`, marketers and staff → `/sales`, managers and the MD → `/office`.

## Run it

```bash
cd apps/mobile
cp .env.example .env        # point EXPO_PUBLIC_API_URL at the API (your computer's LAN address on a phone)
npm install
npx expo start              # scan the QR code with a development build
```

Fingerprint unlock, the camera and the video player need a development build (`npx expo run:android`, `npx expo run:ios`, or `npx eas-cli@latest build --profile development`), not Expo Go.

To test in a browser: `npx expo export --platform web`, serve `dist/` and add its address to the API's `CORS_ORIGINS`.

## Notes

- Tokens: the refresh token is kept in the phone's secure storage (Keychain / Keystore) and rotates on every refresh.
- Documents and payment proofs open through 5-minute signed links (`/v1/files/…`), because the in-app browser has no session.
- Phone codes are logged by the API until an SMS provider is connected (`apps/api/src/lib/sms.ts`).
- Without Paystack keys, the API runs a test checkout; the app shows it as a confirm dialog.
- The shared validation and formatting code comes from `packages/shared` (see `metro.config.js`). Run `npm run build -w packages/shared` at the repo root after changing it.
